import { existsSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import Database from 'better-sqlite3';

const root = process.cwd();
const db = new Database(resolve(root, 'data', 'enem.db'), { readonly: true });
const assetsDir = resolve(root, 'data', 'assets');
const refs = new Map<string, Set<string>>();

function addRef(rawUrl: string, source: string): void {
  const url = rawUrl.split(/[?#]/, 1)[0] ?? '';
  if (!url.startsWith('/assets/')) return;
  const sources = refs.get(url) ?? new Set<string>();
  sources.add(source);
  refs.set(url, sources);
}

function addHtmlRefs(id: number, html: string): void {
  for (const match of html.matchAll(/\/assets\/[A-Za-z0-9._/-]+/g)) {
    addRef(match[0], `question:${id}`);
  }
}

const assetRows = db.prepare('select question_id, url from assets').all() as Array<{
  question_id: number;
  url: string;
}>;
for (const row of assetRows) addRef(row.url, `assets:${row.question_id}`);

const questionRows = db
  .prepare("select id, statement_html from questions where statement_html like '%/assets/%'")
  .all() as Array<{ id: number; statement_html: string }>;
for (const row of questionRows) addHtmlRefs(row.id, row.statement_html);

const contextRows = db
  .prepare("select id, statement_html from shared_contexts where statement_html like '%/assets/%'")
  .all() as Array<{ id: number; statement_html: string }>;
for (const row of contextRows) {
  for (const match of row.statement_html.matchAll(/\/assets\/[A-Za-z0-9._/-]+/g)) {
    addRef(match[0], `sharedContext:${row.id}`);
  }
}

const alternativeRows = db
  .prepare("select question_id, text from alternatives where text like '%/assets/%'")
  .all() as Array<{ question_id: number; text: string }>;
for (const row of alternativeRows) addHtmlRefs(row.question_id, row.text);

db.close();

const files = existsSync(assetsDir)
  ? readdirSync(assetsDir, { recursive: true })
      .map((name) => String(name))
      .filter((name) => name.endsWith('.webp'))
  : [];
const disk = new Set(
  files.map((name) => `/assets/${relative(assetsDir, join(assetsDir, name)).split(sep).join('/')}`),
);

const missing = [...refs.keys()].filter((url) => !disk.has(url)).sort();
const unreferenced = [...disk].filter((url) => !refs.has(url)).sort();

console.log(
  `Auditoria de assets: referencias=${refs.size} arquivos=${disk.size} ` +
    `faltando=${missing.length} nao_referenciados=${unreferenced.length}`,
);
for (const url of missing) {
  console.log(`  FALTANDO ${url} (${[...(refs.get(url) ?? [])].join(', ')})`);
}
for (const url of unreferenced) console.log(`  NAO_REFERENCIADO ${url}`);

if (missing.length > 0) process.exitCode = 1;
