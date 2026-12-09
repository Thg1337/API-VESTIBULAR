import { resolve } from 'node:path';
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

function insertQuestion(sqlite: Database.Database, text: string): number {
  sqlite.prepare("insert into exams (year, source) values (2099, 'enem.dev')").run();
  const examId = (sqlite.prepare('select id from exams').get() as { id: number }).id;
  const result = sqlite
    .prepare(
      `insert into questions
         (external_id, exam_id, number, area, language, language_key, statement_html, statement_text)
       values ('2099:1:', ?, 1, 'natureza', null, '', ?, ?)`,
    )
    .run(examId, `<p>${text}</p>`, text);
  return Number(result.lastInsertRowid);
}

function matches(sqlite: Database.Database, term: string): number {
  return (
    sqlite
      .prepare('select count(*) as n from questions_fts where questions_fts match ?')
      .get(`"${term}"`) as { n: number }
  ).n;
}

describe('triggers FTS5 (Sprint 1.1)', () => {
  it('indexa INSERT, UPDATE e DELETE e dobra dígitos subscritos', () => {
    const sqlite = freshDatabase();
    const triggers = sqlite
      .prepare("select name from sqlite_master where type = 'trigger' and name like 'questions_a_' order by name")
      .pluck()
      .all() as string[];
    expect(triggers).toEqual(['questions_ad', 'questions_ai', 'questions_au']);

    const id = insertQuestion(sqlite, 'Água e H₂CO₃ no saneamento');
    expect(matches(sqlite, 'saneamento')).toBe(1);
    expect(matches(sqlite, 'agua')).toBe(1);
    // O índice guarda H2CO3; a consulta com subscrito é normalizada pelo cliente/API.
    expect(matches(sqlite, 'h2co3')).toBe(1);

    sqlite.prepare('update questions set statement_text = ? where id = ?').run('Energia solar', id);
    expect(matches(sqlite, 'saneamento')).toBe(0);
    expect(matches(sqlite, 'h2co3')).toBe(0);
    expect(matches(sqlite, 'energia')).toBe(1);

    sqlite.prepare('delete from questions where id = ?').run(id);
    expect(matches(sqlite, 'energia')).toBe(0);
    expect((sqlite.prepare('select count(*) as n from questions_fts').get() as { n: number }).n).toBe(0);
    sqlite.close();
  });
});
