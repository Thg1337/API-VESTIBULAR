import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { listExams, listQuestions } from '../src/api/repository.js';

const db = new Database(resolve(process.cwd(), 'data', 'enem.db'), { readonly: true });
db.pragma('foreign_keys = ON');
const outDir = resolve(process.cwd(), process.env.EXPORT_DIR ?? 'dist-static');
mkdirSync(outDir, { recursive: true });

const exams = listExams(db, {}, 1000, 0);
const index = {
  generatedAt: new Date().toISOString(),
  source: 'enem.dev + INEP',
  totalQuestions: 0,
  exams: [] as Array<{ year: number; questions: number; json: string; gz: string }>,
};

for (const exam of exams.data) {
  const result = listQuestions(db, { year: exam.year }, 100000, 0);
  const payload = JSON.stringify({ exam, data: result.data, pagination: result.pagination });
  const name = `${exam.year}.json`;
  await writeFile(join(outDir, name), payload, 'utf8');
  await writeFile(join(outDir, `${name}.gz`), gzipSync(Buffer.from(payload, 'utf8'), { level: 9 }));
  index.exams.push({ year: exam.year, questions: result.data.length, json: name, gz: `${name}.gz` });
  index.totalQuestions += result.data.length;
}

await writeFile(join(outDir, 'index.json'), JSON.stringify(index, null, 2), 'utf8');
await writeFile(
  join(outDir, 'index.json.gz'),
  gzipSync(Buffer.from(JSON.stringify(index), 'utf8'), { level: 9 }),
);
db.close();

let normalBytes = 0;
let gzBytes = 0;
for (const name of readdirSync(outDir)) {
  if (!name.endsWith('.json') && !name.endsWith('.gz')) continue;
  const size = statSync(join(outDir, name)).size;
  if (name.endsWith('.gz')) gzBytes += size;
  else normalBytes += size;
}
console.log(`Export: ${outDir}; provas=${index.exams.length}; questoes=${index.totalQuestions}`);
console.log(`JSON=${normalBytes} bytes; GZ=${gzBytes} bytes`);
