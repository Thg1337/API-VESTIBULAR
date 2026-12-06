import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const exams = sqliteTable(
  'exams',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    year: integer('year').notNull(),
    day: integer('day'),
    source: text('source').notNull().default('enem.dev'),
    sourceUrl: text('source_url'),
  },
  (table) => [
    uniqueIndex('exams_year_day_unique').on(table.year, table.day),
    index('exams_year_idx').on(table.year),
  ],
);

export const questions = sqliteTable(
  'questions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    externalId: text('external_id').notNull(),
    source: text('source').notNull().default('enem.dev'),
    examId: integer('exam_id')
      .notNull()
      .references(() => exams.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    area: text('area').notNull(),
    subject: text('subject'),
    topic: text('topic'),
    language: text('language'),
    // A fonte repete o índice entre idiomas; language_key remove a ambiguidade do NULL no UNIQUE do SQLite.
    languageKey: text('language_key').notNull().default(''),
    statementHtml: text('statement_html').notNull(),
    statementText: text('statement_text').notNull(),
    answer: text('answer'),
    status: text('status').notNull().default('ok'),
    hasImage: integer('has_image').notNull().default(0),
    answerVerified: integer('answer_verified').notNull().default(0),
  },
  (table) => [
    uniqueIndex('questions_source_external_unique').on(table.source, table.externalId),
    uniqueIndex('questions_exam_number_language_unique').on(
      table.examId,
      table.number,
      table.languageKey,
    ),
    index('questions_exam_number_idx').on(table.examId, table.number),
    index('questions_area_subject_idx').on(table.area, table.subject),
    check(
      'questions_answer_check',
      sql`${table.answer} is null or ${table.answer} in ('A', 'B', 'C', 'D', 'E')`,
    ),
    check('questions_status_check', sql`${table.status} in ('ok', 'anulada')`),
    check('questions_area_check', sql`${table.area} in ('linguagens', 'humanas', 'natureza', 'matematica')`),
  ],
);

export const alternatives = sqliteTable(
  'alternatives',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    questionId: integer('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    letter: text('letter').notNull(),
    text: text('text').notNull(),
    isCorrect: integer('is_correct').notNull(),
  },
  (table) => [
    uniqueIndex('alternatives_question_letter_unique').on(table.questionId, table.letter),
    check('alternatives_letter_check', sql`${table.letter} in ('A', 'B', 'C', 'D', 'E')`),
    check('alternatives_is_correct_check', sql`${table.isCorrect} in (0, 1)`),
  ],
);

export const assets = sqliteTable(
  'assets',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    questionId: integer('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    hash: text('hash').notNull(),
    altText: text('alt_text'),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    bytes: integer('bytes').notNull(),
    originalBytes: integer('original_bytes').notNull().default(0),
  },
  (table) => [uniqueIndex('assets_hash_unique').on(table.hash)],
);

export const ingestState = sqliteTable('ingest_state', {
  key: text('key').primaryKey(),
  value: text('value'),
  updatedAt: text('updated_at').notNull(),
});

export type Exam = typeof exams.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type Alternative = typeof alternatives.$inferSelect;
export type Asset = typeof assets.$inferSelect;
