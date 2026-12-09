import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { afterEach, describe, expect, it } from 'vitest';
import { clearRateLimitBuckets } from '../src/api/app.js';
import { createRateLimiter } from '../src/api/rate-limit.js';
import type { Context } from 'hono';

const fakeContext = (): Context =>
  ({ req: { header: () => undefined } }) as unknown as Context;

interface WorkerResult {
  ok: number;
  blocked: number;
}

function runWorker(dbPath: string): Promise<WorkerResult> {
  const tsxCli = resolve(process.cwd(), 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const script = resolve(process.cwd(), 'tests', 'fixtures', 'rate-limit-worker.ts');
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [tsxCli, script, dbPath], {
      cwd: process.cwd(),
      env: { ...process.env, RATE_LIMIT_REQUESTS: '30' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`worker saiu com ${code}: ${stderr}`));
        return;
      }
      const line = stdout
        .split(/\r?\n/)
        .map((value) => value.trim())
        .filter(Boolean)
        .at(-1);
      if (!line) {
        reject(new Error(`worker sem saída: ${stderr}`));
        return;
      }
      resolvePromise(JSON.parse(line) as WorkerResult);
    });
  });
}

afterEach(() => {
  clearRateLimitBuckets();
});

describe('rate limiter em processos independentes (Sprint 1.2)', () => {
  it('dois processos compartilham o mesmo contador de 60 requisições', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'api-vestibular-rate-limit-process-'));
    const dbPath = join(directory, 'rate-limit.db');
    const setup = new Database(dbPath);
    try {
      // Deixa o arquivo em WAL antes de abrir as conexões concorrentes; trocar
      // o journal mode com outro processo conectado pode retornar SQLITE_BUSY.
      setup.pragma('journal_mode = WAL');
      setup.pragma('busy_timeout = 30000');
      // Cria a tabela antes de disputar o lock entre os dois processos.
      createRateLimiter({ db: setup, trustedProxies: [], resolveIp: () => '198.51.100.90' });
      setup.close();

      const [first, second] = await Promise.all([runWorker(dbPath), runWorker(dbPath)]);
      expect(first).toEqual({ ok: 30, blocked: 0 });
      expect(second).toEqual({ ok: 30, blocked: 0 });

      const verifier = new Database(dbPath);
      try {
        const limiter = createRateLimiter({
          db: verifier,
          maxRequests: 60,
          windowMs: 60_000,
          trustedProxies: [],
          resolveIp: () => '198.51.100.90',
        });
        expect(limiter.check(fakeContext()).allowed).toBe(false);
        const stored = verifier
          .prepare('select count as total from rate_limits where ip = ?')
          .get('198.51.100.90') as { total: number };
        expect(stored.total).toBe(61);
      } finally {
        verifier.close();
      }
    } finally {
      if (setup.open) setup.close();
      clearRateLimitBuckets();
      rmSync(directory, { recursive: true, force: true });
    }
  }, 60_000);
});
