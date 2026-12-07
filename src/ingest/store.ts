import type Database from 'better-sqlite3';
import {
  extractImageUrls,
  statementMarkdown,
  statementToHtml,
  statementToText,
} from './normalize.js';
import type { SourceQuestion } from './types.js';

export function ensureExam(
  db: Database.Database,
  year: number,
  source = 'enem.dev',
  sourceUrl = `https://api.enem.dev/v1/exams/${year}`,
): number {
  // UNIQUE(year, day) não impede duplicatas quando day é NULL: verificar antes de inserir.
  const existing = db.prepare('select id from exams where year = ? and day is null').get(year) as
    | { id: number }
    | undefined;
  if (existing) return existing.id;

  db.prepare('insert into exams (year, day, source, source_url) values (?, null, ?, ?)').run(
    year,
    source,
    sourceUrl,
  );
  const row = db.prepare('select id from exams where year = ? and day is null').get(year) as
    | { id: number }
    | undefined;
  if (!row) throw new Error(`Não foi possível obter exam_id de ${year}`);
  return row.id;
}

export function hasCheckpoint(db: Database.Database, key: string): boolean {
  return Boolean(db.prepare('select value from ingest_state where key = ?').get(key));
}

export function markCheckpoint(db: Database.Database, key: string): void {
  db.prepare(
    'insert into ingest_state (key, value, updated_at) values (?, ?, ?) ' +
      'on conflict(key) do update set value = excluded.value, updated_at = excluded.updated_at',
  ).run(key, 'ok', new Date().toISOString());
}

export function mapDiscipline(discipline: string | null): string {
  const mapping: Record<string, string> = {
    linguagens: 'linguagens',
    'ciencias-humanas': 'humanas',
    'ciencias-natureza': 'natureza',
    matematica: 'matematica',
  };
  const area = discipline ? mapping[discipline] : undefined;
  if (!area) throw new Error(`Área da fonte não mapeada: ${String(discipline)}`);
  return area;
}

export function questionKey(question: SourceQuestion): string {
  return `${question.year}:${question.index}:${question.language ?? ''}`;
}

export function findQuestionId(
  db: Database.Database,
  examId: number,
  number: number,
  languageKey: string,
): number | undefined {
  const row = db
    .prepare('select id from questions where exam_id = ? and number = ? and language_key = ?')
    .get(examId, number, languageKey) as { id: number } | undefined;
  return row?.id;
}

export function storeAlternatives(
  db: Database.Database,
  questionId: number,
  alternatives: SourceQuestion['alternatives'],
): void {
  const upsert = db.prepare(`
    insert into alternatives (question_id, letter, text, is_correct)
    values (?, ?, ?, ?)
    on conflict(question_id, letter) do update set
      text = excluded.text,
      is_correct = excluded.is_correct
  `);
  for (const alternative of alternatives) {
    // Preserva a URL real do arquivo como texto simples quando a alternativa é uma imagem.
    upsert.run(
      questionId,
      alternative.letter,
      alternative.text ?? alternative.file ?? '',
      alternative.isCorrect ? 1 : 0,
    );
  }
}

export function storeQuestion(
  db: Database.Database,
  examId: number,
  question: SourceQuestion,
  verified: boolean,
  status: 'ok' | 'anulada' = 'ok',
  source = 'enem.dev',
): void {
  const languageKey = question.language ?? '';
  const externalId = source === 'inep' ? `inep:${questionKey(question)}` : questionKey(question);
  const markdown = statementMarkdown(question);
  const html = statementToHtml(markdown);
  const text = statementToText(markdown);
  const hasImage = extractImageUrls(html).length > 0 || question.files.length > 0 ? 1 : 0;

  const insertQuestion = db.prepare(`
    insert or ignore into questions
      (external_id, source, exam_id, number, area, subject, topic, language, language_key,
       statement_html, statement_text, answer, status, has_image, answer_verified)
    values (?, ?, ?, ?, ?, null, null, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.transaction(() => {
    insertQuestion.run(
      externalId,
      source,
      examId,
      question.index,
      mapDiscipline(question.discipline),
      languageKey,
      languageKey,
      html,
      text,
      question.correctAlternative,
      status,
      hasImage,
      verified ? 1 : 0,
    );
    const questionId = findQuestionId(db, examId, question.index, languageKey);
    if (questionId === undefined) throw new Error(`Questão não inserida: ${externalId}`);
    storeAlternatives(db, questionId, question.alternatives);
    markCheckpoint(db, `question:${externalId}`);
  })();
}
