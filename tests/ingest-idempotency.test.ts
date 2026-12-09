import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { describe, expect, it } from 'vitest';
import type { SourceQuestion } from '../src/ingest/types.js';

function syntheticQuestion(): SourceQuestion {
  const letters = ['A', 'B', 'C', 'D', 'E'] as const;
  return {
    title: 'Questão sintética 2099',
    index: 1,
    discipline: 'linguagens',
    language: null,
    year: 2099,
    context: 'Enunciado sintético idempotente',
    files: [],
    correctAlternative: 'B',
    alternativesIntroduction: null,
    alternatives: letters.map((letter) => ({
      letter,
      text: `Alternativa sintética ${letter}`,
      file: null,
      isCorrect: letter === 'B',
    })),
  };
}

function snapshot(dbPath: string): string {
  const db = new Database(dbPath, { readonly: true });
  try {
    return JSON.stringify({
      questions: db
        .prepare(
          'select id, external_id, answer, status, answer_verified, statement_text from questions order by id',
        )
        .all(),
      alternatives: db
        .prepare('select question_id, letter, text, is_correct from alternatives order by question_id, letter')
        .all(),
      checkpoints: db
        .prepare("select key, value from ingest_state where key like 'question:%' order by key")
        .all(),
    });
  } finally {
    db.close();
  }
}

function runIngest(work: string, dbPath: string) {
  const tsxCli = resolve(process.cwd(), 'node_modules', 'tsx', 'dist', 'cli.mjs');
  return spawnSync(process.execPath, [tsxCli, resolve('src/ingest/ingest.ts')], {
    cwd: work,
    encoding: 'utf8',
    timeout: 30_000,
    env: {
      ...process.env,
      DB_PATH: dbPath,
      INGEST_YEARS: '2099',
      INGEST_DOWNLOAD_DELAY_MS: '0',
    },
  });
}

describe('idempotência da ingestão (Sprint 1, critério 12)', () => {
  it('duas execuções mantêm o mesmo estado lógico do banco', () => {
    const scratch = resolve('data/tmp');
    mkdirSync(scratch, { recursive: true });
    const work = mkdtempSync(join(scratch, 'ingest-idempotency-'));
    const dbPath = join(work, 'data', 'enem.db');
    mkdirSync(join(work, 'data', 'cache'), { recursive: true });
    const question = syntheticQuestion();
    writeFileSync(
      join(work, 'data', 'cache', '2099.json.gz'),
      gzipSync(JSON.stringify({ year: 2099, exam: { year: 2099 }, questions: [question] })),
    );

    const sqlite = new Database(dbPath);
    try {
      sqlite.pragma('foreign_keys = ON');
      migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
      sqlite
        .prepare('insert into ingest_state (key, value, updated_at) values (?, ?, ?)')
        .run(
          'gabarito:2099',
          JSON.stringify({
            byNumber: [[1, 'B']],
            byLanguage: { ingles: [], espanhol: [] },
            anuladas: [],
            sourceUrl: 'https://example.test/d1 + https://example.test/d2',
          }),
          new Date().toISOString(),
        );
    } finally {
      sqlite.close();
    }

    try {
      const first = runIngest(work, dbPath);
      expect(first.status, first.stderr || first.stdout).toBe(0);
      const afterFirst = snapshot(dbPath);
      expect(JSON.parse(afterFirst).questions).toHaveLength(1);

      const second = runIngest(work, dbPath);
      expect(second.status, second.stderr || second.stdout).toBe(0);
      expect(snapshot(dbPath)).toBe(afterFirst);

      const report = readFileSync(join(work, 'reports', 'ingestao.md'), 'utf8');
      expect(report).toContain('| 2099 |');
      const checks = new Database(dbPath, { readonly: true });
      try {
        expect(checks.prepare('select count(*) from questions').pluck().get()).toBe(1);
        expect(checks.prepare('select count(*) from alternatives').pluck().get()).toBe(5);
        expect(
          checks
            .prepare("select count(*) from ingest_state where key = 'question:2099:1:'")
            .pluck()
            .get(),
        ).toBe(1);
      } finally {
        checks.close();
      }
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }, 60_000);
});
