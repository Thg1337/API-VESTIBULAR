import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { describe, expect, it } from 'vitest';

function freshDatabase(): Database.Database {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
  return sqlite;
}

function insertExam(sqlite: Database.Database, year: number): number {
  sqlite.prepare("insert into exams (year, source) values (?, 'enem.dev')").run(year);
  const row = sqlite.prepare('select id from exams where year = ?').get(year) as { id: number };
  return row.id;
}

const INSERT_QUESTION = `
  insert into questions
    (external_id, exam_id, number, area, language, language_key, statement_html, statement_text)
  values (?, ?, ?, ?, ?, ?, ?, ?)
`;

describe('schema e migrations (Fase 1)', () => {
  it('cria as tabelas do contrato e a tabela FTS5', () => {
    const sqlite = freshDatabase();
    const rows = sqlite
      .prepare("select name from sqlite_master where type = 'table' and name not like 'sqlite_%'")
      .all() as Array<{ name: string }>;
    const names = rows.map((row) => row.name);

    expect(names).toEqual(
      expect.arrayContaining([
        'exams',
        'questions',
        'alternatives',
        'assets',
        'ingest_state',
        'questions_fts',
      ]),
    );
    sqlite.close();
  });

  it('indexa o enunciado no FTS5 e separa idiomas com o mesmo número', () => {
    const sqlite = freshDatabase();
    const examId = insertExam(sqlite, 2023);

    sqlite
      .prepare(INSERT_QUESTION)
      .run('2023:1:', examId, 1, 'linguagens', null, '', '<p>Água</p>', 'Água e saneamento');
    sqlite
      .prepare(INSERT_QUESTION)
      .run('2023:1:ingles', examId, 1, 'linguagens', 'ingles', 'ingles', '<p>Lake</p>', 'Lake and water');

    const hits = sqlite
      .prepare("select rowid from questions_fts where questions_fts match 'saneamento'")
      .all() as Array<{ rowid: number }>;
    expect(hits).toHaveLength(1);

    const count = sqlite.prepare('select count(*) as n from questions').get() as { n: number };
    expect(count.n).toBe(2);
    sqlite.close();
  });

  it('rejeita alternativa com letra fora de A-E e número repetido no mesmo idioma', () => {
    const sqlite = freshDatabase();
    const examId = insertExam(sqlite, 2023);
    sqlite
      .prepare(INSERT_QUESTION)
      .run('2023:1:', examId, 1, 'linguagens', null, '', '<p>Enunciado</p>', 'Enunciado');
    const questionId = (sqlite.prepare('select id from questions').get() as { id: number }).id;

    expect(() =>
      sqlite
        .prepare(
          'insert into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)',
        )
        .run(questionId, 'F', 'texto', 0),
    ).toThrow();

    expect(() =>
      sqlite
        .prepare(INSERT_QUESTION)
        .run('2023:1:dup', examId, 1, 'linguagens', null, '', '<p>Outro</p>', 'Outro'),
    ).toThrow();

    sqlite.close();
  });

  it('aplica a migration 0010 em banco temporário e garante uma prova sem dia por ano/fonte', () => {
    const scratch = resolve('data/tmp');
    mkdirSync(scratch, { recursive: true });
    const work = mkdtempSync(join(scratch, 'db-migration-'));
    const dbPath = join(work, 'enem.db');
    const sqlite = new Database(dbPath);
    try {
      sqlite.pragma('foreign_keys = ON');
      migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });

      const index = sqlite
        .prepare(
          "select sql from sqlite_master where type = 'index' and name = 'exams_year_source_null_day_unique'",
        )
        .get() as { sql: string } | undefined;
      expect(index?.sql).toMatch(/where\s+"exams"\."day"\s+is\s+null/i);

      const listed = sqlite.pragma('index_list(exams)') as Array<{
        name: string;
        unique: number;
        partial: number;
      }>;
      expect(listed).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            name: 'exams_year_source_null_day_unique',
            unique: 1,
            partial: 1,
          }),
        ]),
      );

      sqlite
        .prepare("insert into exams (year, day, source) values (2099, null, 'enem.dev')")
        .run();
      expect(() =>
        sqlite
          .prepare("insert into exams (year, day, source) values (2099, null, 'enem.dev')")
          .run(),
      ).toThrow(/UNIQUE constraint failed/);
      // Mesmo ano, outra fonte e mesmo ano com dia continuam permitidos.
      expect(() =>
        sqlite
          .prepare("insert into exams (year, day, source) values (2099, null, 'inep')")
          .run(),
      ).not.toThrow();
      expect(() =>
        sqlite
          .prepare("insert into exams (year, day, source) values (2099, 1, 'enem.dev')")
          .run(),
      ).not.toThrow();

      expect(sqlite.pragma('integrity_check')).toEqual([{ integrity_check: 'ok' }]);
    } finally {
      sqlite.close();
      rmSync(work, { recursive: true, force: true });
    }
  });
});
