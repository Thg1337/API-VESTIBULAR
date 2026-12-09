import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearRateLimitBuckets, createApp } from '../src/api/app.js';

interface TempDatabaseSet {
  primary: Database.Database;
  secondary: Database.Database;
  path: string;
}

async function withTempDatabases(
  run: (databases: TempDatabaseSet) => Promise<void>,
): Promise<void> {
  const directory = mkdtempSync(join(tmpdir(), 'api-vestibular-rate-limit-'));
  const path = join(directory, 'rate-limit.db');
  const primary = new Database(path);
  primary.pragma('journal_mode = WAL');
  const secondary = new Database(path);
  try {
    await run({ primary, secondary, path });
  } finally {
    for (const db of [primary, secondary]) {
      if (db.open) db.close();
    }
    rmSync(directory, { recursive: true, force: true });
  }
}

function expectRateLimitHeaders(response: Response, remaining: number): void {
  expect(response.headers.get('X-RateLimit-Limit')).toBe('60');
  expect(response.headers.get('X-RateLimit-Remaining')).toBe(String(remaining));
  expect(response.headers.get('X-RateLimit-Reset')).toMatch(/^\d+$/);
}

beforeEach(() => {
  delete process.env.TRUSTED_PROXIES;
});

afterEach(() => {
  delete process.env.TRUSTED_PROXIES;
  clearRateLimitBuckets();
});

describe('rate limiter distribuído em SQLite', () => {
  it('permite 60 requisições e bloqueia a 61ª com headers corretos', async () => {
    await withTempDatabases(async ({ primary }) => {
      const app = createApp(primary, () => '203.0.113.10', { trustedProxies: [] });
      const beforeSeconds = Math.floor(Date.now() / 1000);
      let firstReset = '';

      for (let request = 1; request <= 60; request += 1) {
        const response = await app.request('/openapi.json');
        expect(response.status).toBe(200);
        expectRateLimitHeaders(response, 60 - request);
        if (request === 1) firstReset = response.headers.get('X-RateLimit-Reset') ?? '';
      }

      const blocked = await app.request('/openapi.json');
      const afterSeconds = Math.floor(Date.now() / 1000);
      expect(blocked.status).toBe(429);
      expect(blocked.headers.get('X-RateLimit-Limit')).toBe('60');
      expect(blocked.headers.get('X-RateLimit-Remaining')).toBe('0');
      expect(blocked.headers.get('X-RateLimit-Reset')).toBe(firstReset);

      const resetSeconds = Number(blocked.headers.get('X-RateLimit-Reset'));
      expect(Number.isInteger(resetSeconds)).toBe(true);
      expect(resetSeconds).toBeGreaterThanOrEqual(beforeSeconds);
      expect(resetSeconds).toBeLessThanOrEqual(afterSeconds + 61);

      const retryAfter = Number(blocked.headers.get('Retry-After'));
      expect(Number.isInteger(retryAfter)).toBe(true);
      expect(retryAfter).toBeGreaterThan(0);
      expect(retryAfter).toBeLessThanOrEqual(61);

      expect(blocked.headers.get('Access-Control-Allow-Origin')).toBe('*');
      expect(blocked.headers.get('Access-Control-Expose-Headers')).toContain('Retry-After');
      expect(await blocked.json()).toEqual({
        error: { code: 'rate_limit_exceeded', message: 'Muitas requisições' },
      });
    });
  });

  it('compartilha o contador entre conexões independentes do mesmo arquivo', async () => {
    await withTempDatabases(async ({ primary, secondary }) => {
      const firstApp = createApp(primary, () => '198.51.100.20', { trustedProxies: [] });
      const secondApp = createApp(secondary, () => '198.51.100.20', { trustedProxies: [] });

      // 40 + 20 = 60. Se cada conexão tivesse contador próprio, a próxima
      // requisição em firstApp (41ª local) ainda seria aceita.
      for (let request = 0; request < 40; request += 1) {
        expect((await firstApp.request('/openapi.json')).status).toBe(200);
      }
      for (let request = 0; request < 20; request += 1) {
        expect((await secondApp.request('/openapi.json')).status).toBe(200);
      }

      expect((await firstApp.request('/openapi.json')).status).toBe(429);
      expect((await secondApp.request('/openapi.json')).status).toBe(429);
    });
  });

  it('ignora X-Forwarded-For quando não há proxy confiável', async () => {
    await withTempDatabases(async ({ primary }) => {
      const app = createApp(primary, () => '192.0.2.30', { trustedProxies: [] });

      for (let request = 0; request < 60; request += 1) {
        const response = await app.request('/openapi.json', {
          headers: {
            'X-Forwarded-For': `10.0.${Math.floor(request / 250)}.${(request % 250) + 1}`,
            'X-Real-IP': `10.1.0.${(request % 250) + 1}`,
            'CF-Connecting-IP': `10.2.0.${(request % 250) + 1}`,
          },
        });
        expect(response.status).toBe(200);
      }

      const spoofed = await app.request('/openapi.json', {
        headers: { 'X-Forwarded-For': '203.0.113.250' },
      });
      expect(spoofed.status).toBe(429);
      expect(spoofed.headers.get('X-RateLimit-Remaining')).toBe('0');
    });
  });

  it('respeita X-Forwarded-For apenas de proxy confiável e separa buckets por IP', async () => {
    await withTempDatabases(async ({ primary }) => {
      const app = createApp(primary, () => '127.0.0.1', {
        trustedProxies: ['127.0.0.1'],
      });

      for (let request = 0; request < 60; request += 1) {
        const response = await app.request('/openapi.json', {
          headers: { 'X-Forwarded-For': '203.0.113.40' },
        });
        expect(response.status).toBe(200);
      }
      expect(
        (
          await app.request('/openapi.json', {
            headers: { 'X-Forwarded-For': '203.0.113.40' },
          })
        ).status,
      ).toBe(429);

      const otherClient = await app.request('/openapi.json', {
        headers: { 'X-Forwarded-For': '203.0.113.41' },
      });
      expect(otherClient.status).toBe(200);
      expect(otherClient.headers.get('X-RateLimit-Remaining')).toBe('59');

      const realIpClient = await app.request('/openapi.json', {
        headers: { 'X-Real-IP': '203.0.113.42' },
      });
      expect(realIpClient.status).toBe(200);
      expect(realIpClient.headers.get('X-RateLimit-Remaining')).toBe('59');

      const cloudflareClient = await app.request('/openapi.json', {
        headers: { 'CF-Connecting-IP': '203.0.113.43' },
      });
      expect(cloudflareClient.status).toBe(200);
      expect(cloudflareClient.headers.get('X-RateLimit-Remaining')).toBe('59');
    });
  });

  it('usa TRUSTED_PROXIES do ambiente como default', async () => {
    process.env.TRUSTED_PROXIES = '127.0.0.1, 10.0.0.1';
    await withTempDatabases(async ({ primary }) => {
      const app = createApp(primary, () => '127.0.0.1', { maxRequests: 2 });

      expect(
        (
          await app.request('/openapi.json', {
            headers: { 'X-Forwarded-For': '203.0.113.50' },
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await app.request('/openapi.json', {
            headers: { 'X-Forwarded-For': '203.0.113.50' },
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await app.request('/openapi.json', {
            headers: { 'X-Forwarded-For': '203.0.113.50' },
          })
        ).status,
      ).toBe(429);
      expect(
        (
          await app.request('/openapi.json', {
            headers: { 'X-Forwarded-For': '203.0.113.51' },
          })
        ).status,
      ).toBe(200);
    });
  });

  it('clearRateLimitBuckets libera o limite', async () => {
    await withTempDatabases(async ({ primary }) => {
      const app = createApp(primary, () => '198.51.100.60', { trustedProxies: [] });

      for (let request = 0; request < 60; request += 1) {
        expect((await app.request('/openapi.json')).status).toBe(200);
      }
      expect((await app.request('/openapi.json')).status).toBe(429);

      clearRateLimitBuckets();

      const released = await app.request('/openapi.json');
      expect(released.status).toBe(200);
      expect(released.headers.get('X-RateLimit-Remaining')).toBe('59');
    });
  });

  it('clearRateLimitBuckets tolera conexão já fechada', async () => {
    await withTempDatabases(async ({ primary }) => {
      createApp(primary, () => '198.51.100.70', { trustedProxies: [] });
      primary.close();
      expect(() => clearRateLimitBuckets()).not.toThrow();
    });
  });

  it('remove buckets expirados e reinicia a janela', async () => {
    // Congela apenas Date para que a janela de 20 ms não dependa da velocidade
    // do runner; setTimeout e o I/O continuam reais.
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      await withTempDatabases(async ({ primary }) => {
        vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

        const app = createApp(primary, () => '198.51.100.80', {
          trustedProxies: [],
          maxRequests: 2,
          windowMs: 20,
        });

        expect((await app.request('/openapi.json')).status).toBe(200);
        expect((await app.request('/openapi.json')).status).toBe(200);
        expect((await app.request('/openapi.json')).status).toBe(429);

        vi.setSystemTime(new Date('2026-01-01T00:00:00.050Z'));

        const renewed = await app.request('/openapi.json');
        expect(renewed.status).toBe(200);
        expect(renewed.headers.get('X-RateLimit-Remaining')).toBe('1');

        const rows = primary
          .prepare('SELECT ip, count FROM rate_limits')
          .all() as Array<{ ip: string; count: number }>;
        expect(rows).toEqual([{ ip: '198.51.100.80', count: 1 }]);
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
