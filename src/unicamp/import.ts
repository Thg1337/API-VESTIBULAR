import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { statementToHtml, statementToText } from '../ingest/normalize.js';

interface ExtractedAsset {
  url: string;
  hash: string;
  width: number;
  height: number;
  bytes: number;
  altText: string;
  alternativeLetter: 'A' | 'B' | 'C' | 'D' | null;
}

interface ExtractedQuestion {
  number: number;
  statement: string;
  alternatives: Record<string, string>;
  answer: string | null;
  status: 'ok' | 'anulada';
  assets: ExtractedAsset[];
  hasImage: boolean;
}

interface SharedContext {
  title: string;
  text: string;
  numberStart: number;
  numberEnd: number;
}

interface Payload {
  year: number;
  phase: string;
  caderno: string;
  provaFile: string;
  gabaritoFile: string;
  contexts: SharedContext[];
  questions: ExtractedQuestion[];
}

interface InventoryEntry {
  path: string;
  sha256: string;
  pages: number;
}

interface ManifestItem {
  title: string;
  finalUrl?: string;
  status?: number;
}

const ROOT = resolve(process.cwd(), 'data', 'tmp', 'unicamp');
const jsonDir = resolve(ROOT, 'json_v3');
const inventoryPath = resolve(ROOT, 'inventory.json');
const manifestPath = resolve(ROOT, 'manifest.json');

for (const required of [jsonDir, inventoryPath, manifestPath]) {
  if (!existsSync(required)) {
    throw new Error(`Arquivo ausente: ${required}. Rode unicamp:extract e unicamp:build antes.`);
  }
}

const inventory = JSON.parse(readFileSync(inventoryPath, 'utf8')) as {
  pdfs: InventoryEntry[];
};
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
  items: ManifestItem[];
};
const payloads = readdirSync(jsonDir)
  .filter((name) => /^\d{4}\.json$/.test(name))
  .map((name) => JSON.parse(readFileSync(resolve(jsonDir, name), 'utf8')) as Payload)
  .sort((a, b) => a.year - b.year);

if (payloads.length === 0) {
  throw new Error('Nenhum JSON de ano encontrado em data/tmp/unicamp/json_v3.');
}

const pdfByPath = new Map(inventory.pdfs.map((pdf) => [pdf.path, pdf]));

function archiveUrl(year: number): string {
  const item = manifest.items.find(
    (candidate) =>
      (candidate.status === 200 || candidate.status === 206) &&
      candidate.title.includes(String(year)),
  );
  return (
    item?.finalUrl ??
    'https://vestibular.brasilescola.uol.com.br/downloads/universidade-estadual-campinas.htm'
  );
}

const dbPath = process.env.DB_PATH
  ? resolve(process.cwd(), process.env.DB_PATH)
  : resolve(process.cwd(), 'data', 'enem.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 30000');

const addInstitution = db.prepare(`
  insert or ignore into institutions (slug, name, publish, license_status, license_notes, source_site)
  values (?, ?, 0, 'incerto', ?, ?)
`);
addInstitution.run(
  'unicamp',
  'UNICAMP',
  'INCERTO: provas da Comvest obtidas de espelho (Brasil Escola); sem termo de reuso; ver docs/LICENCAS.md',
  'https://www.comvest.unicamp.br/',
);
const institution = db
  .prepare('select id, publish from institutions where slug = ?')
  .get('unicamp') as { id: number; publish: number };

const addExam = db.prepare(`
  insert or ignore into exams (year, day, source, source_url, institution_id)
  values (?, 1, 'unicamp', ?, ?)
`);
const findExam = db.prepare(
  "select id from exams where year = ? and day = 1 and source = 'unicamp'",
);

const addDocument = db.prepare(`
  insert or ignore into source_documents
    (institution_id, exam_id, url, sha256, pages, kind, fetched_at)
  values (?, ?, ?, ?, ?, 'prova', ?)
`);
const findDocument = db.prepare('select id from source_documents where sha256 = ?');

const addQuestion = db.prepare(`
  insert or ignore into questions
    (external_id, source, exam_id, number, area, language, language_key,
     statement_html, statement_text, answer, status, has_image, answer_verified,
     phase, question_type, source_document_id, extraction_confidence, review_status)
  values (?, 'unicamp', ?, ?, 'indefinida', null, '', ?, ?, ?, ?, ?, 1, '1ª fase', 'multipla_escolha', ?, 0.9, 'revisar')
`);
const addAlternative = db.prepare(`
  insert or ignore into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)
`);
const addAsset = db.prepare(`
  insert or ignore into assets
    (question_id, url, hash, alt_text, width, height, bytes, original_bytes, alternative_letter)
  values (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const findQuestion = db.prepare('select id from questions where external_id = ?');

const addContext = db.prepare(`
  insert or ignore into shared_contexts
    (exam_id, slug, title, kind, number_start, number_end, statement_html, statement_text)
  values (?, ?, ?, 'texto', ?, ?, ?, ?)
`);
const findContext = db.prepare('select id from shared_contexts where exam_id = ? and slug = ?');
const linkContext = db.prepare(`
  insert or ignore into question_shared_contexts (question_id, context_id, role)
  values (?, ?, 'dependent')
`);

const LETTERS = ['A', 'B', 'C', 'D'] as const;

interface YearResult {
  year: number;
  inserted: number;
  existing: number;
  assets: number;
  contexts: number;
  anuladas: number[];
}

const results: YearResult[] = [];

for (const payload of payloads) {
  const pdf = pdfByPath.get(payload.provaFile);
  if (!pdf) throw new Error(`PDF não encontrado no inventário: ${payload.provaFile}`);
  const yearUrl = archiveUrl(payload.year);

  addExam.run(payload.year, yearUrl, institution.id);
  const exam = findExam.get(payload.year) as { id: number };

  addDocument.run(
    institution.id,
    exam.id,
    yearUrl,
    pdf.sha256,
    pdf.pages,
    new Date().toISOString(),
  );
  const document = findDocument.get(pdf.sha256) as { id: number };

  const result: YearResult = {
    year: payload.year,
    inserted: 0,
    existing: 0,
    assets: 0,
    contexts: 0,
    anuladas: [],
  };

  for (const question of payload.questions) {
    const externalId = `unicamp:${payload.year}:${question.number}`;
    const existing = findQuestion.get(externalId) as { id: number } | undefined;
    if (existing) {
      result.existing += 1;
      continue;
    }
    if (Object.keys(question.alternatives).length !== 4) {
      throw new Error(`${externalId}: alternativas incompletas`);
    }
    const isAnulada = question.status === 'anulada' || question.answer === null;
    const status = isAnulada ? 'anulada' : 'ok';
    const inserted = addQuestion.run(
      externalId,
      exam.id,
      question.number,
      statementToHtml(question.statement),
      statementToText(question.statement),
      isAnulada ? null : question.answer,
      status,
      question.hasImage || question.assets.length > 0 ? 1 : 0,
      document.id,
    );
    if (inserted.changes === 0) {
      result.existing += 1;
      continue;
    }
    const row = findQuestion.get(externalId) as { id: number };
    for (const letter of LETTERS) {
      addAlternative.run(
        row.id,
        letter,
        question.alternatives[letter]!,
        !isAnulada && question.answer === letter ? 1 : 0,
      );
    }
    for (const asset of question.assets) {
      addAsset.run(
        row.id,
        asset.url,
        asset.hash,
        asset.altText,
        asset.width,
        asset.height,
        asset.bytes,
        asset.bytes,
        asset.alternativeLetter,
      );
      result.assets += 1;
    }
    if (isAnulada) result.anuladas.push(question.number);
    result.inserted += 1;
  }

  for (const context of payload.contexts) {
    const slug = `unicamp-${payload.year}-q${context.numberStart}-${context.numberEnd}`;
    addContext.run(
      exam.id,
      slug,
      context.title,
      context.numberStart,
      context.numberEnd,
      statementToHtml(context.text),
      statementToText(context.text),
    );
    const contextRow = findContext.get(exam.id, slug) as { id: number };
    for (let number = context.numberStart; number <= context.numberEnd; number += 1) {
      const question = findQuestion.get(`unicamp:${payload.year}:${number}`) as
        | { id: number }
        | undefined;
      if (question) linkContext.run(question.id, contextRow.id);
    }
    result.contexts += 1;
  }

  results.push(result);
}

const totals = db
  .prepare(
    `select count(*) as total,
            sum(case when answer is not null then 1 else 0 end) as answers,
            sum(case when status = 'anulada' then 1 else 0 end) as anuladas
     from questions where source = 'unicamp'`,
  )
  .get() as { total: number; answers: number | null; anuladas: number | null };

const assetCount = db
  .prepare(
    `select count(*) as total from assets a
     join questions q on q.id = a.question_id where q.source = 'unicamp'`,
  )
  .get() as { total: number };

const contextCount = db
  .prepare(
    `select count(*) as total from shared_contexts c
     join exams e on e.id = c.exam_id where e.source = 'unicamp'`,
  )
  .get() as { total: number };

const yearStats = db
  .prepare(
    `select e.year,
            (select count(*) from assets a
             join questions qa on qa.id = a.question_id
             where qa.exam_id = e.id) as assets,
            (select count(*) from shared_contexts c
             where c.exam_id = e.id) as contexts,
            (select group_concat(qn.number) from questions qn
             where qn.exam_id = e.id and qn.status = 'anulada') as anuladas
     from exams e where e.source = 'unicamp' order by e.year`,
  )
  .all() as Array<{
  year: number;
  assets: number;
  contexts: number;
  anuladas: string | null;
}>;
const statsByYear = new Map(yearStats.map((row) => [row.year, row]));

db.close();

const imported = results.reduce((sum, item) => sum + item.inserted, 0);
const skipped = results.reduce((sum, item) => sum + item.existing, 0);

const report = [
  '# Unicamp — importação da 1ª fase no padrão da API',
  '',
  'Fonte: espelho do Brasil Escola (`vestibular.brasilescola.uol.com.br`), pacotes de 2021–2027.',
  `Cadernos usados: ${payloads.map((payload) => `${payload.year} ${payload.caderno}`).join('; ')}.`,
  '',
  institution.publish === 1
    ? '**Publicação: LIGADA.** `institutions.publish = 1`, `license_status = incerto`.'
    : '**Publicação: DESLIGADA.** `institutions.publish = 0`, `license_status = incerto`.',
  '',
  '| métrica | valor |',
  '|---|---|',
  `| questões extraídas | ${results.reduce((sum, item) => sum + item.inserted + item.existing, 0)} |`,
  `| inseridas nesta execução | ${imported} |`,
  `| já existiam | ${skipped} |`,
  `| assets vinculados | ${assetCount.total} |`,
  `| contextos compartilhados | ${contextCount.total} |`,
  `| total Unicamp no banco | ${totals.total} |`,
  `| com gabarito | ${totals.answers ?? 0} |`,
  `| anuladas | ${totals.anuladas ?? 0} |`,
  '',
  '## Por ano',
  '',
  '| ano | inseridas | já existiam | assets | contextos | anuladas |',
  '|---|---|---|---|---|---|',
  ...results.map((item) => {
    const stats = statsByYear.get(item.year);
    return (
      `| ${item.year} | ${item.inserted} | ${item.existing} | ${stats?.assets ?? 0} | ` +
      `${stats?.contexts ?? 0} | ${stats?.anuladas ?? '—'} |`
    );
  }),
  '',
  '## Regras aplicadas',
  '',
  '- `institutions.publish` segue a decisão registrada em `institutions.license_notes`;',
  '  a publicação é aplicada por `tools/pdf-ingest/publish_unicamp.py --confirm`.',
  '- `answer_verified = 1`: gabarito conferido na chave oficial do ano.',
  '- `area = indefinida` e `phase = 1ª fase`: a 1ª fase é interdisciplinar.',
  '- Alternativas visuais usam a URL do WebP em `alternatives.text` e o registro',
  '  correspondente em `assets` com `alternative_letter`.',
  '- Figuras de enunciado usam `assets.alternative_letter = NULL` e `has_image = 1`.',
  '- Blocos de texto compartilhados ficam em `shared_contexts` e são ligados às',
  '  questões dependentes.',
  '- `external_id = unicamp:<ano>:<número>`: reexecutar não duplica.',
  '',
  '## Correções aplicadas',
  '',
  '- Gráficos vetoriais de 2021 q65/q66, 2025 q1/q5/q8/q10/q17/q47 e 2027 q20',
  '  foram incorporados como assets de enunciado.',
  '- Tabelas de 2022 q14/q38 e 2023 q26 foram incorporadas como assets e o',
  '  texto linearizado foi removido do enunciado.',
  '- 2024 q31: espaços espúrios corrigidos; 2027 q26: figura refeita a partir',
  '  da página do PDF, sem o corte do raster original.',
  '',
  '## Pendências',
  '',
  '- A 2ª fase (discursiva) não foi importada: o modelo atual não guarda a',
  '  resposta esperada e os cadernos do dia 2 variam por área, com a mesma',
  '  numeração. A importação exige uma extensão de schema/API.',
  '- Revisão visual fina das 214 figuras de enunciado; algumas são fragmentos de',
  '  fórmula e podem ser substituídas por recortes mais amplos.',
  '- Questões com fórmula matemática extraída de fonte com codificação imperfeita',
  '  permanecem com `review_status = revisar`.',
  '',
].join('\n');

writeFileSync(resolve(process.cwd(), 'reports', 'unicamp_importacao.md'), report, 'utf8');
console.log(
  `Unicamp: ${imported} inseridas, ${skipped} já existiam, ${assetCount.total} assets, ` +
    `${contextCount.total} contextos, ${totals.total} no banco (publish=${institution.publish})`,
);
