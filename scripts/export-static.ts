import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import Database from 'better-sqlite3';
import { getExamInstitutionSlug } from '../src/api/exam-filters.js';
import { listExams, listQuestions } from '../src/api/repository.js';
import { mapQuestionForStaticExport } from '../src/api/static-export.js';
import { extractImageUrls } from '../src/ingest/normalize.js';
import {
  buildSearchIndex,
  SEARCH_INDEX_FORMAT_VERSION,
  SEARCH_PREVIEW_LENGTH,
  SEARCH_INDEX_TOKENIZER,
  type SearchIndexEntry,
  type SearchIndexV3,
} from '../src/search/index-format.js';

const root = process.cwd();
const dbPath = process.env.DB_PATH
  ? resolve(root, process.env.DB_PATH)
  : resolve(root, 'data', 'enem.db');
const db = new Database(dbPath, { readonly: true });
db.pragma('foreign_keys = ON');
// Uma unica transacao de leitura garante que o export veja um snapshot
// consistente mesmo se outro processo estiver gravando no banco.
db.exec('BEGIN');

const destination = resolve(root, 'dist-static');
const outDir = mkdtempSync(resolve(root, '.dist-static-'));

const assetBase = (process.env.PUBLIC_ASSET_BASE_URL ?? '/assets').replace(/\/+$/, '');
const copyAssets = process.env.STATIC_COPY_ASSETS !== 'false';
const assetsDir = resolve(root, 'data', 'assets');
const assetKeys = new Set<string>();

function trackAsset(url: string): void {
  const match = /^\.?\/assets\/([^?#]+)/.exec(url);
  if (!match) return;
  const key = match[1]!;
  if (!/^[a-f0-9]{2}\/[A-Za-z0-9_-]+\.webp$/.test(key)) {
    throw new Error(`Referência local inválida: ${url}`);
  }
  assetKeys.add(key);
}

function writePayload(stem: string, payload: string): string {
  const hash = createHash('sha256').update(payload).digest('hex');
  const filename = `${stem}.${hash}.json`;
  const compressed = gzipSync(payload, { level: 9 });
  writeFileSync(join(outDir, filename), payload);
  writeFileSync(join(outDir, `${filename}.gz`), compressed);
  return filename;
}

function validatePostings(index: SearchIndexV3): void {
  if (index.vocabulary.length !== index.postings.length) {
    throw new Error('Vocabulário e listas de ocorrências com tamanhos divergentes');
  }
  for (const [position, token] of index.vocabulary.entries()) {
    if (position > 0 && token <= index.vocabulary[position - 1]!) {
      throw new Error(`Vocabulário fora de ordem: ${token}`);
    }
    const bytes = Buffer.from(index.postings[position]!, 'base64');
    let row = 0;
    let delta = 0;
    let shift = 0;
    let count = 0;
    for (const byte of bytes) {
      delta += (byte & 0x7f) * 2 ** shift;
      if ((byte & 0x80) !== 0 && shift < 49) {
        shift += 7;
        continue;
      }
      row += delta;
      if ((byte & 0x80) !== 0 || row >= index.total || (count > 0 && delta === 0)) {
        throw new Error(`Ocorrência inválida no índice: ${token}`);
      }
      count += 1;
      delta = 0;
      shift = 0;
    }
    if (count === 0 || shift !== 0) throw new Error(`Lista de ocorrências incompleta: ${token}`);
  }
}

function fileStem(year: number, day: number | null, source: string, id: number): string {
  const sourceSlug = source
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  const dayPart = day === null ? 'unico' : `dia-${day}`;
  return `${year}-${sourceSlug}-${dayPart}-${id}`;
}

try {
  const exams = listExams(db, {}, 1000, 0);
  if (exams.pagination.total !== exams.data.length) throw new Error('Catálogo truncado');
  const searchEntries: SearchIndexEntry[] = [];
  const sourceCounts = new Map<string, { exams: number; questions: number }>();
  let totalAlternatives = 0;
  let totalAssets = 0;
  const index = {
    formatVersion: 1,
    generatedAt: new Date().toISOString(),
    source: 'enem.dev + INEP + FUVEST + FGV + UFRN',
    repository: 'https://github.com/Thg1337/API-VESTIBULAR',
    license: 'incerto',
    assetBase,
    totalExams: exams.data.length,
    totalQuestions: 0,
    totalAlternatives: 0,
    totalAssets: 0,
    totalSimuladoQuestions: 0,
    sources: [] as Array<{ source: string; exams: number; questions: number }>,
    searchIndex: 'search-index.json',
    searchIndexGz: 'search-index.json.gz',
    searchIndexFormatVersion: SEARCH_INDEX_FORMAT_VERSION,
    searchIndexTokenizer: SEARCH_INDEX_TOKENIZER,
    questionMap: 'question-map.json',
    questionMapGz: 'question-map.json.gz',
    exams: [] as Array<{
      id: number;
      year: number;
      day: number | null;
      source: string;
      questions: number;
      json: string;
      gz: string;
    }>,
  };

  for (const exam of exams.data) {
    const result = listQuestions(db, { examId: exam.id }, 1000, 0);
    if (result.pagination.total !== result.data.length) {
      throw new Error(
        `Prova ${exam.id} tem ${result.pagination.total} questoes; aumente o limite do export.`,
      );
    }

    const institution = getExamInstitutionSlug(db, exam.id);
    const questions = result.data.map((question) =>
      mapQuestionForStaticExport(question, assetBase),
    );

    const sourceStat = sourceCounts.get(exam.source) ?? { exams: 0, questions: 0 };
    sourceStat.exams += 1;
    sourceStat.questions += questions.length;
    sourceCounts.set(exam.source, sourceStat);

    for (const question of result.data) {
      for (const asset of question.assets) trackAsset(asset.url);
      for (const alternative of question.alternatives) trackAsset(alternative.text);
      for (const html of [question.statementHtml, question.sharedContext?.statementHtml ?? '']) {
        for (const url of extractImageUrls(html)) trackAsset(url);
        for (const match of html.matchAll(/\b(?:src|href)=["']((?:\.)?\/assets\/[^"']+)["']/g)) {
          trackAsset(match[1]!);
        }
      }
      totalAlternatives += question.alternatives.length;
      totalAssets += question.assets.length;
      searchEntries.push({
        id: question.id,
        examId: exam.id,
        year: exam.year,
        day: exam.day,
        source: exam.source,
        institution,
        number: question.number,
        area: question.area,
        subject: question.subject,
        topic: question.topic,
        language: question.language,
        answer: question.answer,
        status: question.status,
        hasImage: question.hasImage,
        answerVerified: question.answerVerified,
        questionType: question.questionType,
        simulado: question.simulado,
        // O índice v3 tokeniza o enunciado inteiro. A prévia de 180 chars é
        // derivada daqui; não é necessário guardar o texto completo.
        statementText: question.statementText,
      });
      if (question.simulado) index.totalSimuladoQuestions += 1;
    }
    const payload = JSON.stringify(
      { exam, data: questions, pagination: result.pagination },
      null,
      0,
    );
    const stem = fileStem(exam.year, exam.day, exam.source, exam.id);
    const jsonName = writePayload(stem, payload);
    const gzName = `${jsonName}.gz`;

    index.exams.push({
      id: exam.id,
      year: exam.year,
      day: exam.day,
      source: exam.source,
      questions: questions.length,
      json: jsonName,
      gz: gzName,
    });
    index.totalQuestions += questions.length;
  }

  index.totalAlternatives = totalAlternatives;
  index.totalAssets = totalAssets;
  index.sources = [...sourceCounts.entries()]
    .map(([source, counts]) => ({ source, ...counts }))
    .sort((a, b) => a.source.localeCompare(b.source));

  const searchIndex = buildSearchIndex(searchEntries, {
    generatedAt: index.generatedAt,
    previewLength: SEARCH_PREVIEW_LENGTH,
  });
  const searchPayload = JSON.stringify(searchIndex);
  index.searchIndex = writePayload('search-index', searchPayload);
  index.searchIndexGz = `${index.searchIndex}.gz`;

  const questionMapPayload = JSON.stringify({
    generatedAt: index.generatedAt,
    total: searchEntries.length,
    questions: Object.fromEntries(searchEntries.map((question) => [question.id, question.examId])),
  });
  index.questionMap = writePayload('question-map', questionMapPayload);
  index.questionMapGz = `${index.questionMap}.gz`;

  const catalog = JSON.stringify(index, null, 2);
  writeFileSync(join(outDir, 'index.json'), catalog, 'utf8');
  writeFileSync(join(outDir, 'index.json.gz'), gzipSync(catalog, { level: 9 }));
  // GitHub Pages nao precisa processar o conteudo com Jekyll.
  writeFileSync(join(outDir, '.nojekyll'), '');
  writeFileSync(
    join(outDir, 'index.html'),
    readFileSync(resolve(root, 'scripts', 'static-index.html'), 'utf8'),
  );
  const fontFiles = [
    'ibm-plex-sans-latin.woff2',
    'ibm-plex-mono-400-latin.woff2',
    'ibm-plex-mono-500-latin.woff2',
  ];
  mkdirSync(join(outDir, 'fonts'), { recursive: true });
  for (const font of fontFiles) {
    const source = resolve(root, 'scripts', 'static-fonts', font);
    if (!existsSync(source)) throw new Error(`Fonte pública ausente: ${font}`);
    copyFileSync(source, join(outDir, 'fonts', font));
  }
  writeFileSync(join(outDir, 'robots.txt'), 'User-agent: *\nAllow: /\n');
  writeFileSync(
    join(outDir, 'api-client.js'),
    readFileSync(resolve(root, 'scripts', 'static-api-client.js'), 'utf8'),
  );

  let copiedAssets = 0;
  if (copyAssets) {
    for (const key of assetKeys) {
      const source = join(assetsDir, key);
      if (!existsSync(source) || !statSync(source).isFile() || statSync(source).size === 0) {
        throw new Error(`Asset público ausente ou vazio: ${key}`);
      }
      const name = key.slice(3, -'.webp'.length);
      if (/^[a-f0-9]{62}(?:[a-f0-9]{2})?$/.test(name)) {
        const bytes = readFileSync(source);
        const hash = createHash('sha256').update(bytes).digest('hex');
        const expected = name.length === 64 ? name : key.slice(0, 2) + name;
        if (hash !== expected || bytes.toString('ascii', 8, 12) !== 'WEBP') {
          throw new Error(`WebP público divergente do hash: ${key}`);
        }
      }
      mkdirSync(join(outDir, 'assets', key.slice(0, 2)), { recursive: true });
      copyFileSync(source, join(outDir, 'assets', key));
      copiedAssets += 1;
    }
  }

  const readPayload = (name: string): string => {
    const json = readFileSync(join(outDir, name), 'utf8');
    const hash = createHash('sha256').update(json).digest('hex');
    if (!name.endsWith(`.${hash}.json`)) throw new Error(`Revisão divergente: ${name}`);
    return json;
  };
  const publishedMap = JSON.parse(readPayload(index.questionMap)) as {
    generatedAt: string;
    total: number;
    questions: Record<string, number>;
  };
  const publishedSearch = JSON.parse(readPayload(index.searchIndex)) as SearchIndexV3;
  const publishedQuestions = new Map<number, { examId: number; simulado: boolean }>();
  let publishedSimulados = 0;
  for (const entry of index.exams) {
    const payload = JSON.parse(readPayload(entry.json)) as {
      exam: { id: number };
      data: Array<{ id: number; examId: number; simulado: boolean }>;
      pagination: { total: number };
    };
    if (
      payload.exam.id !== entry.id ||
      payload.data.length !== entry.questions ||
      payload.pagination.total !== entry.questions
    ) {
      throw new Error(`Prova divergente do catálogo: ${entry.json}`);
    }
    for (const { id, examId, simulado } of payload.data) {
      if (
        examId !== entry.id ||
        publishedQuestions.has(id) ||
        publishedMap.questions[id] !== examId
      ) {
        throw new Error(`Questão ${id} com vínculo divergente: ${entry.json}`);
      }
      publishedQuestions.set(id, { examId, simulado });
      if (simulado) publishedSimulados += 1;
    }
  }
  if (
    publishedQuestions.size !== index.totalQuestions ||
    publishedSimulados !== index.totalSimuladoQuestions ||
    Object.keys(publishedMap.questions).length !== index.totalQuestions ||
    publishedMap.total !== index.totalQuestions ||
    publishedSearch.questions.length !== index.totalQuestions ||
    publishedSearch.total !== index.totalQuestions ||
    publishedMap.generatedAt !== index.generatedAt ||
    publishedSearch.generatedAt !== index.generatedAt
  ) {
    throw new Error('Índices com revisão ou contagens divergentes do catálogo');
  }
  const idColumn = publishedSearch.rowFields.indexOf('id');
  const examIdColumn = publishedSearch.rowFields.indexOf('examId');
  const flagsColumn = publishedSearch.rowFields.indexOf('flags');
  for (const row of publishedSearch.questions) {
    const id = Number(row[idColumn]);
    const examId = Number(row[examIdColumn]);
    const simulado = (Number(row[flagsColumn]) & 4) !== 0;
    const expected = publishedQuestions.get(id);
    if (expected?.examId !== examId || expected.simulado !== simulado) {
      throw new Error(`Questão ${id} divergente no índice`);
    }
    publishedQuestions.delete(id);
  }
  validatePostings(publishedSearch);

  let normalBytes = 0;
  let gzBytes = 0;
  for (const name of readdirSync(outDir)) {
    if (!name.endsWith('.json') && !name.endsWith('.gz')) continue;
    const size = statSync(join(outDir, name)).size;
    if (name.endsWith('.gz')) {
      gzBytes += size;
      if (
        !gunzipSync(readFileSync(join(outDir, name))).equals(
          readFileSync(join(outDir, name.slice(0, -3))),
        )
      ) {
        throw new Error(`Arquivo compactado divergente: ${name}`);
      }
    } else normalBytes += size;
  }

  const backupDir = mkdtempSync(resolve(root, '.dist-static-backup-'));
  const previous = join(backupDir, 'previous');
  if (existsSync(destination)) renameSync(destination, previous);
  try {
    renameSync(outDir, destination);
  } catch (error) {
    if (existsSync(previous)) renameSync(previous, destination);
    throw error;
  }
  rmSync(backupDir, { recursive: true, force: true });
  console.log(`Export estatico: ${destination}`);
  console.log(`Provas: ${index.totalExams}; questoes: ${index.totalQuestions}`);
  console.log(
    `Busca: ${searchEntries.length} entradas; simulados: ${index.totalSimuladoQuestions}; ` +
      `alternativas: ${totalAlternatives}; assets: ${totalAssets}`,
  );
  console.log(
    `Índice de busca: formato ${searchIndex.formatVersion}; ` +
      `${searchIndex.vocabulary.length} termos; ${searchIndex.postings.length} postings`,
  );
  console.log(
    `Imagens: ${copiedAssets}${copyAssets ? '' : ' (copia desativada)'}; base: ${assetBase}`,
  );
  console.log(`Tamanho JSON: ${normalBytes} bytes; tamanho .gz: ${gzBytes} bytes`);
} finally {
  rmSync(outDir, { recursive: true, force: true });
  db.exec('COMMIT');
  db.close();
}
