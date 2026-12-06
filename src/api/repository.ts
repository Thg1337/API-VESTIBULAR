import type Database from 'better-sqlite3';
import type { z } from '@hono/zod-openapi';
import type {
  AlternativeSchema,
  ExamSchema,
  QuestionSchema,
  SubjectSchema,
} from './schemas.js';

type Exam = z.infer<typeof ExamSchema>;
type Question = z.infer<typeof QuestionSchema>;
type Alternative = z.infer<typeof AlternativeSchema>;
type Subject = z.infer<typeof SubjectSchema>;

interface ExamRow {
  id: number;
  year: number;
  day: number | null;
  source: string;
  source_url: string | null;
}

interface QuestionRow {
  id: number;
  external_id: string;
  exam_id: number;
  number: number;
  area: string;
  subject: string | null;
  topic: string | null;
  language: string | null;
  statement_html: string;
  statement_text: string;
  answer: string | null;
  status: string;
  has_image: number;
  answer_verified: number;
}

interface AlternativeRow {
  letter: string;
  text: string;
  is_correct: number;
}

interface AssetRow {
  url: string;
  alt_text: string | null;
  width: number;
  height: number;
  bytes: number;
}

export interface Paged<T> {
  data: T[];
  pagination: { total: number; limit: number; offset: number };
}

function mapExam(row: ExamRow): Exam {
  return {
    id: row.id,
    year: row.year,
    day: row.day,
    source: row.source,
    sourceUrl: row.source_url,
  };
}

function mapQuestion(db: Database.Database, row: QuestionRow): Question {
  const alternatives = db
    .prepare('select letter, text, is_correct from alternatives where question_id = ? order by letter')
    .all(row.id) as AlternativeRow[];
  const assets = db
    .prepare('select url, alt_text, width, height, bytes from assets where question_id = ? order by id')
    .all(row.id) as AssetRow[];

  return {
    id: row.id,
    externalId: row.external_id,
    examId: row.exam_id,
    number: row.number,
    area: row.area as Question['area'],
    subject: row.subject,
    topic: row.topic,
    // No banco, '' representa o idioma ausente (UNIQUE com NULL não funciona no SQLite).
    language: row.language === '' ? null : row.language,
    statementHtml: row.statement_html,
    statementText: row.statement_text,
    answer: row.answer as Question['answer'],
    status: row.status as Question['status'],
    hasImage: row.has_image === 1,
    answerVerified: row.answer_verified === 1,
    alternatives: alternatives.map((alternative) => ({
      letter: alternative.letter as Alternative['letter'],
      text: alternative.text,
      isCorrect: alternative.is_correct === 1,
    })),
    assets: assets.map((asset) => ({
      url: asset.url,
      altText: asset.alt_text,
      width: asset.width,
      height: asset.height,
      bytes: asset.bytes,
    })),
  };
}

function paged<T>(data: T[], total: number, limit: number, offset: number): Paged<T> {
  return { data, pagination: { total, limit, offset } };
}

export function listExams(db: Database.Database, limit: number, offset: number): Paged<Exam> {
  const total = (db.prepare('select count(*) as n from exams').get() as { n: number }).n;
  const rows = db
    .prepare('select id, year, day, source, source_url from exams order by year desc, id limit ? offset ?')
    .all(limit, offset) as ExamRow[];
  return paged(rows.map(mapExam), total, limit, offset);
}

export function getExam(db: Database.Database, year: number): Exam | null {
  const row = db
    .prepare('select id, year, day, source, source_url from exams where year = ? and day is null')
    .get(year) as ExamRow | undefined;
  return row ? mapExam(row) : null;
}

export interface QuestionFilters {
  year?: number | undefined;
  area?: Question['area'] | undefined;
  subject?: string | undefined;
  topic?: string | undefined;
  language?: string | undefined;
}

function whereClause(filters: QuestionFilters, alias = 'q'): { sql: string; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (filters.year !== undefined) {
    clauses.push('e.year = ?');
    params.push(filters.year);
  }
  if (filters.area !== undefined) {
    clauses.push(`${alias}.area = ?`);
    params.push(filters.area);
  }
  if (filters.subject !== undefined) {
    clauses.push(`${alias}.subject = ?`);
    params.push(filters.subject);
  }
  if (filters.topic !== undefined) {
    clauses.push(`${alias}.topic = ?`);
    params.push(filters.topic);
  }
  if (filters.language !== undefined) {
    clauses.push(`${alias}.language = ?`);
    params.push(filters.language);
  }
  return { sql: clauses.length ? `where ${clauses.join(' and ')}` : '', params };
}

export function listQuestions(
  db: Database.Database,
  filters: QuestionFilters,
  limit: number,
  offset: number,
): Paged<Question> {
  const { sql, params } = whereClause(filters);
  const total = (
    db.prepare(`select count(*) as n from questions q ${aliasJoin()} ${sql}`).get(...params) as { n: number }
  ).n;
  const rows = db
    .prepare(
      `select q.id, q.external_id, q.exam_id, q.number, q.area, q.subject, q.topic, q.language, ` +
        `q.statement_html, q.statement_text, q.answer, q.status, q.has_image, q.answer_verified ` +
        `from questions q join exams e on e.id = q.exam_id ${sql} ` +
        `order by e.year desc, q.number, q.language_key limit ? offset ?`,
    )
    .all(...params, limit, offset) as QuestionRow[];
  return paged(rows.map((row) => mapQuestion(db, row)), total, limit, offset);
}

function aliasJoin(): string {
  return 'join exams e on e.id = q.exam_id';
}

export function getQuestion(db: Database.Database, id: number): Question | null {
  const row = db.prepare('select * from questions where id = ?').get(id) as QuestionRow | undefined;
  return row ? mapQuestion(db, row) : null;
}

export function getRandomQuestion(db: Database.Database, filters: QuestionFilters): Question | null {
  const { sql, params } = whereClause(filters);
  const row = db
    .prepare(
      `select q.id, q.external_id, q.exam_id, q.number, q.area, q.subject, q.topic, q.language, ` +
        `q.statement_html, q.statement_text, q.answer, q.status, q.has_image, q.answer_verified ` +
        `from questions q join exams e on e.id = q.exam_id ${sql} order by random() limit 1`,
    )
    .get(...params) as QuestionRow | undefined;
  return row ? mapQuestion(db, row) : null;
}

export function listSubjects(db: Database.Database): Subject[] {
  const rows = db
    .prepare(
      'select area, subject, topic, count(*) as total from questions ' +
        'where subject is not null group by area, subject, topic order by area, subject, topic',
    )
    .all() as Array<{ area: string; subject: string; topic: string | null; total: number }>;
  return rows.map((row) => ({
    area: row.area as Subject['area'],
    subject: row.subject,
    topic: row.topic,
    total: row.total,
  }));
}

export function searchQuestions(
  db: Database.Database,
  query: string,
  limit: number,
  offset: number,
): Paged<Question> {
  const total = (
    db
      .prepare('select count(*) as n from questions_fts where questions_fts match ?')
      .get(query) as { n: number }
  ).n;
  const rows = db
    .prepare(
      `select q.id, q.external_id, q.exam_id, q.number, q.area, q.subject, q.topic, q.language, ` +
        `q.statement_html, q.statement_text, q.answer, q.status, q.has_image, q.answer_verified ` +
        `from questions_fts f join questions q on q.id = f.rowid ` +
        `where questions_fts match ? order by q.id limit ? offset ?`,
    )
    .all(query, limit, offset) as QuestionRow[];
  return paged(rows.map((row) => mapQuestion(db, row)), total, limit, offset);
}

export function healthCounts(db: Database.Database): { exams: number; questions: number } {
  return {
    exams: (db.prepare('select count(*) as n from exams').get() as { n: number }).n,
    questions: (db.prepare('select count(*) as n from questions').get() as { n: number }).n,
  };
}
