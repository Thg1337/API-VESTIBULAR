import { isIP } from 'node:net';
import type Database from 'better-sqlite3';
import type { Context } from 'hono';

const DEFAULT_MAX_REQUESTS = 60;
const DEFAULT_WINDOW_MS = 60_000;
const FALLBACK_IP = 'local';
const FORWARDED_FOR_HEADER = 'x-forwarded-for';
const SINGLE_IP_HEADERS = ['x-real-ip', 'cf-connecting-ip'] as const;

const RATE_LIMIT_DDL = `
CREATE TABLE IF NOT EXISTS rate_limits (
  ip TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON rate_limits (reset_at);
`;

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Fim da janela atual em epoch milissegundos. */
  resetAt: number;
  /** Segundos até a janela reiniciar; usado no header Retry-After. */
  retryAfterSeconds: number;
}

export interface RateLimiterOptions {
  db: Database.Database;
  maxRequests?: number | undefined;
  windowMs?: number | undefined;
  /** Endereços de proxies cujos headers de encaminhamento são confiáveis. */
  trustedProxies?: Iterable<string> | undefined;
  /** Endereço de socket/connectionAddress da requisição. */
  resolveIp?: ((context: Context) => string | undefined) | undefined;
}

export interface RateLimiter {
  check(context: Context): RateLimitDecision;
  clear(): void;
}

interface CounterRow {
  count: number;
  reset_at: number;
}

const activeLimiters = new Set<RateLimiter>();

/**
 * Limpa os contadores de todos os limiters ativos deste processo. Conexões já
 * fechadas (comum em testes) são ignoradas em vez de derrubar a limpeza.
 */
export function clearRateLimitBuckets(): void {
  for (const limiter of activeLimiters) {
    try {
      limiter.clear();
    } catch {
      // better-sqlite3 lança ao preparar comandos em conexão já fechada.
    }
  }
}

/**
 * Normaliza e valida um IP usando node:net. Aceita IPv4, IPv6 e o formato
 * IPv4-mapeado em IPv6 (::ffff:127.0.0.1), que vira 127.0.0.1.
 */
function canonicalIp(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const candidate = value.trim();
  if (!candidate) return undefined;

  const family = isIP(candidate);
  if (family === 4) return candidate;
  if (family !== 6) return undefined;

  const lower = candidate.toLowerCase();
  if (lower.startsWith('::ffff:')) {
    const mapped = candidate.slice('::ffff:'.length);
    if (isIP(mapped) === 4) return mapped;
  }
  return lower;
}

function trustedProxiesFromEnvironment(): Iterable<string> {
  const raw = process.env.TRUSTED_PROXIES;
  return raw ? raw.split(',') : [];
}

function buildTrustedProxies(proxies: Iterable<string>): ReadonlySet<string> {
  const trusted = new Set<string>();
  for (const proxy of proxies) {
    const ip = canonicalIp(proxy);
    if (ip) trusted.add(ip);
  }
  return trusted;
}

/**
 * Só é chamado quando o endereço direto pertence a trustedProxies. Percorre a
 * cadeia de X-Forwarded-For da direita para a esquerda e devolve o primeiro
 * endereço que não é um proxy confiável, evitando aceitar um valor forjado à
 * esquerda da cadeia.
 */
function forwardedIp(
  context: Context,
  trustedProxies: ReadonlySet<string>,
): string | undefined {
  const forwardedFor = context.req.header(FORWARDED_FOR_HEADER);
  if (forwardedFor) {
    const hops: string[] = [];
    for (const part of forwardedFor.split(',')) {
      const ip = canonicalIp(part);
      if (ip) hops.push(ip);
    }
    for (let index = hops.length - 1; index >= 0; index -= 1) {
      const hop = hops[index];
      if (hop && !trustedProxies.has(hop)) return hop;
    }
  }

  for (const header of SINGLE_IP_HEADERS) {
    const ip = canonicalIp(context.req.header(header));
    if (ip) return ip;
  }
  return undefined;
}

function resolveClientIp(
  context: Context,
  resolveIp: ((context: Context) => string | undefined) | undefined,
  trustedProxies: ReadonlySet<string>,
): string {
  const directIp = canonicalIp(resolveIp?.(context)) ?? FALLBACK_IP;
  if (!trustedProxies.has(directIp)) return directIp;
  return forwardedIp(context, trustedProxies) ?? directIp;
}

export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const { db } = options;
  const maxRequests = options.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;

  if (!Number.isInteger(maxRequests) || maxRequests < 1) {
    throw new RangeError('maxRequests deve ser um inteiro positivo');
  }
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new RangeError('windowMs deve ser maior que zero');
  }

  const trustedProxies = buildTrustedProxies(
    options.trustedProxies ?? trustedProxiesFromEnvironment(),
  );

  db.exec(RATE_LIMIT_DDL);

  const deleteExpired = db.prepare('DELETE FROM rate_limits WHERE reset_at <= ?');
  const increment = db.prepare(`
    INSERT INTO rate_limits (ip, count, reset_at, created_at)
    VALUES (?, 1, ?, ?)
    ON CONFLICT(ip) DO UPDATE SET count = rate_limits.count + 1
    RETURNING count, reset_at
  `);

  // BEGIN IMMEDIATE garante o lock de escrita antes da leitura/upsert; duas
  // conexões (ou processos) ao mesmo arquivo não conseguem criar janelas
  // divergentes nem perder incrementos.
  const consume = db.transaction((ip: string, now: number) => {
    deleteExpired.run(now);
    const row = increment.get(ip, now + windowMs, now) as CounterRow | undefined;
    if (!row) throw new Error('Falha ao contabilizar a requisição no rate limiter');
    return row;
  });

  const limiter: RateLimiter = {
    check(context: Context): RateLimitDecision {
      const ip = resolveClientIp(context, options.resolveIp, trustedProxies);
      const now = Date.now();
      const row = consume.immediate(ip, now);
      return {
        allowed: row.count <= maxRequests,
        limit: maxRequests,
        remaining: Math.max(0, maxRequests - row.count),
        resetAt: row.reset_at,
        retryAfterSeconds: Math.max(1, Math.ceil((row.reset_at - now) / 1000)),
      };
    },
    clear(): void {
      if (db.open) db.exec('DELETE FROM rate_limits');
    },
  };

  activeLimiters.add(limiter);
  return limiter;
}
