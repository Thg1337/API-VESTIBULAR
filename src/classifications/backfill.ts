import type Database from 'better-sqlite3';

/**
 * Uma classificação só pode ser aplicada quando existe uma fonte oficial que
 * associe a disciplina/tópico a uma questão específica. A chave abaixo é a
 * mesma combinação que identifica uma questão no banco:
 *
 *   fonte + ano + dia + número + idioma
 *
 * `day = null` identifica o ENEM/INEP; `language = null` é normalizado para
 * `language_key = ''`, que é como o SQLite guarda a ausência de idioma.
 */
export interface ClassificationEntry {
  source: string;
  year: number;
  day: number | null;
  number: number;
  language?: string | null;
  subject?: string | null;
  topic?: string | null;
  evidence?: string | null;
}

export interface ClassificationMapping {
  version?: number;
  note?: string;
  entries: ClassificationEntry[];
}

export interface CoverageRow {
  source: string;
  questions: number;
  subject: number;
  topic: number;
}

export interface SourceBackfillRow extends CoverageRow {
  matched: number;
  subjectUpdates: number;
  topicUpdates: number;
  subjectPreserved: number;
  topicPreserved: number;
  missingExam: number;
  missingQuestion: number;
  ambiguous: number;
}

export interface BackfillResult {
  mappingEntries: number;
  validEntries: number;
  uniqueKeys: number;
  duplicateEntries: number;
  ambiguousKeys: number;
  invalidEntries: number;
  matched: number;
  subjectUpdates: number;
  topicUpdates: number;
  subjectPreserved: number;
  topicPreserved: number;
  missingExam: number;
  missingQuestion: number;
  dryRun: boolean;
  before: CoverageRow[];
  after: CoverageRow[];
  sources: SourceBackfillRow[];
}

interface NormalizedEntry extends ClassificationEntry {
  subject: string | null;
  topic: string | null;
  languageKey: string;
}

interface QuestionRow {
  id: number;
  subject: string | null;
  topic: string | null;
}

function normalizeLabel(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

function normalizeLanguage(value: string | null | undefined): string {
  if (value === null || value === undefined) return '';
  return value.trim();
}

function entryKey(entry: NormalizedEntry): string {
  return [entry.source, entry.year, entry.day ?? 'null', entry.number, entry.languageKey].join(
    '\u0000',
  );
}

function normalizeEntry(entry: ClassificationEntry): NormalizedEntry | null {
  if (!entry || typeof entry !== 'object') return null;

  const source = typeof entry.source === 'string' ? entry.source.trim() : '';
  if (source === '') return null;
  if (!Number.isInteger(entry.year) || entry.year < 1900 || entry.year > 2100) return null;
  if (entry.day !== null && (!Number.isInteger(entry.day) || entry.day < 1)) return null;
  if (!Number.isInteger(entry.number) || entry.number < 1) return null;

  const language = normalizeLanguage(entry.language);
  const subject = normalizeLabel(entry.subject);
  const topic = normalizeLabel(entry.topic);
  if (subject === null && topic === null) return null;

  return {
    ...entry,
    source,
    subject,
    topic,
    languageKey: language,
  };
}

function coverage(db: Database.Database): CoverageRow[] {
  const rows = db
    .prepare(
      `select e.source as source, count(*) as questions,
              sum(case when q.subject is not null then 1 else 0 end) as subject,
              sum(case when q.topic is not null then 1 else 0 end) as topic
         from questions q
         join exams e on e.id = q.exam_id
        group by e.source
        order by e.source`,
    )
    .all() as Array<{ source: string; questions: number; subject: number; topic: number }>;

  return rows.map((row) => ({
    source: row.source,
    questions: row.questions,
    subject: row.subject ?? 0,
    topic: row.topic ?? 0,
  }));
}

function emptySourceRow(source: string): SourceBackfillRow {
  return {
    source,
    questions: 0,
    subject: 0,
    topic: 0,
    matched: 0,
    subjectUpdates: 0,
    topicUpdates: 0,
    subjectPreserved: 0,
    topicPreserved: 0,
    missingExam: 0,
    missingQuestion: 0,
    ambiguous: 0,
  };
}

function findExamId(
  db: Database.Database,
  entry: NormalizedEntry,
): { id: number } | { missing: true } | { ambiguous: true } {
  const rows =
    entry.day === null
      ? (db
          .prepare('select id from exams where source = ? and year = ? and day is null order by id')
          .all(entry.source, entry.year) as Array<{ id: number }>)
      : (db
          .prepare('select id from exams where source = ? and year = ? and day = ? order by id')
          .all(entry.source, entry.year, entry.day) as Array<{ id: number }>);

  if (rows.length === 0) return { missing: true };
  if (rows.length > 1) return { ambiguous: true };
  return { id: rows[0]!.id };
}

export function backfillClassifications(
  db: Database.Database,
  mapping: ClassificationMapping,
  options: { dryRun?: boolean } = {},
): BackfillResult {
  const dryRun = options.dryRun === true;
  const entries = Array.isArray(mapping.entries) ? mapping.entries : [];

  const groups = new Map<string, NormalizedEntry[]>();
  let invalidEntries = 0;
  for (const entry of entries) {
    const normalized = normalizeEntry(entry);
    if (!normalized) {
      invalidEntries += 1;
      continue;
    }
    const key = entryKey(normalized);
    const group = groups.get(key);
    if (group) group.push(normalized);
    else groups.set(key, [normalized]);
  }

  const unique: NormalizedEntry[] = [];
  let duplicateEntries = 0;
  let ambiguousKeys = 0;
  for (const group of groups.values()) {
    const first = group[0]!;
    const conflict = group.some(
      (entry) => entry.subject !== first.subject || entry.topic !== first.topic,
    );
    if (conflict) {
      ambiguousKeys += 1;
      continue;
    }
    unique.push(first);
    duplicateEntries += group.length - 1;
  }

  const before = coverage(db);
  const sourceRows = new Map<string, SourceBackfillRow>();
  for (const row of before) sourceRows.set(row.source, { ...emptySourceRow(row.source), ...row });

  const result = {
    mappingEntries: entries.length,
    validEntries: entries.length - invalidEntries,
    uniqueKeys: unique.length,
    duplicateEntries,
    ambiguousKeys,
    invalidEntries,
    matched: 0,
    subjectUpdates: 0,
    topicUpdates: 0,
    subjectPreserved: 0,
    topicPreserved: 0,
    missingExam: 0,
    missingQuestion: 0,
    dryRun,
    before,
    after: before,
    sources: [] as SourceBackfillRow[],
  };

  const updateSubject = db.prepare(
    'update questions set subject = ? where id = ? and subject is null',
  );
  const updateTopic = db.prepare('update questions set topic = ? where id = ? and topic is null');
  const findQuestion = db.prepare(
    'select id, subject, topic from questions where exam_id = ? and number = ? and language_key = ? order by id',
  );

  const apply = db.transaction(() => {
    for (const entry of unique) {
      const row = sourceRows.get(entry.source) ?? emptySourceRow(entry.source);
      sourceRows.set(entry.source, row);

      const exam = findExamId(db, entry);
      if ('missing' in exam) {
        row.missingExam += 1;
        result.missingExam += 1;
        continue;
      }
      if ('ambiguous' in exam) {
        row.ambiguous += 1;
        continue;
      }

      const questions = findQuestion.all(
        exam.id,
        entry.number,
        entry.languageKey,
      ) as QuestionRow[];
      if (questions.length === 0) {
        row.missingQuestion += 1;
        result.missingQuestion += 1;
        continue;
      }
      if (questions.length > 1) {
        row.ambiguous += 1;
        continue;
      }

      const question = questions[0]!;
      result.matched += 1;
      row.matched += 1;

      if (entry.subject !== null) {
        if (question.subject === null) {
          row.subjectUpdates += 1;
          result.subjectUpdates += 1;
          if (!dryRun) updateSubject.run(entry.subject, question.id);
        } else {
          row.subjectPreserved += 1;
          result.subjectPreserved += 1;
        }
      }

      if (entry.topic !== null) {
        if (question.topic === null) {
          row.topicUpdates += 1;
          result.topicUpdates += 1;
          if (!dryRun) updateTopic.run(entry.topic, question.id);
        } else {
          row.topicPreserved += 1;
          result.topicPreserved += 1;
        }
      }
    }
  });

  apply();

  const after = dryRun ? before : coverage(db);
  for (const row of sourceRows.values()) {
    const current = after.find((item) => item.source === row.source);
    if (current) {
      row.questions = current.questions;
      row.subject = current.subject;
      row.topic = current.topic;
    }
  }
  for (const row of after) {
    if (!sourceRows.has(row.source)) {
      sourceRows.set(row.source, { ...emptySourceRow(row.source), ...row });
    }
  }

  result.after = after;
  result.sources = [...sourceRows.values()].sort((a, b) => a.source.localeCompare(b.source));
  return result;
}
