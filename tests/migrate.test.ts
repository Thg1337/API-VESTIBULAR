import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';

function runMigrate(dbPath: string) {
  const tsxCli = resolve(process.cwd(), 'node_modules', 'tsx', 'dist', 'cli.mjs');
  return spawnSync(process.execPath, [tsxCli, resolve('src/db/migrate.ts')], {
    cwd: process.cwd(),
    encoding: 'utf8',
    timeout: 120_000,
    env: { ...process.env, DB_PATH: dbPath },
  });
}

describe('migrate.ts (Sprint 1.7)', () => {
  it('aplica todas as migrations em banco vazio, é idempotente e mantém FTS5', () => {
    const scratch = resolve('data/tmp');
    mkdirSync(scratch, { recursive: true });
    const work = mkdtempSync(join(scratch, 'migrate-test-'));
    const dbPath = join(work, 'enem.db');
    try {
      const first = runMigrate(dbPath);
      expect(first.status, first.stderr || first.stdout).toBe(0);
      const second = runMigrate(dbPath);
      expect(second.status, second.stderr || second.stdout).toBe(0);

      const sqlite = new Database(dbPath, { readonly: true });
      try {
        expect(sqlite.prepare('pragma integrity_check').pluck().get()).toBe('ok');
        const tables = sqlite
          .prepare("select name from sqlite_master where type = 'table' and name not like 'sqlite_%'")
          .pluck()
          .all() as string[];
        expect(tables).toEqual(
          expect.arrayContaining(['exams', 'questions', 'alternatives', 'assets', 'questions_fts']),
        );
        const triggers = sqlite
          .prepare("select name from sqlite_master where type = 'trigger' and name like 'questions_a_'")
          .pluck()
          .all() as string[];
        expect(triggers.sort()).toEqual(['questions_ad', 'questions_ai', 'questions_au']);
        const indexes = sqlite
          .prepare("select name from sqlite_master where type = 'index'")
          .pluck()
          .all() as string[];
        expect(indexes).toContain('exams_year_source_null_day_unique');
      } finally {
        sqlite.close();
      }
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }, 240_000);
});
