import { searchTokens } from '../search/index-format.js';
import type Database from 'better-sqlite3';
import type { z } from '@hono/zod-openapi';
import type {
  AlternativeSchema,
  ExamSchema,
  QuestionSchema,
  SharedContextSchema,
  SubjectSchema,
} from './schemas.js';
import { isUsableAlternativeText, simuladoCondition } from './simulado.js';

type Exam = z.infer<typeof ExamSchema>;
type Question = z.infer<typeof QuestionSchema>;
type Alternative = z.infer<typeof AlternativeSchema>;
type Subject = z.infer<typeof SubjectSchema>;
type SharedContext = z.infer<typeof SharedContextSchema>;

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
  simulado_excluded: number;
  answer_verified: number;
  question_type: string;
}

interface AlternativeRow {
  letter: string;
  text: string;
  is_correct: number;
}

interface AssetRow {
  url: string;
  alt_text: string | null;
  alternative_letter: string | null;
  width: number;
  height: number;
  bytes: number;
}

interface SharedContextRow {
  id: number;
  kind: string;
  title: string | null;
  statement_html: string;
  statement_text: string;
  number_start: number;
  number_end: number;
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

function questionIsReadyForSimulado(
  row: QuestionRow,
  alternatives: Array<{ letter: string; text: string }>,
  assets: Array<{ alternativeLetter: string | null }>,
): boolean {
  if (row.question_type !== 'multipla_escolha') return false;
  if (row.simulado_excluded === 1) return false;
  if (row.status === 'anulada') return false;
  if (row.answer_verified !== 1 || row.answer === null) return false;
  if (alternatives.length < 2) return false;
  if (!alternatives.some((alternative) => alternative.letter === row.answer)) return false;
  return alternatives.every(
    (alternative) =>
      isUsableAlternativeText(alternative.text) ||
      assets.some((asset) => asset.alternativeLetter === alternative.letter),
  );
}

function mapSharedContext(db: Database.Database, questionId: number): SharedContext | null {
  const row = db
    .prepare(
      'select sc.id, sc.kind, sc.title, sc.statement_html, sc.statement_text, ' +
        'sc.number_start, sc.number_end from question_shared_contexts qsc ' +
        'join shared_contexts sc on sc.id = qsc.context_id ' +
        "where qsc.question_id = ? and qsc.role = 'dependent' order by sc.id limit 1",
    )
    .get(questionId) as SharedContextRow | undefined;
  if (!row) return null;

  const questionNumbers: number[] = [];
  for (let number = row.number_start; number <= row.number_end; number += 1) {
    questionNumbers.push(number);
  }

  return {
    id: row.id,
    kind: row.kind as SharedContext['kind'],
    title: row.title,
    statementHtml: row.statement_html,
    statementText: row.statement_text,
    questionNumbers,
  };
}

function mapQuestion(db: Database.Database, row: QuestionRow): Question {
  const alternatives = db
    .prepare('select letter, text, is_correct from alternatives where question_id = ? order by letter')
    .all(row.id) as AlternativeRow[];
  const assets = db
    .prepare(
      'select url, alt_text, alternative_letter, width, height, bytes from assets where question_id = ? order by id',
    )
    .all(row.id) as AssetRow[];

  const mappedAlternatives = alternatives.map((alternative) => ({
    letter: alternative.letter as Alternative['letter'],
    text: alternative.text,
    isCorrect: alternative.is_correct === 1,
  }));
  const mappedAssets = assets.map((asset) => ({
    url: asset.url,
    altText: asset.alt_text,
    alternativeLetter: asset.alternative_letter as Alternative['letter'] | null,
    width: asset.width,
    height: asset.height,
    bytes: asset.bytes,
  }));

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
    questionType: row.question_type as Question['questionType'],
    simulado: questionIsReadyForSimulado(row, mappedAlternatives, mappedAssets),
    sharedContext: mapSharedContext(db, row.id),
    alternatives: mappedAlternatives,
    assets: mappedAssets,
  };
}

function paged<T>(data: T[], total: number, limit: number, offset: number): Paged<T> {
  return { data, pagination: { total, limit, offset } };
}

const PUBLIC_ONLY = 'coalesce(i.publish, 1) = 1';

export interface ExamFilters {
  examId?: number | undefined;
  institution?: string | undefined;
  source?: string | undefined;
  year?: number | undefined;
  day?: number | undefined;
  area?: Question['area'] | undefined;
}

function examClauses(filters: ExamFilters, year?: number): { clauses: string[]; params: unknown[] } {
  const clauses: string[] = [PUBLIC_ONLY];
  const params: unknown[] = [];

  if (year !== undefined) {
    clauses.push('e.year = ?');
    params.push(year);
  }
  if (filters.examId !== undefined) {
    clauses.push('e.id = ?');
    params.push(filters.examId);
  }
  if (filters.institution !== undefined) {
    clauses.push('i.slug = ?');
    params.push(filters.institution);
  }
  if (filters.source !== undefined) {
    clauses.push('e.source = ?');
    params.push(filters.source);
  }
  if (filters.year !== undefined) {
    clauses.push('e.year = ?');
    params.push(filters.year);
  }
  if (filters.day !== undefined) {
    clauses.push('e.day = ?');
    params.push(filters.day);
  }
  if (filters.area !== undefined) {
    clauses.push(
      'exists (select 1 from questions qa where qa.exam_id = e.id and qa.area = ?)',
    );
    params.push(filters.area);
  }

  return { clauses, params };
}

export function listExams(
  db: Database.Database,
  filters: ExamFilters,
  limit: number,
  offset: number,
): Paged<Exam> {
  const { clauses, params } = examClauses(filters);
  const where = clauses.join(' and ');
  const total = (
    db
      .prepare(
        `select count(*) as n from exams e left join institutions i on i.id = e.institution_id where ${where}`,
      )
      .get(...params) as { n: number }
  ).n;
  const rows = db
    .prepare(
      `select e.id, e.year, e.day, e.source, e.source_url from exams e ` +
        `left join institutions i on i.id = e.institution_id where ${where} ` +
        'order by e.year desc, e.id limit ? offset ?',
    )
    .all(...params, limit, offset) as ExamRow[];
  return paged(rows.map(mapExam), total, limit, offset);
}

export function getExam(
  db: Database.Database,
  year: number,
  filters: ExamFilters = {},
): Exam | null {
  const select =
    'select e.id, e.year, e.day, e.source, e.source_url from exams e ' +
    'left join institutions i on i.id = e.institution_id ';
  const { clauses, params } = examClauses(filters, year);

  const hasFilter =
    filters.examId !== undefined ||
    filters.institution !== undefined ||
    filters.source !== undefined ||
    filters.year !== undefined ||
    filters.day !== undefined ||
    filters.area !== undefined;

  if (!hasFilter) {
    // Compatibilidade: o endpoint por ano foi criado para o ENEM (day NULL).
    const enem = db
      .prepare(`${select} where ${clauses.join(' and ')} and e.day is null order by e.id limit 1`)
      .get(...params) as ExamRow | undefined;
    if (enem) return mapExam(enem);

    // Fallback seguro: se o ano tem uma unica prova publicada, ela e inequivoca.
    const total = (
      db
        .prepare(
          `select count(*) as n from exams e left join institutions i on i.id = e.institution_id ` +
            'where e.year = ? and ' +
            PUBLIC_ONLY,
        )
        .get(year) as { n: number }
    ).n;
    if (total !== 1) return null;
    const only = db
      .prepare(`${select} where ${clauses.join(' and ')} order by e.id limit 1`)
      .get(...params) as ExamRow | undefined;
    return only ? mapExam(only) : null;
  }

  const row = db
    .prepare(`${select} where ${clauses.join(' and ')} order by e.id limit 1`)
    .get(...params) as ExamRow | undefined;
  return row ? mapExam(row) : null;
}

export function getExamById(db: Database.Database, id: number): Exam | null {
  const row = db
    .prepare(
      'select e.id, e.year, e.day, e.source, e.source_url from exams e ' +
        'left join institutions i on i.id = e.institution_id ' +
        `where e.id = ? and ${PUBLIC_ONLY}`,
    )
    .get(id) as ExamRow | undefined;
  return row ? mapExam(row) : null;
}

export function listInstitutions(db: Database.Database): Array<{
  slug: string;
  name: string;
  licenseStatus: string;
}> {
  return db
    .prepare('select slug, name, license_status as licenseStatus from institutions where publish = 1')
    .all() as Array<{ slug: string; name: string; licenseStatus: string }>;
}

export interface QuestionFilters {
  examId?: number | undefined;
  year?: number | undefined;
  area?: Question['area'] | undefined;
  subject?: string | undefined;
  topic?: string | undefined;
  language?: string | undefined;
  institution?: string | undefined;
  source?: string | undefined;
  day?: number | undefined;
  phase?: string | undefined;
  questionType?: string | undefined;
  answer?: Question['answer'] | undefined;
  status?: Question['status'] | undefined;
  hasImage?: boolean | undefined;
  answerVerified?: boolean | undefined;
  simulado?: boolean | undefined;
}

const HAS_IMAGE = `(q.statement_html like '%<img%'
  or exists (select 1 from assets ai where ai.question_id = q.id)
  or exists (select 1 from alternatives ai where ai.question_id = q.id
    and (ai.text like 'https://enem.dev/%' or ai.text like '/assets/%.webp'
      or ai.text like './assets/%.webp'))
  or exists (select 1 from question_shared_contexts qi join shared_contexts si on si.id = qi.context_id
    where qi.question_id = q.id and qi.role = 'dependent' and si.statement_html like '%<img%'))`;

function filterClauses(
  filters: QuestionFilters,
  alias = 'q',
): { clauses: string[]; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (filters.examId !== undefined) {
    clauses.push(`${alias}.exam_id = ?`);
    params.push(filters.examId);
  }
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
  if (filters.institution !== undefined) {
    clauses.push('i.slug = ?');
    params.push(filters.institution);
  }
  if (filters.source !== undefined) {
    clauses.push('e.source = ?');
    params.push(filters.source);
  }
  if (filters.day !== undefined) {
    clauses.push('e.day = ?');
    params.push(filters.day);
  }
  if (filters.phase !== undefined) {
    clauses.push(`${alias}.phase = ?`);
    params.push(filters.phase);
  }
  if (filters.questionType !== undefined) {
    clauses.push(`${alias}.question_type = ?`);
    params.push(filters.questionType);
  }
  if (filters.answer !== undefined) {
    clauses.push(`${alias}.answer = ?`);
    params.push(filters.answer);
  }
  if (filters.status !== undefined) {
    clauses.push(`${alias}.status = ?`);
    params.push(filters.status);
  }
  if (filters.hasImage !== undefined) {
    clauses.push(`${HAS_IMAGE} = ?`);
    params.push(filters.hasImage ? 1 : 0);
  }
  if (filters.answerVerified !== undefined) {
    clauses.push(`${alias}.answer_verified = ?`);
    params.push(filters.answerVerified ? 1 : 0);
  }
  if (filters.simulado !== undefined) {
    const condition = simuladoCondition(alias);
    // `simulado=false` é um filtro explícito: mantém apenas as questões que
    // não satisfazem a condição. O coalesce evita que NULL (gabarito ausente)
    // escape do complemento por lógica de três valores do SQLite.
    clauses.push(filters.simulado ? condition.sql : `not coalesce(${condition.sql}, 0)`);
    params.push(...condition.params);
  }
  clauses.push(PUBLIC_ONLY);
  return { clauses, params };
}

function whereClause(filters: QuestionFilters, alias = 'q'): { sql: string; params: unknown[] } {
  const { clauses, params } = filterClauses(filters, alias);
  return { sql: `where ${clauses.join(' and ')}`, params };
}

function questionJoins(): string {
  return 'join exams e on e.id = q.exam_id left join institutions i on i.id = e.institution_id';
}

const QUESTION_COLUMNS =
  'q.id, q.external_id, q.exam_id, q.number, q.area, q.subject, q.topic, q.language, ' +
  `q.statement_html, q.statement_text, q.answer, q.status, ${HAS_IMAGE} as has_image, q.answer_verified, ` +
  'q.question_type, exists (select 1 from simulado_exclusions sx where sx.question_id = q.id) as simulado_excluded';

export function listQuestions(
  db: Database.Database,
  filters: QuestionFilters,
  limit: number,
  offset: number,
): Paged<Question> {
  const { sql, params } = whereClause(filters);
  const total = (
    db.prepare(`select count(*) as n from questions q ${questionJoins()} ${sql}`).get(...params) as {
      n: number;
    }
  ).n;
  const rows = db
    .prepare(
      `select ${QUESTION_COLUMNS} from questions q ${questionJoins()} ${sql} ` +
        // q.id fecha empates de ano/numero/idioma entre provas diferentes. Sem
        // ele o SQLite pode devolver os empates em ordem arbitraria, o que
        // impedia o acervo estatico de reproduzir a sequencia da REST.
        `order by e.year desc, q.number, q.language_key, q.id limit ? offset ?`,
    )
    .all(...params, limit, offset) as QuestionRow[];
  return paged(rows.map((row) => mapQuestion(db, row)), total, limit, offset);
}

export function getQuestion(db: Database.Database, id: number): Question | null {
  const row = db
    .prepare(
      `select ${QUESTION_COLUMNS} from questions q join exams e on e.id = q.exam_id ` +
        `left join institutions i on i.id = e.institution_id where q.id = ? and ${PUBLIC_ONLY}`,
    )
    .get(id) as QuestionRow | undefined;
  return row ? mapQuestion(db, row) : null;
}

export function getRandomQuestion(db: Database.Database, filters: QuestionFilters): Question | null {
  const { sql, params } = whereClause(filters);
  const row = db
    .prepare(
      `select ${QUESTION_COLUMNS} from questions q ${questionJoins()} ${sql} order by random() limit 1`,
    )
    .get(...params) as QuestionRow | undefined;
  return row ? mapQuestion(db, row) : null;
}

export function listSubjects(db: Database.Database): Subject[] {
  const rows = db
    .prepare(
      `select q.area, q.subject, q.topic, count(*) as total from questions q ${questionJoins()} ` +
        `where q.subject is not null and trim(q.subject) <> '' and ${PUBLIC_ONLY} ` +
        'group by q.area, q.subject, q.topic order by q.area, q.subject, q.topic',
    )
    .all() as Array<{ area: string; subject: string; topic: string | null; total: number }>;
  return rows.map((row) => ({
    area: row.area as Subject['area'],
    subject: row.subject,
    topic: row.topic,
    total: row.total,
  }));
}

/**
 * Converte texto livre em uma consulta FTS5 segura.
 *
 * A entrada do usuario nao pode ser repassada crua ao MATCH: `COVID-19`, por
 * exemplo, e interpretado pelo FTS5 como uma expressao (coluna `COVID` menos
 * `19`) e responde 400. Aqui separamos letras/numeros, removemos acentos e
 * exigimos todos os termos com AND. Assim `COVID-19` vira `"covid" AND "19"`.
 *
 * Usamos NFD, e nao NFKD, para acompanhar o tokenizador unicode61 do FTS5:
 * NFKD transformaria `𝑎` em `a` e `²` em `2`, criando consultas que o indice
 * (que preserva esses caracteres como tokens proprios) nao encontra.
 *
 * `\p{Co}` mantem caracteres de uso privado no token, como o unicode61 faz.
 * As dobras de micro/phi/sigma final ficam a cargo do proprio FTS5 na consulta.
 */
export function toFtsQuery(query: string): string | null {
  const tokens = [...new Set(searchTokens(query))];
  if (tokens.length === 0) return null;
  return tokens.map((token) => `"${token.replace(/"/g, '""')}"`).join(' AND ');
}

export function searchQuestions(
  db: Database.Database,
  query: string,
  filters: QuestionFilters,
  limit: number,
  offset: number,
): Paged<Question> {
  const ftsQuery = toFtsQuery(query);
  if (ftsQuery === null) return paged([], 0, limit, offset);

  const { clauses, params } = filterClauses(filters);
  const where = ['questions_fts match ?', ...clauses].join(' and ');
  const total = (
    db
      .prepare(
        `select count(*) as n from questions_fts join questions q on q.id = questions_fts.rowid ` +
          `${questionJoins()} where ${where}`,
      )
      .get(ftsQuery, ...params) as { n: number }
  ).n;
  const rows = db
    .prepare(
      `select ${QUESTION_COLUMNS} from questions_fts join questions q on q.id = questions_fts.rowid ` +
        `${questionJoins()} where ${where} order by q.id limit ? offset ?`,
    )
    .all(ftsQuery, ...params, limit, offset) as QuestionRow[];
  return paged(rows.map((row) => mapQuestion(db, row)), total, limit, offset);
}

export function healthCounts(db: Database.Database): { exams: number; questions: number } {
  return {
    exams: (
      db
        .prepare(
          `select count(*) as n from exams e left join institutions i on i.id = e.institution_id where ${PUBLIC_ONLY}`,
        )
        .get() as { n: number }
    ).n,
    questions: (
      db
        .prepare(
          `select count(*) as n from questions q ${questionJoins()} where ${PUBLIC_ONLY}`,
        )
        .get() as { n: number }
    ).n,
  };
}
