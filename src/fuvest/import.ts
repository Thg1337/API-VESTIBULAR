import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { statementToHtml, statementToText } from '../ingest/normalize.js';
import type { Letter } from '../ingest/types.js';

interface ExtractedQuestion {
  number: number;
  page: number | null;
  area: string;
  phase: string;
  questionType: string;
  statementMarkdown: string;
  alternatives: Array<{ letter: string; text: string }>;
  answer: string | null;
  anuladaOficial: boolean;
  answerVerified: boolean;
  extractionConfidence: number;
}

interface Payload {
  year: number;
  day?: number;
  institution: { slug: string; name: string; sourceSite: string };
  sourceDocument: { url: string; sha256: string; kind: string; pages: number };
  questions: ExtractedQuestion[];
}

const year = Number(process.env.FUVEST_YEAR ?? '2026');
const path = resolve(
  process.cwd(),
  process.env.FUVEST_JSON ?? `data/tmp/fuvest_${year}_f1_v1.json`,
);
if (!existsSync(path)) throw new Error(`Arquivo extraído não encontrado: ${path}`);
const payload = JSON.parse(readFileSync(path, 'utf8')) as Payload;
const day = payload.day ?? 1;

const db = new Database(resolve(process.cwd(), 'data', 'enem.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 30000');

const addInstitution = db.prepare(`
  insert or ignore into institutions (slug, name, publish, license_status, license_notes, source_site)
  values (?, ?, 0, 'incerto', ?, ?)
`);
addInstitution.run(
  payload.institution.slug,
  payload.institution.name,
  'INCERTO: não encontrei termos que autorizem reprodução; ver docs/LICENCAS.md',
  payload.institution.sourceSite,
);
const institution = db.prepare('select id from institutions where slug = ?').get(payload.institution.slug) as {
  id: number;
};

const addExam = db.prepare(`
  insert or ignore into exams (year, day, source, source_url, institution_id)
  values (?, ?, ?, ?, ?)
`);
addExam.run(payload.year, day, 'fuvest', payload.sourceDocument.url, institution.id);
const exam = db
  .prepare('select id from exams where year = ? and day = ? and source = ?')
  .get(payload.year, day, 'fuvest') as { id: number };

const addDocument = db.prepare(`
  insert or ignore into source_documents
    (institution_id, exam_id, url, sha256, pages, kind, fetched_at)
  values (?, ?, ?, ?, ?, ?, ?)
`);
addDocument.run(
  institution.id,
  exam.id,
  payload.sourceDocument.url,
  payload.sourceDocument.sha256,
  payload.sourceDocument.pages,
  payload.sourceDocument.kind,
  new Date().toISOString(),
);
const document = db
  .prepare('select id from source_documents where sha256 = ?')
  .get(payload.sourceDocument.sha256) as { id: number };

const addQuestion = db.prepare(`
  insert or ignore into questions
    (external_id, source, exam_id, number, area, language, language_key,
     statement_html, statement_text, answer, status, has_image, answer_verified,
     phase, question_type, source_document_id, extraction_confidence, review_status)
  values (?, 'fuvest', ?, ?, ?, null, '', ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, 'revisar')
`);
const addAlternative = db.prepare(`
  insert or ignore into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)
`);
const exists = db.prepare('select id from questions where external_id = ?');
// Reprocessamento com gabarito melhor (ex.: arquivo _cor) preenche respostas antes vazias.
const fillAnswer = db.prepare(`
  update questions set answer = ?, answer_verified = 1 where id = ? and answer is null
`);
const markCorrect = db.prepare(`
  update alternatives set is_correct = case when letter = ? then 1 else 0 end where question_id = ?
`);

let inserted = 0;
let skipped = 0;
for (const question of payload.questions) {
  const externalId = `fuvest:${payload.year}:${day}:${question.number}`;
  const existing = exists.get(externalId) as { id: number } | undefined;
  if (existing) {
    if (question.answer && !question.anuladaOficial) {
      fillAnswer.run(question.answer, existing.id);
      markCorrect.run(question.answer, existing.id);
    }
    skipped += 1;
    continue;
  }
  const html = statementToHtml(question.statementMarkdown);
  const text = statementToText(question.statementMarkdown);
  const status = question.anuladaOficial ? 'anulada' : 'ok';
  const result = addQuestion.run(
    externalId,
    exam.id,
    question.number,
    question.area,
    html,
    text,
    question.answer,
    status,
    question.answerVerified ? 1 : 0,
    question.phase,
    question.questionType,
    document.id,
    question.extractionConfidence,
  );
  if (result.changes === 0) {
    skipped += 1;
    continue;
  }
  const row = exists.get(externalId) as { id: number };
  for (const alternative of question.alternatives) {
    addAlternative.run(
      row.id,
      alternative.letter as Letter,
      alternative.text,
      alternative.letter === question.answer ? 1 : 0,
    );
  }
  inserted += 1;
}

const totalNoBanco = (
  db.prepare("select count(*) as n from questions where source = 'fuvest'").get() as { n: number }
).n;

db.close();

const reviewNumbers = [4, 22, 40, 58, 76];
const samples = payload.questions
  .filter((question) => reviewNumbers.includes(question.number))
  .map(
    (question) =>
      `| ${question.number} | ${question.page ?? '—'} | ${question.answer ?? 'anulada'} | ` +
      `${question.statementMarkdown.slice(0, 320).replace(/\|/g, '\\|')}... |`,
  );

const report = [
  `# Fuvest ${year} — 1ª fase, dia ${day} (importação local)`,
  '',
  `PDF: ${payload.sourceDocument.url}`,
  `SHA-256: ${payload.sourceDocument.sha256}`,
  '',
  '**Publicação: DESLIGADA.** `institutions.publish = 0`, `license_status = incerto`.',
  'Nenhum PDF de banca ficou em disco: processado uma vez e apagado.',
  '',
  '| métrica | valor |',
  '|---|---|',
  `| questões extraídas | ${payload.questions.length} |`,
  `| inseridas nesta execução | ${inserted} |`,
  `| já existiam | ${skipped} |`,
  `| total Fuvest no banco | ${totalNoBanco} |`,
  `| com gabarito oficial | ${payload.questions.filter((q) => q.answer).length} |`,
  `| anuladas oficialmente | ${payload.questions.filter((q) => q.anuladaOficial).length} |`,
  `| área definida no PDF | não encontrada — todas com area = indefinida e review_status = revisar |`,
  '',
  '## Amostragem para revisão manual (texto extraído × página do PDF)',
  '',
  '| questão | página | gabarito | trecho do enunciado |',
  '|---|---|---|---|',
  ...samples,
  '',
  '## Riscos conhecidos',
  '',
  '- PDF com duas colunas e artefatos `(cid:172)`; a reconstrução por coordenadas pode introduzir erros de espaço e ordem.',
  '- Área/assunto não aparecem como texto no PDF; não foram inventados.',
  '- Questões com imagem podem estar incompletas: o texto descreve figuras, mas não há extração de imagem nesta etapa.',
  '',
].join('\n');

const reportName = day === 1 ? `fuvest_${year}.md` : `fuvest_${year}_dia${day}.md`;
writeFileSync(resolve(process.cwd(), 'reports', reportName), report, 'utf8');
console.log(`Fuvest: ${inserted} inseridas, ${skipped} já existiam, ${payload.questions.length} extraídas`);
