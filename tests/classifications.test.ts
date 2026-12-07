import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { describe, expect, it } from 'vitest';
import {
  backfillClassifications,
  type BackfillResult,
  type ClassificationMapping,
} from '../src/classifications/backfill.js';

function freshDatabase(): Database.Database {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
  return sqlite;
}

interface QuestionIds {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
  g: number;
  h: number;
  i: number;
  j: number;
}

interface Fixture {
  db: Database.Database;
  questions: QuestionIds;
}

function fixture(): Fixture {
  const db = freshDatabase();

  const insertInstitution = db.prepare(
    'insert into institutions (slug, name, publish, license_status) values (?, ?, 1, ?)',
  );
  insertInstitution.run('fgv', 'FGV', 'incerto');
  insertInstitution.run('inep', 'INEP', 'incerto');
  insertInstitution.run('ufrn', 'UFRN', 'incerto');

  const insertExam = db.prepare(
    'insert into exams (year, day, source, institution_id) values (?, ?, ?, ?)',
  );
  const insertExamId = (year: number, day: number | null, source: string, institutionId: number) => {
    const result = insertExam.run(year, day, source, institutionId);
    return Number(result.lastInsertRowid);
  };

  const fgv2026Dia1 = insertExamId(2026, 1, 'fgv', 1);
  const fgv2026Dia2 = insertExamId(2026, 2, 'fgv', 1);
  const inep2026 = insertExamId(2026, null, 'inep', 2);
  const ufrn2027 = insertExamId(2027, 1, 'ufrn', 3);

  const insertQuestion = db.prepare(
    `insert into questions
      (external_id, source, exam_id, number, area, subject, topic, language, language_key,
       statement_html, statement_text)
     values (?, ?, ?, ?, 'linguagens', ?, ?, ?, ?, '<p>Questao sintetica</p>', 'Questao sintetica')`,
  );
  const insertQuestionId = (
    source: string,
    examId: number,
    number: number,
    language: string,
    subject: string | null,
    topic: string | null,
  ) => {
    const result = insertQuestion.run(
      `${source}:${examId}:${number}:${language}`,
      source,
      examId,
      number,
      subject,
      topic,
      language === '' ? null : language,
      language,
    );
    return Number(result.lastInsertRowid);
  };

  const questions = {
    a: insertQuestionId('fgv', fgv2026Dia1, 1, '', null, null),
    b: insertQuestionId('fgv', fgv2026Dia1, 2, 'ingles', null, null),
    c: insertQuestionId('fgv', fgv2026Dia1, 2, 'espanhol', null, null),
    d: insertQuestionId('fgv', fgv2026Dia1, 3, '', 'Existente', null),
    e: insertQuestionId('fgv', fgv2026Dia1, 4, '', null, 'Tópico existente'),
    f: insertQuestionId('fgv', fgv2026Dia1, 5, '', 'Preservar', 'Preservar'),
    g: insertQuestionId('fgv', fgv2026Dia2, 1, '', null, null),
    h: insertQuestionId('inep', inep2026, 1, '', null, null),
    i: insertQuestionId('inep', inep2026, 2, '', null, null),
    j: insertQuestionId('ufrn', ufrn2027, 1, '', null, null),
  };

  const insertAlternative = db.prepare(
    'insert into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)',
  );
  for (const letter of ['A', 'B', 'C', 'D', 'E']) {
    insertAlternative.run(questions.a, letter, `Alternativa ${letter}`, letter === 'A' ? 1 : 0);
  }
  db.prepare(
    'insert into assets (question_id, url, hash, alt_text, width, height, bytes) values (?, ?, ?, ?, ?, ?, ?)',
  ).run(questions.a, '/assets/aa/teste.webp', 'hash-teste', 'alt', 10, 10, 10);

  return { db, questions };
}

const mapping: ClassificationMapping = {
  version: 1,
  entries: [
    {
      source: 'fgv',
      year: 2026,
      day: 1,
      number: 1,
      language: null,
      subject: 'Matemática',
      topic: 'Progressão',
    },
    {
      source: 'fgv',
      year: 2026,
      day: 1,
      number: 1,
      language: null,
      subject: 'Matemática',
      topic: 'Progressão',
    },
    {
      source: 'fgv',
      year: 2026,
      day: 1,
      number: 2,
      language: 'ingles',
      subject: 'Inglês',
      topic: 'Reading',
    },
    {
      source: 'fgv',
      year: 2026,
      day: 1,
      number: 3,
      language: null,
      subject: 'Nova',
      topic: 'Tópico novo',
    },
    {
      source: 'fgv',
      year: 2026,
      day: 1,
      number: 4,
      language: null,
      subject: 'Nova disciplina',
      topic: 'Outro',
    },
    {
      source: 'fgv',
      year: 2026,
      day: 1,
      number: 5,
      language: null,
      subject: 'Tentativa',
      topic: 'Tentativa',
    },
    {
      source: 'fgv',
      year: 2026,
      day: 2,
      number: 1,
      language: null,
      subject: 'Geografia',
      topic: 'Clima',
    },
    {
      source: 'inep',
      year: 2026,
      day: null,
      number: 1,
      language: null,
      subject: 'História',
      topic: 'Brasil',
    },
    {
      source: 'inep',
      year: 2026,
      day: null,
      number: 2,
      language: null,
      subject: 'Física',
      topic: 'Mecânica',
    },
    {
      source: 'inep',
      year: 2026,
      day: null,
      number: 2,
      language: null,
      subject: 'Química',
      topic: 'Átomos',
    },
    {
      source: 'fgv',
      year: 2026,
      day: 1,
      number: 99,
      language: null,
      subject: 'Inexistente',
    },
    {
      source: 'fgv',
      year: 2099,
      day: 1,
      number: 1,
      language: null,
      subject: 'Inexistente',
    },
    {
      source: 'fgv',
      year: 2026,
      day: 1,
      number: 1,
      language: null,
    },
  ],
};

function rows(db: Database.Database): Array<{ id: number; subject: string | null; topic: string | null }> {
  return db.prepare('select id, subject, topic from questions order by id').all() as Array<{
    id: number;
    subject: string | null;
    topic: string | null;
  }>;
}

function coverageTotal(result: BackfillResult, field: 'subject' | 'topic'): number {
  return result.before.reduce((total, row) => total + row[field], 0);
}

describe('preenchimento de disciplina e tópico por mapping explícito', () => {
  it('preenche somente NULL, preserva existentes e ignora entradas ambíguas', () => {
    const { db, questions } = fixture();
    const first = backfillClassifications(db, mapping);

    expect(first.mappingEntries).toBe(13);
    expect(first.validEntries).toBe(12);
    expect(first.uniqueKeys).toBe(9);
    expect(first.duplicateEntries).toBe(1);
    expect(first.ambiguousKeys).toBe(1);
    expect(first.invalidEntries).toBe(1);
    expect(first.matched).toBe(7);
    expect(first.subjectUpdates).toBe(5);
    expect(first.topicUpdates).toBe(5);
    expect(first.subjectPreserved).toBe(2);
    expect(first.topicPreserved).toBe(2);
    expect(first.missingExam).toBe(1);
    expect(first.missingQuestion).toBe(1);

    const byId = new Map(rows(db).map((row) => [row.id, row]));
    expect(byId.get(questions.a)).toMatchObject({ subject: 'Matemática', topic: 'Progressão' });
    expect(byId.get(questions.b)).toMatchObject({ subject: 'Inglês', topic: 'Reading' });
    expect(byId.get(questions.c)).toMatchObject({ subject: null, topic: null });
    expect(byId.get(questions.d)).toMatchObject({ subject: 'Existente', topic: 'Tópico novo' });
    expect(byId.get(questions.e)).toMatchObject({
      subject: 'Nova disciplina',
      topic: 'Tópico existente',
    });
    expect(byId.get(questions.f)).toMatchObject({ subject: 'Preservar', topic: 'Preservar' });
    expect(byId.get(questions.g)).toMatchObject({ subject: 'Geografia', topic: 'Clima' });
    expect(byId.get(questions.h)).toMatchObject({ subject: 'História', topic: 'Brasil' });
    expect(byId.get(questions.i)).toMatchObject({ subject: null, topic: null });
    expect(byId.get(questions.j)).toMatchObject({ subject: null, topic: null });

    expect(coverageTotal(first, 'subject')).toBe(2);
    expect(coverageTotal(first, 'topic')).toBe(2);
    expect(first.after.reduce((total, row) => total + row.subject, 0)).toBe(7);
    expect(first.after.reduce((total, row) => total + row.topic, 0)).toBe(7);

    const totals = db
      .prepare(
        `select count(*) as questions,
                sum(case when subject is not null then 1 else 0 end) as subject,
                sum(case when topic is not null then 1 else 0 end) as topic
           from questions`,
      )
      .get() as { questions: number; subject: number; topic: number };
    expect(totals).toEqual({ questions: 10, subject: 7, topic: 7 });

    const fgv = first.sources.find((row) => row.source === 'fgv');
    expect(fgv).toMatchObject({
      questions: 7,
      subject: 6,
      topic: 6,
      matched: 6,
      subjectUpdates: 4,
      topicUpdates: 4,
      subjectPreserved: 2,
      topicPreserved: 2,
    });

    db.close();
  });

  it('é idempotente e não altera IDs, alternativas ou assets na segunda execução', () => {
    const { db, questions } = fixture();
    backfillClassifications(db, mapping);
    const firstSnapshot = rows(db);
    const firstCounts = {
      questions: (db.prepare('select count(*) as n from questions').get() as { n: number }).n,
      alternatives: (db.prepare('select count(*) as n from alternatives').get() as { n: number }).n,
      assets: (db.prepare('select count(*) as n from assets').get() as { n: number }).n,
    };

    const second = backfillClassifications(db, mapping);

    expect(second.subjectUpdates).toBe(0);
    expect(second.topicUpdates).toBe(0);
    expect(second.matched).toBe(7);
    expect(second.subjectPreserved).toBe(7);
    expect(second.topicPreserved).toBe(7);
    expect(rows(db)).toEqual(firstSnapshot);
    expect(rows(db).map((row) => row.id)).toContain(questions.a);
    expect({
      questions: (db.prepare('select count(*) as n from questions').get() as { n: number }).n,
      alternatives: (db.prepare('select count(*) as n from alternatives').get() as { n: number }).n,
      assets: (db.prepare('select count(*) as n from assets').get() as { n: number }).n,
    }).toEqual(firstCounts);

    db.close();
  });

  it('dry-run calcula as atualizações sem gravar', () => {
    const { db, questions } = fixture();
    const before = rows(db);
    const result = backfillClassifications(db, mapping, { dryRun: true });

    expect(result.dryRun).toBe(true);
    expect(result.subjectUpdates).toBe(5);
    expect(result.topicUpdates).toBe(5);
    expect(rows(db)).toEqual(before);
    expect(rows(db).find((row) => row.id === questions.a)).toMatchObject({
      subject: null,
      topic: null,
    });

    db.close();
  });
});
