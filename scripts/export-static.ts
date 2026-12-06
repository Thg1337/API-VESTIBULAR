import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { listExams, listQuestions } from '../src/api/repository.js';

const db = new Database(resolve(process.cwd(), 'data', 'enem.db'), { readonly: true });
db.pragma('foreign_keys = ON');
const outDir = resolve(process.cwd(), 'dist-static');
mkdirSync(outDir, { recursive: true });

const exams = listExams(db, 1000, 0);
const index = {
  generatedAt: new Date().toISOString(),
  source: 'enem.dev + INEP',
  totalQuestions: 0,
  exams: [] as Array<{ year: number; questions: number; json: string; gz: string }>,
};

for (const exam of exams.data) {
  const result = listQuestions(db, { year: exam.year }, 100000, 0);
  const payload = JSON.stringify({
    exam,
    data: result.data,
    pagination: result.pagination,
  });
  const name = `${exam.year}.json`;
  writeFileSync(join(outDir, name), payload, 'utf8');
  writeFileSync(join(outDir, `${name}.gz`), gzipSync(Buffer.from(payload, 'utf8'), { level: 9 }));
  index.exams.push({ year: exam.year, questions: result.data.length, json: name, gz: `${name}.gz` });
  index.totalQuestions += result.data.length;
}

writeFileSync(join(outDir, 'index.json'), JSON.stringify(index, null, 2), 'utf8');
const indexGz = gzipSync(Buffer.from(JSON.stringify(index), 'utf8'), { level: 9 });
writeFileSync(join(outDir, 'index.json.gz'), indexGz);
db.close();

let normalBytes = 0;
let gzBytes = 0;
for (const name of readdirSync(outDir)) {
  if (!name.endsWith('.json') && !name.endsWith('.gz')) continue;
  const size = statSync(join(outDir, name)).size;
  if (name.endsWith('.gz')) gzBytes += size;
  else normalBytes += size;
}

console.log(`Export estático: ${outDir}`);
console.log(`Provas: ${index.exams.length}; questões: ${index.totalQuestions}`);
console.log(`Tamanho JSON: ${normalBytes} bytes; tamanho .gz: ${gzBytes} bytes`);
