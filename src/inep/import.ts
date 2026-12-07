import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import {
  ensureExam,
  findQuestionId,
  hasCheckpoint,
  storeAlternatives,
  storeQuestion,
} from '../ingest/store.js';
import { validateQuestion } from '../ingest/validate.js';
import type { Letter, SourceQuestion } from '../ingest/types.js';

interface ExtractedQuestion {
  number: number;
  language: string | null;
  area: string;
  statementMarkdown: string;
  alternatives: Array<{ letter: string; text: string; isCorrect: boolean }>;
  answer: string | null;
  valid: boolean;
  extractionConfidence: number;
  annulled?: boolean;
}

interface ExtractedExam {
  year: number;
  day: number;
  questions: ExtractedQuestion[];
}

const DISCIPLINE_BY_AREA: Record<string, string> = {
  linguagens: 'linguagens',
  humanas: 'ciencias-humanas',
  natureza: 'ciencias-natureza',
  matematica: 'matematica',
};

const PAGE_URL = 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos';
const YEARS = [2024, 2025, 2026];
const DAYS = [1, 2];

function toSourceQuestion(question: ExtractedQuestion, year: number): SourceQuestion {
  return {
    title: `Questão ${question.number} - ENEM ${year}`,
    index: question.number,
    discipline: DISCIPLINE_BY_AREA[question.area] ?? null,
    language: question.language === 'ingles' || question.language === 'espanhol' ? question.language : null,
    year,
    context: question.statementMarkdown,
    files: [],
    correctAlternative: (question.answer as Letter | null) ?? null,
    alternativesIntroduction: null,
    alternatives: question.alternatives.map((alternative) => ({
      letter: alternative.letter as Letter,
      text: alternative.text,
      file: null,
      isCorrect: alternative.isCorrect,
    })),
  };
}

const db = new Database(resolve(process.cwd(), 'data', 'enem.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 30000');

const lines: string[] = [];
const details: string[] = [];
let totalInserted = 0;
let totalSkipped = 0;
let totalInvalid = 0;
let totalReview = 0;
let totalAnnulled = 0;

for (const year of YEARS) {
  for (const day of DAYS) {
    const path = resolve(process.cwd(), 'data', 'tmp', `${year}_d${day}.json`);
    if (!existsSync(path)) {
      lines.push(`| ${year} | ${day} | 0 | 0 | 0 | arquivo ausente |`);
      continue;
    }
    const exam = JSON.parse(readFileSync(path, 'utf8')) as ExtractedExam;
    const examId = ensureExam(db, year, 'inep', `${PAGE_URL}/${year}`);
    let inserted = 0;
    let skipped = 0;
    let invalid = 0;
    let review = 0;

    for (const item of exam.questions) {
      const question = toSourceQuestion(item, year);
      const annulled = item.annulled === true;
      const validation = validateQuestion(question, { annulled });
      if (!item.valid || !validation.ok) {
        invalid += 1;
        details.push(`| ${year} | ${day} | ${item.number} | ${item.language ?? '—'} | ${item.extractionConfidence} | inválida: ${validation.reasons.join('; ')} |`);
        continue;
      }
      if (annulled) totalAnnulled += 1;
      if (!item.answer && !annulled) {
        review += 1;
        details.push(`| ${year} | ${day} | ${item.number} | ${item.language ?? '—'} | ${item.extractionConfidence} | sem gabarito oficial |`);
      }
      if (hasCheckpoint(db, `question:inep:${year}:${item.number}:${question.language ?? ''}`)) {
        // Reexecuções completam alternativas e corrigem gabarito/status de importações antigas.
        const questionId = findQuestionId(db, examId, item.number, question.language ?? '');
        if (questionId !== undefined) {
          storeAlternatives(db, questionId, question.alternatives);
          db.prepare(
            'update questions set answer = ?, answer_verified = ?, status = ? where id = ?',
          ).run(
            question.correctAlternative,
            annulled || Boolean(item.answer) ? 1 : 0,
            annulled ? 'anulada' : 'ok',
            questionId,
          );
        }
        skipped += 1;
        continue;
      }
      storeQuestion(
        db,
        examId,
        question,
        annulled || Boolean(item.answer),
        annulled ? 'anulada' : 'ok',
        'inep',
      );
      inserted += 1;
    }
    totalInserted += inserted;
    totalSkipped += skipped;
    totalInvalid += invalid;
    totalReview += review;
    lines.push(`| ${year} | ${day} | ${exam.questions.length} | ${inserted} | ${skipped} | ${invalid} | ${review} |`);
  }
}

db.close();

const report = [
  '# Importação ENEM 2024–2026 (gabaritos oficiais do INEP)',
  '',
  `Fonte: ${PAGE_URL}. PDFs processados um por vez em \`data/tmp\` e apagados após a extração.`,
  '',
  '| ano | dia | extraídas | inseridas | já existiam | inválidas | sem gabarito |',
  '|---|---|---|---|---|---|---|',
  ...lines,
  '',
  `Total: ${totalInserted} inseridas, ${totalSkipped} já existiam, ${totalInvalid} inválidas, ${totalReview} sem gabarito oficial, ${totalAnnulled} anuladas oficiais.`,
  '',
  '## Questões para revisão',
  '',
  '| ano | dia | número | idioma | confiança | motivo |',
  '|---|---|---|---|---|---|',
  ...details,
  '',
  '',
].join('\n');
writeFileSync(resolve(process.cwd(), 'reports', 'inep_2024_2026.md'), report, 'utf8');
console.log(`INEP: ${totalInserted} inseridas, ${totalSkipped} já existiam, ${totalInvalid} inválidas`);
