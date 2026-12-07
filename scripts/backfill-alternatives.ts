import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import Database from 'better-sqlite3';
import { findQuestionId, storeAlternatives } from '../src/ingest/store.js';
import type { Letter, SourceQuestion } from '../src/ingest/types.js';

interface ExamBundle {
  questions: SourceQuestion[];
}

interface ExtractedQuestion {
  number: number;
  language: string | null;
  alternatives: Array<{ letter: string; text: string; isCorrect: boolean }>;
}

interface ExtractedExam {
  year: number;
  day: number;
  questions: ExtractedQuestion[];
}

const db = new Database(resolve(process.cwd(), 'data', 'enem.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 30000');

const seen = new Set<number>();
let enemQuestions = 0;
let inepQuestions = 0;
let missing = 0;

function record(questionId: number, source: 'enem' | 'inep'): void {
  if (seen.has(questionId)) return;
  seen.add(questionId);
  if (source === 'enem') enemQuestions += 1;
  else inepQuestions += 1;
}

const backfill = db.transaction(() => {
  // ENEM 2009-2023: cache oficial por ano, sem novas requisicoes.
  for (let year = 2009; year <= 2023; year += 1) {
    const path = resolve(process.cwd(), 'data', 'cache', `${year}.json.gz`);
    if (!existsSync(path)) continue;
    const bundle = JSON.parse(gunzipSync(readFileSync(path)).toString('utf8')) as ExamBundle;
    const exam = db
      .prepare("select id from exams where source = 'enem.dev' and year = ? and day is null")
      .get(year) as { id: number } | undefined;
    if (!exam) continue;
    for (const question of bundle.questions) {
      const questionId = findQuestionId(db, exam.id, question.index, question.language ?? '');
      if (questionId === undefined) {
        missing += 1;
        continue;
      }
      storeAlternatives(db, questionId, question.alternatives);
      record(questionId, 'enem');
    }
  }

  // INEP 2024-2026: JSON extraido dos PDFs oficiais e mantido em data/tmp.
  for (const year of [2024, 2025, 2026]) {
    const exam = db
      .prepare("select id from exams where source = 'inep' and year = ?")
      .get(year) as { id: number } | undefined;
    if (!exam) continue;
    for (const day of [1, 2]) {
      const path = resolve(process.cwd(), 'data', 'tmp', `${year}_d${day}.json`);
      if (!existsSync(path)) continue;
      const extracted = JSON.parse(readFileSync(path, 'utf8')) as ExtractedExam;
      for (const item of extracted.questions) {
        const language =
          item.language === 'ingles' || item.language === 'espanhol' ? item.language : '';
        const questionId = findQuestionId(db, exam.id, item.number, language);
        if (questionId === undefined) {
          missing += 1;
          continue;
        }
        storeAlternatives(
          db,
          questionId,
          item.alternatives.map((alternative) => ({
            letter: alternative.letter as Letter,
            text: alternative.text,
            file: null,
            isCorrect: alternative.isCorrect,
          })),
        );
        record(questionId, 'inep');
      }
    }
  }
});

backfill();
db.close();

console.log(
  `ENEM: ${enemQuestions} questoes | INEP: ${inepQuestions} questoes | sem correspondencia: ${missing}`,
);
