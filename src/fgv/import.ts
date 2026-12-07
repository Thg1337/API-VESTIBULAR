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
  language: string | null;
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

const year = Number(process.env.FGV_YEAR ?? '2027');
const day = Number(process.env.FGV_DAY ?? '1');
const path = resolve(process.cwd(), process.env.FGV_JSON ?? `data/tmp/fgv_${year}_${day}.json`);
if (!existsSync(path)) throw new Error(`Arquivo extraido nao encontrado: ${path}`);
const payload = JSON.parse(readFileSync(path, 'utf8')) as Payload;
const examDay = payload.day ?? day;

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
  values (?, ?, 'fgv', ?, ?)
`);
addExam.run(payload.year, examDay, payload.sourceDocument.url, institution.id);
const exam = db
  .prepare("select id from exams where year = ? and day = ? and source = 'fgv'")
  .get(payload.year, examDay) as { id: number };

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
  values (?, 'fgv', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'revisar')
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
  const externalId = `fgv:${payload.year}:${examDay}:${question.number}`;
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
  const language = question.language ?? null;
  const languageKey = language ?? '';
  const result = addQuestion.run(
    externalId,
    exam.id,
    question.number,
    question.area,
    language,
    languageKey,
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
  db.prepare("select count(*) as n from questions where source = 'fgv'").get() as { n: number }
).n;
const examTotals = db
  .prepare(
    `select count(*) as total,
            sum(case when answer is not null then 1 else 0 end) as answers,
            sum(case when status = 'anulada' then 1 else 0 end) as annulled,
            sum(has_image) as images
     from questions where exam_id = ?`,
  )
  .get(exam.id) as {
  total: number;
  answers: number | null;
  annulled: number | null;
  images: number | null;
};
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
  `# FGV ${year}.${examDay} — prova objetiva (importação local)`,
  '',
  `Arquivo: ${payload.sourceDocument.url}`,
  `SHA-256 do arquivo fonte: ${payload.sourceDocument.sha256}`,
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
  `| total FGV no banco | ${totalNoBanco} |`,
  `| total no exame | ${examTotals.total} |`,
  `| com gabarito oficial | ${examTotals.answers ?? 0} |`,
  `| anuladas | ${examTotals.annulled ?? 0} |`,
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
  '- Layout em duas colunas: o extrator associa textos de apoio por coluna e seção.',
  '- Questões com figura/foto/tirinha recebem a imagem completa da questão como asset.',
  '- Textos de apoio são repetidos no enunciado de cada questão do bloco para manter a questão autossuficiente.',
  '- A prova não tem questão de língua espanhola; inglês e português usam o mesmo caderno.',
  '',
].join('\n');

const reportName = `fgv_${year}_${examDay}.md`;
writeFileSync(resolve(process.cwd(), 'reports', reportName), report, 'utf8');
console.log(
  `FGV: ${inserted} inseridas, ${skipped} já existiam, ${payload.questions.length} extraídas`,
);
