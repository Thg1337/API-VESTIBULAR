import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import Database from 'better-sqlite3';

const root = process.cwd();
const db = new Database(resolve(root, 'data', 'enem.db'), { readonly: true });
const exams = db.prepare('select year, source from exams order by year desc').all() as Array<{ year: number; source: string }>;

function countLines(file: string, year: number): number {
  const path = resolve(root, 'reports', file);
  if (!existsSync(path)) return 0;
  return readFileSync(path, 'utf8').split('\n').filter((line) => line.startsWith(`| ${year} |`)).length;
}

function expectedFor(year: number, source: string): number {
  if (source === 'inep') {
    let total = 0;
    for (const day of [1, 2]) {
      const path = resolve(root, 'data', 'tmp', `${year}_d${day}.json`);
      if (!existsSync(path)) continue;
      const parsed = JSON.parse(readFileSync(path, 'utf8')) as { questions: unknown[] };
      total += parsed.questions.length;
    }
    return total;
  }
  const path = resolve(root, 'data', 'cache', `${year}.json.gz`);
  if (!existsSync(path)) return 0;
  const parsed = JSON.parse(gunzipSync(readFileSync(path)).toString('utf8')) as { questions: unknown[] };
  return parsed.questions.length;
}

const rows = exams.map((exam) => {
  const counts = db.prepare(
    'select count(*) as total, sum(case when answer_verified = 1 then 1 else 0 end) as verified, ' +
      "sum(case when status = 'anulada' then 1 else 0 end) as anuladas " +
      'from questions q join exams e on e.id = q.exam_id where e.year = ?'
  ).get(exam.year) as { total: number; verified: number | null; anuladas: number | null };
  return {
    ...exam,
    expected: expectedFor(exam.year, exam.source),
    total: counts.total,
    verified: counts.verified ?? 0,
    anuladas: counts.anuladas ?? 0,
    divergencias: countLines('divergencias.md', exam.year),
    invalidas: countLines('invalidas.md', exam.year),
  };
});
db.close();

const report = [
  '# Relatório consolidado de ingestão',
  '',
  `Gerado em ${new Date().toISOString()} a partir do banco, dos caches e dos relatórios gerados.`,
  '',
  '| ano | fonte | esperado | no banco | verificados INEP | anuladas | divergências | inválidas |',
  '|---|---|---|---|---|---|---|---|',
  ...rows.map((row) =>
    `| ${row.year} | ${row.source} | ${row.expected} | ${row.total} | ${row.verified} | ` +
    `${row.anuladas} | ${row.divergencias} | ${row.invalidas} |`
  ),
  '',
  `Total de questões no banco: ${rows.reduce((sum, row) => sum + row.total, 0)}.`,
  '',
  'Notas: esperado vem de GET /exams/{year} (2009-2023) ou dos PDFs do INEP (2024-2026).',
  'Detalhes em divergencias.md, invalidas.md e inep_2024_2026.md.',
  '',
].join('\n');

writeFileSync(resolve(root, 'reports', 'ingestao.md'), report, 'utf8');
console.log(`Relatório consolidado: ${rows.length} provas`);