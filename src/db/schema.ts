import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export const institutions = sqliteTable(
  'institutions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    publish: integer('publish').notNull().default(0),
    licenseStatus: text('license_status').notNull().default('incerto'),
    licenseNotes: text('license_notes'),
    sourceSite: text('source_site'),
  },
  (table) => [
    uniqueIndex('institutions_slug_unique').on(table.slug),
    check(
      'institutions_license_status_check',
      sql`${table.licenseStatus} in ('permitido', 'proibido', 'incerto')`,
    ),
  ],
);

export const exams = sqliteTable(
  'exams',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    year: integer('year').notNull(),
    day: integer('day'),
    source: text('source').notNull().default('enem.dev'),
    sourceUrl: text('source_url'),
    institutionId: integer('institution_id').references(() => institutions.id, {
      onDelete: 'set null',
    }),
  },
  (table) => [
    uniqueIndex('exams_year_day_source_unique').on(table.year, table.day, table.source),
    // O UNIQUE acima não cobre `day is null` (NULL é distinto de NULL no SQLite).
    // Garante no máximo uma prova sem dia por ano/fonte (prova única do ENEM/INEP).
    uniqueIndex('exams_year_source_null_day_unique')
      .on(table.year, table.source)
      .where(sql`${table.day} is null`),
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
    phase: text('phase'),
    questionType: text('question_type').notNull().default('multipla_escolha'),
    sourceDocumentId: integer('source_document_id'),
    extractionConfidence: real('extraction_confidence'),
    reviewStatus: text('review_status').notNull().default('pendente'),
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
    check(
      'questions_area_check',
      sql`${table.area} in ('linguagens', 'humanas', 'natureza', 'matematica', 'indefinida')`,
    ),
    check(
      'questions_question_type_check',
      sql`${table.questionType} in ('multipla_escolha', 'discursiva')`,
    ),
    check('questions_review_status_check', sql`${table.reviewStatus} in ('pendente', 'revisar', 'ok')`),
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
    // Quando a figura pertence a uma alternativa visual, preserva a letra.
    alternativeLetter: text('alternative_letter'),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    bytes: integer('bytes').notNull(),
    originalBytes: integer('original_bytes').notNull().default(0),
  },
  (table) => [
    index('assets_hash_idx').on(table.hash),
    index('assets_question_letter_idx').on(table.questionId, table.alternativeLetter),
    uniqueIndex('assets_question_stem_hash_unique').on(table.questionId, table.hash)
      .where(sql`${table.alternativeLetter} is null`),
    uniqueIndex('assets_question_alternative_hash_unique').on(table.questionId, table.alternativeLetter, table.hash)
      .where(sql`${table.alternativeLetter} is not null`),
    check(
      'assets_alternative_letter_check',
      sql`${table.alternativeLetter} is null or ${table.alternativeLetter} in ('A', 'B', 'C', 'D', 'E')`,
    ),
  ],
);

export const simuladoExclusions = sqliteTable('simulado_exclusions', {
  questionId: integer('question_id').primaryKey().references(() => questions.id, { onDelete: 'cascade' }),
  reason: text('reason').notNull(),
  sourceUrl: text('source_url').notNull(),
});

export const sharedContexts = sqliteTable(
  'shared_contexts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    examId: integer('exam_id')
      .notNull()
      .references(() => exams.id, { onDelete: 'cascade' }),
    // Chave estavel para o script de dados poder reexecutar sem duplicar.
    slug: text('slug').notNull(),
    kind: text('kind').notNull().default('texto'),
    title: text('title'),
    statementHtml: text('statement_html').notNull(),
    statementText: text('statement_text').notNull(),
    numberStart: integer('number_start').notNull(),
    numberEnd: integer('number_end').notNull(),
  },
  (table) => [
    uniqueIndex('shared_contexts_exam_slug_unique').on(table.examId, table.slug),
    index('shared_contexts_exam_numbers_idx').on(table.examId, table.numberStart, table.numberEnd),
    check(
      'shared_contexts_kind_check',
      sql`${table.kind} in ('texto', 'imagem', 'tabela', 'misto')`,
    ),
    check('shared_contexts_numbers_check', sql`${table.numberStart} <= ${table.numberEnd}`),
  ],
);

export const questionSharedContexts = sqliteTable(
  'question_shared_contexts',
  {
    questionId: integer('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    contextId: integer('context_id')
      .notNull()
      .references(() => sharedContexts.id, { onDelete: 'cascade' }),
    // holder = questao que ja traz o material no enunciado; dependent = recebe via API.
    role: text('role').notNull().default('dependent'),
  },
  (table) => [
    primaryKey({ columns: [table.questionId, table.contextId] }),
    index('question_shared_contexts_context_idx').on(table.contextId),
    check('question_shared_contexts_role_check', sql`${table.role} in ('holder', 'dependent')`),
  ],
);

export const ingestState = sqliteTable('ingest_state', {
  key: text('key').primaryKey(),
  value: text('value'),
  updatedAt: text('updated_at').notNull(),
});

export const sourceDocuments = sqliteTable(
  'source_documents',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    institutionId: integer('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    examId: integer('exam_id').references(() => exams.id, { onDelete: 'set null' }),
    url: text('url').notNull(),
    sha256: text('sha256').notNull(),
    pages: integer('pages'),
    kind: text('kind').notNull(),
    fetchedAt: text('fetched_at').notNull(),
  },
  (table) => [
    uniqueIndex('source_documents_sha256_unique').on(table.sha256),
    check('source_documents_kind_check', sql`${table.kind} in ('prova', 'gabarito')`),
  ],
);

export type Exam = typeof exams.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type Alternative = typeof alternatives.$inferSelect;
export type Asset = typeof assets.$inferSelect;
export type SharedContext = typeof sharedContexts.$inferSelect;
export type QuestionSharedContext = typeof questionSharedContexts.$inferSelect;
