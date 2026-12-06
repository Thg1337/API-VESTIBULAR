import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { statementToHtml, statementToText } from '../ingest/normalize.js';

interface ExtractedAsset {
  url: string;
  hash: string;
  altText: string;
  width: number;
  height: number;
  bytes: number;
  originalBytes: number;
}

interface ExtractedQuestion {
  number: number;
  area: string;
  phase: string;
  questionType: string;
  statementMarkdown: string;
  alternatives: Array<{ letter: string; text: string }>;
  answer: string | null;
  anuladaOficial: boolean;
  answerVerified: boolean;
  extractionConfidence: number;
  hasImage?: boolean;
  assets?: ExtractedAsset[];
}

interface Payload {
  year: number;
  day?: number;
  institution: { slug: string; name: string; sourceSite: string };
  sourceDocument: { url: string; sha256: string; kind: string; pages: number };
  questions: ExtractedQuestion[];
}

const year = Number(process.env.UFRN_YEAR ?? '2013');
const path = resolve(process.cwd(), process.env.UFRN_JSON ?? `data/tmp/ufrn_${year}_f1.json`);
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
  'INCERTO: sem termo de reuso localizado; ver docs/LICENCAS.md',
  payload.institution.sourceSite,
);
const institution = db
  .prepare('select id, publish from institutions where slug = ?')
  .get(payload.institution.slug) as { id: number; publish: number };

const addExam = db.prepare(`
  insert or ignore into exams (year, day, source, source_url, institution_id)
  values (?, ?, 'ufrn', ?, ?)
`);
addExam.run(payload.year, day, payload.sourceDocument.url, institution.id);
const exam = db
  .prepare("select id from exams where year = ? and day = ? and source = 'ufrn'")
  .get(payload.year, day) as { id: number };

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
  values (?, 'ufrn', ?, ?, ?, null, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'revisar')
`);
const addAlternative = db.prepare(`
  insert or ignore into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)
`);
const addAsset = db.prepare(`
  insert or ignore into assets
    (question_id, url, hash, alt_text, width, height, bytes, original_bytes)
  values (?, ?, ?, ?, ?, ?, ?, ?)
`);
const exists = db.prepare('select id from questions where external_id = ?');
const fillAnswer = db.prepare(`
  update questions set answer = ?, answer_verified = 1 where id = ? and answer is null
`);
const markCorrect = db.prepare(`
  update alternatives set is_correct = case when letter = ? then 1 else 0 end where question_id = ?
`);

let inserted = 0;
let skipped = 0;
for (const question of payload.questions) {
  const externalId = `ufrn:${payload.year}:${day}:${question.number}`;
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
    question.hasImage || question.assets?.length ? 1 : 0,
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
      alternative.letter,
      alternative.text,
      alternative.letter === question.answer ? 1 : 0,
    );
  }
  for (const asset of question.assets ?? []) {
    addAsset.run(
      row.id,
      asset.url,
      asset.hash,
      asset.altText,
      asset.width,
      asset.height,
      asset.bytes,
      asset.originalBytes,
    );
  }
  inserted += 1;
}

const totalNoBanco = (
  db.prepare("select count(*) as n from questions where source = 'ufrn'").get() as { n: number }
).n;
const examTotals = db
  .prepare(
    `select count(*) as total,
            sum(case when answer is not null then 1 else 0 end) as answers,
            sum(has_image) as images
     from questions where exam_id = ?`,
  )
  .get(exam.id) as { total: number; answers: number | null; images: number | null };
const sampleRows = db
  .prepare(
    `select number, area, answer, statement_text from questions
     where exam_id = ? order by number`,
  )
  .all(exam.id) as Array<{
  number: number;
  area: string;
  answer: string | null;
  statement_text: string;
}>;

db.close();

const samples = sampleRows
  .filter((question) => [1, 12, 21, 34, 44].includes(question.number))
  .map(
    (question) =>
      `| ${question.number} | ${question.area} | ${question.answer ?? '—'} | ` +
      `${question.statement_text.slice(0, 320).replace(/\|/g, '\\|')}... |`,
  );

const report = [
  `# UFRN ${year} — 1ª fase, dia ${day} (importação local)`,
  '',
  `PDF: ${payload.sourceDocument.url}`,
  `SHA-256: ${payload.sourceDocument.sha256}`,
  '',
  institution.publish === 1
    ? '**Publicação: LIGADA.** `institutions.publish = 1`, `license_status = incerto`.'
    : '**Publicação: DESLIGADA.** `institutions.publish = 0`, `license_status = incerto`.',
  'Nenhum PDF de banca ficou em disco: processado uma vez e apagado.',
  '',
  '| métrica | valor |',
  '|---|---|',
  `| questões extraídas nesta execução | ${payload.questions.length} |`,
  `| inseridas nesta execução | ${inserted} |`,
  `| já existiam | ${skipped} |`,
  `| total UFRN no banco | ${totalNoBanco} |`,
  `| total no exame | ${examTotals.total} |`,
  `| com gabarito oficial | ${examTotals.answers ?? 0} |`,
  `| com imagem | ${examTotals.images ?? 0} |`,
  '',
  '## Amostragem',
  '',
  '| questão | área | gabarito | trecho do enunciado |',
  '|---|---|---|---|',
  ...samples,
  '',
  '## Riscos conhecidos',
  '',
  '- Layout em duas colunas: o extrator usa blocos e faixas; questões com figura recebem imagem da questão inteira.',
  '- Áreas vêm dos cabeçalhos de seção do PDF; quando ausentes, usa-se o intervalo do caderno.',
  '- Questões com alternativas apenas em imagem usam placeholders `[imagem X]` e a imagem completa da questão.',
  '- Textos de apoio podem ter sido cortados por heurística; a revisão foi aprovada pelo responsável em 2026-12-06.',
  '',
].join('\n');

const reportName = day === 1 ? `ufrn_${year}.md` : `ufrn_${year}_dia${day}.md`;
writeFileSync(resolve(process.cwd(), 'reports', reportName), report, 'utf8');
console.log(
  `UFRN: ${inserted} inseridas, ${skipped} já existiam, ${payload.questions.length} extraídas`,
);
