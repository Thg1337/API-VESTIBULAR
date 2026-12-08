import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { listExams, listQuestions } from '../src/api/repository.js';

const root = process.cwd();
const db = new Database(resolve(root, 'data', 'enem.db'), { readonly: true });
db.pragma('foreign_keys = ON');
// Uma unica transacao de leitura garante que o export veja um snapshot
// consistente mesmo se outro processo estiver gravando no banco.
db.exec('BEGIN');

const outDir = resolve(root, 'dist-static');
// Recria o diretorio para nao deixar arquivos de exportacoes antigas.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const assetBase = (process.env.PUBLIC_ASSET_BASE_URL ?? '/assets').replace(/\/+$/, '');
const copyAssets = process.env.STATIC_COPY_ASSETS !== 'false';
const assetsDir = resolve(root, 'data', 'assets');

function withAssetBase(url: string): string {
  if (!assetBase || assetBase === '/assets') return url;
  return url.startsWith('/assets/') ? `${assetBase}${url.slice('/assets'.length)}` : url;
}

function withAssetBaseInHtml(html: string): string {
  if (!assetBase || assetBase === '/assets') return html;
  return html.replace(
    /(src|href)=(["'])\/assets\//g,
    (_match, attribute: string, quote: string) => `${attribute}=${quote}${assetBase}/`,
  );
}

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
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
  const searchEntries: Array<{
    id: number;
    examId: number;
    year: number;
    day: number | null;
    source: string;
    number: number;
    area: string;
    subject: string | null;
    topic: string | null;
    language: string | null;
    answer: string | null;
    status: string;
    hasImage: boolean;
    answerVerified: boolean;
    questionType: string;
    simulado: boolean;
    preview: string;
    searchText: string;
  }> = [];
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
    searchIndexFormatVersion: 2,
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

    const questions = result.data.map((question) => ({
      ...question,
      statementHtml: withAssetBaseInHtml(question.statementHtml),
      assets: question.assets.map((asset) => ({ ...asset, url: withAssetBase(asset.url) })),
    }));

    const sourceStat = sourceCounts.get(exam.source) ?? { exams: 0, questions: 0 };
    sourceStat.exams += 1;
    sourceStat.questions += questions.length;
    sourceCounts.set(exam.source, sourceStat);

    for (const question of result.data) {
      totalAlternatives += question.alternatives.length;
      totalAssets += question.assets.length;
      searchEntries.push({
        id: question.id,
        examId: exam.id,
        year: exam.year,
        day: exam.day,
        source: exam.source,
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
        preview: question.statementText.replace(/\s+/g, ' ').trim().slice(0, 180),
        // O texto completo (normalizado) permite achar termos depois dos
        // primeiros 180 caracteres e iguala busca com/sem acento.
        searchText: normalizeSearchText(question.statementText),
      });
      if (question.simulado) index.totalSimuladoQuestions += 1;
    }
    const payload = JSON.stringify(
      { exam, data: questions, pagination: result.pagination },
      null,
      0,
    );
    const stem = fileStem(exam.year, exam.day, exam.source, exam.id);
    const jsonName = `${stem}.json`;
    const gzName = `${jsonName}.gz`;
    writeFileSync(join(outDir, jsonName), payload, 'utf8');
    writeFileSync(join(outDir, gzName), gzipSync(Buffer.from(payload, 'utf8'), { level: 9 }));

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

  const searchPayload = JSON.stringify({
    generatedAt: index.generatedAt,
    total: searchEntries.length,
    questions: searchEntries,
  });
  writeFileSync(join(outDir, 'search-index.json'), searchPayload, 'utf8');
  writeFileSync(
    join(outDir, 'search-index.json.gz'),
    gzipSync(Buffer.from(searchPayload, 'utf8'), { level: 9 }),
  );

  const questionMapPayload = JSON.stringify({
    generatedAt: index.generatedAt,
    total: searchEntries.length,
    questions: Object.fromEntries(searchEntries.map((question) => [question.id, question.examId])),
  });
  writeFileSync(join(outDir, 'question-map.json'), questionMapPayload, 'utf8');
  writeFileSync(
    join(outDir, 'question-map.json.gz'),
    gzipSync(Buffer.from(questionMapPayload, 'utf8'), { level: 9 }),
  );

  writeFileSync(join(outDir, 'index.json'), JSON.stringify(index, null, 2), 'utf8');
  writeFileSync(
    join(outDir, 'index.json.gz'),
    gzipSync(Buffer.from(JSON.stringify(index), 'utf8'), { level: 9 }),
  );
  // GitHub Pages nao precisa processar o conteudo com Jekyll.
  writeFileSync(join(outDir, '.nojekyll'), '');
  writeFileSync(
    join(outDir, 'index.html'),
    readFileSync(resolve(root, 'scripts', 'static-index.html'), 'utf8'),
  );
  writeFileSync(join(outDir, 'robots.txt'), 'User-agent: *\nAllow: /\n');
  writeFileSync(
    join(outDir, 'api-client.js'),
    readFileSync(resolve(root, 'scripts', 'static-api-client.js'), 'utf8'),
  );

  let copiedAssets = 0;
  if (copyAssets && existsSync(assetsDir)) {
    cpSync(assetsDir, join(outDir, 'assets'), { recursive: true });
    copiedAssets = readdirSync(join(outDir, 'assets'), { recursive: true }).filter((name) =>
      String(name).endsWith('.webp'),
    ).length;
  }

  let normalBytes = 0;
  let gzBytes = 0;
  for (const name of readdirSync(outDir)) {
    if (!name.endsWith('.json') && !name.endsWith('.gz')) continue;
    const size = statSync(join(outDir, name)).size;
    if (name.endsWith('.gz')) gzBytes += size;
    else normalBytes += size;
  }

  console.log(`Export estatico: ${outDir}`);
  console.log(`Provas: ${index.totalExams}; questoes: ${index.totalQuestions}`);
  console.log(
    `Busca: ${searchEntries.length} entradas; simulados: ${index.totalSimuladoQuestions}; ` +
      `alternativas: ${totalAlternatives}; assets: ${totalAssets}`,
  );
  console.log(`Imagens: ${copiedAssets}${copyAssets ? '' : ' (copia desativada)'}; base: ${assetBase}`);
  console.log(`Tamanho JSON: ${normalBytes} bytes; tamanho .gz: ${gzBytes} bytes`);
} finally {
  db.exec('COMMIT');
  db.close();
}
