import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Database from 'better-sqlite3';

function walkSize(directory: string, predicate: (name: string) => boolean): number {
  return walkStats(directory, predicate).bytes;
}

function walkStats(
  directory: string,
  predicate: (name: string) => boolean,
): { count: number; bytes: number } {
  let count = 0;
  let bytes = 0;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      const nested = walkStats(path, predicate);
      count += nested.count;
      bytes += nested.bytes;
    } else if (entry.isFile() && predicate(entry.name)) {
      count += 1;
      bytes += statSync(path).size;
    }
  }
  return { count, bytes };
}

const root = process.cwd();
const db = new Database(resolve(root, 'data', 'enem.db'), { readonly: true });
const publicOnly = 'coalesce(i.publish, 1) = 1';
const exams = (
  db
    .prepare(
      `select count(*) as n from exams e left join institutions i on i.id = e.institution_id where ${publicOnly}`,
    )
    .get() as { n: number }
).n;
const questions = (
  db
    .prepare(
      `select count(*) as n from questions q join exams e on e.id = q.exam_id ` +
        `left join institutions i on i.id = e.institution_id where ${publicOnly}`,
    )
    .get() as { n: number }
).n;
const assets = db
  .prepare('select count(*) as n, coalesce(sum(bytes), 0) as webp, coalesce(sum(original_bytes), 0) as original from assets')
  .get() as { n: number; webp: number; original: number };
db.close();

const dbBytes = statSync(resolve(root, 'data', 'enem.db')).size;
const cacheBytes = walkSize(resolve(root, 'data', 'cache'), (name) => name.endsWith('.json.gz'));
const localAssets = walkStats(resolve(root, 'data', 'assets'), (name) => name.endsWith('.webp'));
const distDir = resolve(root, process.env.EXPORT_DIR ?? 'dist-static');
const distJson = walkSize(distDir, (name) => name.endsWith('.json'));
const distGz = walkSize(distDir, (name) => name.endsWith('.gz'));
const dataBytes = dbBytes + cacheBytes + localAssets.bytes;

const report = [
  '# Relatório de armazenamento',
  '',
  `Gerado em ${new Date().toISOString()}.`,
  '',
  '## Dados',
  '',
  '| Métrica | Valor |',
  '|---|---|',
  `| Provas (exams) | ${exams} |`,
  `| Questões (questions) | ${questions} |`,
  `| Arquivo do banco (data/enem.db) | ${dbBytes} bytes |`,
  `| Cache bruto (data/cache/*.json.gz) | ${cacheBytes} bytes |`,
  `| Imagens no bucket local (WebP) | ${localAssets.count} arquivos, ${localAssets.bytes} bytes |`,
  `| Imagens registradas no banco | ${assets.n} assets |`,
  `| Bytes originais das imagens convertidas | ${assets.original} bytes |`,
  `| Bytes WebP registrados no banco | ${assets.webp} bytes |`,
  `| Média de bytes por questão (banco + cache + imagens) | ${questions ? Math.round(dataBytes / questions) : 0} bytes |`,
  '',
  '## Export estático',
  '',
  '| Formato | Tamanho |',
  '|---|---|',
  `| JSON (dist-static/*.json) | ${distJson} bytes |`,
  `| Gzip (dist-static/*.gz) | ${distGz} bytes |`,
  '',
  '## Observações',
  '',
  '- O cache bruto é temporário e pode ser apagado com `pnpm clean:cache`.',
  '- PDFs de gabarito são baixados um por vez e apagados imediatamente após a extração.',
  '- Imagens são processadas em memória; apenas o WebP final fica no destino configurado.',
  '- 2009–2023 vêm da enem.dev; 2024–2026 vêm de PDFs oficiais do INEP; Fuvest, FGV e UFRN vêm de PDFs oficiais das respectivas bancas; a Unicamp veio do espelho Brasil Escola.',
  '',
].join('\n');

writeFileSync(resolve(root, 'STORAGE_REPORT.md'), report, 'utf8');
console.log(`STORAGE_REPORT.md escrito: ${exams} provas, ${questions} questões, ${dbBytes} bytes de banco`);
