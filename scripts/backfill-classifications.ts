import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import Database from 'better-sqlite3';
import {
  backfillClassifications,
  type ClassificationMapping,
  type CoverageRow,
  type SourceBackfillRow,
} from '../src/classifications/backfill.js';

function argumentValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index < 0) return undefined;
  return process.argv[index + 1];
}

function coverageTable(rows: CoverageRow[]): string[] {
  return [
    '| fonte | questões | com subject | com topic |',
    '|---|---:|---:|---:|',
    ...rows.map(
      (row) => `| ${row.source} | ${row.questions} | ${row.subject} | ${row.topic} |`,
    ),
  ];
}

function sourceTable(rows: SourceBackfillRow[]): string[] {
  return [
    '| fonte | encontradas | subject + | topic + | subject preservado | topic preservado | sem prova | sem questão | ambíguas |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
    ...rows.map(
      (row) =>
        `| ${row.source} | ${row.matched} | ${row.subjectUpdates} | ${row.topicUpdates} | ` +
        `${row.subjectPreserved} | ${row.topicPreserved} | ${row.missingExam} | ` +
        `${row.missingQuestion} | ${row.ambiguous} |`,
    ),
  ];
}

const mappingPath = resolve(
  process.cwd(),
  argumentValue('--mapping') ?? 'data/classifications.json',
);
const reportPath = resolve(
  process.cwd(),
  argumentValue('--report') ?? 'reports/backfill-classifications.md',
);
const dryRun = process.argv.includes('--dry-run');

let mapping: ClassificationMapping = { entries: [] };
const mappingFound = existsSync(mappingPath);
if (mappingFound) {
  const parsed = JSON.parse(readFileSync(mappingPath, 'utf8')) as ClassificationMapping;
  if (!Array.isArray(parsed.entries)) {
    throw new Error('Mapping inválido: o campo "entries" deve ser um array.');
  }
  mapping = parsed;
}

const db = new Database(resolve(process.cwd(), 'data', 'enem.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 30000');

const result = backfillClassifications(db, mapping, { dryRun });
db.close();

const generatedAt = new Date().toISOString();
const mappingDisplay = relative(process.cwd(), mappingPath).replaceAll('\\', '/');
const lines = [
  '# Preenchimento de disciplina e tópico',
  '',
  `Gerado em: ${generatedAt}`,
  `Mapping: ${mappingFound ? mappingDisplay : `${mappingDisplay} (não encontrado)`}`,
  `Modo: ${dryRun ? 'dry-run (nenhuma alteração gravada)' : 'aplicação'}`,
  ...(result.mappingEntries === 0
    ? ['', 'Nenhuma entrada de classificação foi fornecida; o banco não foi alterado.']
    : []),
  '',
  '## Resultado',
  '',
  '| métrica | valor |',
  '|---|---:|',
  `| entradas no mapping | ${result.mappingEntries} |`,
  `| entradas válidas | ${result.validEntries} |`,
  `| chaves únicas | ${result.uniqueKeys} |`,
  `| duplicadas idênticas | ${result.duplicateEntries} |`,
  `| chaves ambíguas | ${result.ambiguousKeys} |`,
  `| entradas inválidas | ${result.invalidEntries} |`,
  `| questões encontradas | ${result.matched} |`,
  `| sem prova correspondente | ${result.missingExam} |`,
  `| sem questão correspondente | ${result.missingQuestion} |`,
  `| subject preenchido | ${result.subjectUpdates} |`,
  `| topic preenchido | ${result.topicUpdates} |`,
  `| subject preservado | ${result.subjectPreserved} |`,
  `| topic preservado | ${result.topicPreserved} |`,
  '',
  'Campos já preenchidos nunca são sobrescritos. Entradas sem correspondência',
  'inequívoca (prova/questão ausente, idioma diferente ou chave duplicada com',
  'valores conflitantes) são ignoradas e contadas acima.',
  '',
  '## Cobertura antes',
  '',
  ...coverageTable(result.before),
  '',
  '## Cobertura depois',
  '',
  ...coverageTable(result.after),
  '',
  '## Por fonte',
  '',
  ...sourceTable(result.sources),
  '',
  '## Observação',
  '',
  'Este mecanismo não cria classificações. O mapping deve conter apenas',
  'disciplina/tópico sustentados por uma fonte oficial e uma chave inequívoca',
  '(fonte, ano, dia, número e idioma). O arquivo',
  '`data/classifications.json` está vazio porque as fontes atuais não publicam',
  'esses campos por questão; consulte `docs/CLASSIFICACOES.md`.',
  '',
];

writeFileSync(reportPath, lines.join('\n'), 'utf8');

console.log(
  `Classificações: ${result.mappingEntries} entradas; ${result.matched} questões encontradas; ` +
    `subject +${result.subjectUpdates}, topic +${result.topicUpdates}; ` +
    `sem prova ${result.missingExam}, sem questão ${result.missingQuestion}, ` +
    `ambíguas ${result.ambiguousKeys}; relatório: ${reportPath}`,
);
