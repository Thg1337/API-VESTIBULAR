import Database from 'better-sqlite3';
import type { Context } from 'hono';
import { createRateLimiter } from '../../src/api/rate-limit.js';

const dbPath = process.argv[2];
const requests = Number(process.env.RATE_LIMIT_REQUESTS ?? '30');
if (!dbPath) throw new Error('Informe o caminho do banco');

const db = new Database(dbPath);
// O banco já é criado em WAL pelo processo de teste; aqui basta esperar o lock.
db.pragma('busy_timeout = 30000');

const limiter = createRateLimiter({
  db,
  maxRequests: 60,
  windowMs: 60_000,
  trustedProxies: [],
  resolveIp: () => '198.51.100.90',
});
// Sem trusted proxies o limiter não lê headers; o objeto mínimo basta.
const context = { req: { header: () => undefined } } as unknown as Context;

let ok = 0;
let blocked = 0;
for (let index = 0; index < requests; index += 1) {
  if (limiter.check(context).allowed) ok += 1;
  else blocked += 1;
}

console.log(JSON.stringify({ ok, blocked }));
db.close();
