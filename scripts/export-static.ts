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
  const exams = listExams(db, 1000, 0);
  const index = {
    generatedAt: new Date().toISOString(),
    source: 'enem.dev + INEP + FUVEST + FGV + UFRN',
    assetBase,
    totalExams: exams.data.length,
    totalQuestions: 0,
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
  console.log(`Imagens: ${copiedAssets}${copyAssets ? '' : ' (copia desativada)'}; base: ${assetBase}`);
  console.log(`Tamanho JSON: ${normalBytes} bytes; tamanho .gz: ${gzBytes} bytes`);
} finally {
  db.close();
}
