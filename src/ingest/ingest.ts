import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import Database from 'better-sqlite3';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { loadOrFetchExam } from './cache.js';
import { parseGabaritoText } from './gabarito.js';
import {
  ensureExam,
  hasCurrentQuestionCheckpoint,
  findQuestionId,
  questionKey,
  storeQuestion,
} from './store.js';
import type { CheckpointSummary } from './store.js';
import { validateQuestion } from './validate.js';
import type { Letter, OfficialAnswers, SourceQuestion } from './types.js';

const DB_PATH = resolve(process.cwd(), process.env.DB_PATH ?? 'data/enem.db');
const REPORTS_DIR = resolve(process.cwd(), 'reports');
const TMP_DIR = resolve(process.cwd(), 'data', 'tmp');
const BASE = 'https://download.inep.gov.br/enem/provas_e_gabaritos';
const USER_AGENT = 'api-vestibular/0.1 (open-source; github.com/Thg1337/API-VESTIBULAR)';
const DOWNLOAD_TIMEOUT_MS = 120_000;
// Atraso entre cadernos, configurável para reexecuções locais (0 desativa).
const DOWNLOAD_DELAY_MS = Math.max(0, Number(process.env.INGEST_DOWNLOAD_DELAY_MS ?? '2000') || 0);
const DEFAULT_YEARS = [
  2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015,
  2014, 2013, 2012, 2011, 2010, 2009,
].join(',');
const YEARS = (process.env.INGEST_YEARS ?? DEFAULT_YEARS)
  .split(',')
  .map((value) => Number(value.trim()))
  .filter((value) => Number.isInteger(value));

// Padrão de nomes lido nas abas de 2022 e 2023 da página oficial "Provas e Gabaritos".
// Para anos anteriores, cada URL candidata é verificada por download real; falhas são ignoradas.
const CADERNOS = [
  'D1_CD1', 'D1_CD2', 'D1_CD3', 'D1_CD4', 'D1_CD9', 'D1_CD10',
  'D2_CD5', 'D2_CD6', 'D2_CD7', 'D2_CD8', 'D2_CD11', 'D2_CD12',
];

function gabaritoUrls(year: number): string[] {
  return CADERNOS.map((id) => `${BASE}/${year}_GB_impresso_${id}.pdf`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Baixa um PDF para `destination` sem shell, com timeout de 120s.
 * O corpo é lido por inteiro antes da gravação: os gabaritos são pequenos e,
 * assim, o arquivo só aparece no destino depois de um download completo.
 */
export async function downloadPdf(url: string, destination: string): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/pdf' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ao baixar ${url}`);
    }
    await writeFile(destination, Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(`Timeout de ${DOWNLOAD_TIMEOUT_MS / 1000}s ao baixar ${url}`, {
        cause: error,
      });
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function pdfText(path: string): Promise<string> {
  const bytes = new Uint8Array(readFileSync(path));
  const document = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  let text = '';
  for (let pageNo = 1; pageNo <= document.numPages; pageNo += 1) {
    const page = await document.getPage(pageNo);
    const content = await page.getTextContent();
    text += `${content.items.map((item) => ('str' in item ? item.str : '')).join(' ')} `;
  }
  return text;
}

export function officialAnswer(official: OfficialAnswers, question: SourceQuestion): Letter | null {
  if (question.language === 'ingles' || question.language === 'espanhol') {
    return official.byLanguage[question.language].get(question.index) ?? null;
  }
  return official.byNumber.get(question.index) ?? null;
}

function score(official: OfficialAnswers, questions: SourceQuestion[]): number {
  let total = 0;
  for (const question of questions) {
    const answer = officialAnswer(official, question);
    if (answer !== null && answer === question.correctAlternative) total += 1;
  }
  return total;
}

function mergeOfficial(a: OfficialAnswers, b: OfficialAnswers): OfficialAnswers {
  const byNumber = new Map(a.byNumber);
  for (const [key, value] of b.byNumber) if (!byNumber.has(key)) byNumber.set(key, value);
  const anuladas = new Set(a.anuladas);
  for (const number of b.anuladas) anuladas.add(number);
  const byLanguage = {
    ingles: new Map(a.byLanguage.ingles),
    espanhol: new Map(a.byLanguage.espanhol),
  };
  for (const [key, value] of b.byLanguage.ingles) if (!byLanguage.ingles.has(key)) byLanguage.ingles.set(key, value);
  for (const [key, value] of b.byLanguage.espanhol) if (!byLanguage.espanhol.has(key)) byLanguage.espanhol.set(key, value);
  return { byNumber, anuladas, byLanguage, sourceUrl: `${a.sourceUrl} + ${b.sourceUrl}` };
}

export function serializeOfficial(official: OfficialAnswers): string {
  return JSON.stringify({
    byNumber: [...official.byNumber],
    byLanguage: {
      ingles: [...official.byLanguage.ingles],
      espanhol: [...official.byLanguage.espanhol],
    },
    anuladas: [...official.anuladas],
    sourceUrl: official.sourceUrl,
  });
}

function deserializeOfficial(value: string): OfficialAnswers {
  const parsed = JSON.parse(value) as {
    byNumber: Array<[number, Letter]>;
    byLanguage: { ingles: Array<[number, Letter]>; espanhol: Array<[number, Letter]> };
    anuladas: number[];
    sourceUrl: string;
  };
  return {
    byNumber: new Map(parsed.byNumber),
    byLanguage: {
      ingles: new Map(parsed.byLanguage.ingles),
      espanhol: new Map(parsed.byLanguage.espanhol),
    },
    anuladas: new Set(parsed.anuladas),
    sourceUrl: parsed.sourceUrl,
  };
}

function officialHash(official: OfficialAnswers): string {
  return createHash('sha256').update(serializeOfficial(official)).digest('hex');
}

/**
 * Resumo gravado no checkpoint de cada questão. Inclui o resultado da
 * verificação contra o gabarito oficial e a origem desse gabarito: um
 * checkpoint antigo (verified=false, status divergente ou fonte diferente)
 * deixa de ser equivalente e a questão é reprocessada.
 */
export function checkpointForQuestion(
  question: SourceQuestion,
  options: {
    verified: boolean;
    status: 'ok' | 'anulada';
    officialSource?: string | null;
    gabaritoHash?: string | null;
  },
): CheckpointSummary {
  return {
    verified: options.verified,
    status: options.status,
    answer: options.status === 'anulada' ? null : question.correctAlternative,
    source: 'enem.dev',
    officialSource: options.officialSource ?? null,
    gabaritoHash: options.gabaritoHash ?? null,
  };
}

async function loadOfficialAnswers(
  db: Database.Database,
  year: number,
  questions: SourceQuestion[],
): Promise<OfficialAnswers | null> {
  const cacheKey = `gabarito:${year}`;
  const cached = db.prepare('select value from ingest_state where key = ?').get(cacheKey) as
    | { value: string }
    | undefined;
  if (cached) {
    const answers = deserializeOfficial(cached.value);
    if (answers.sourceUrl.includes(' + ')) return answers;
  }

  const urls = gabaritoUrls(year);
  mkdirSync(TMP_DIR, { recursive: true });

  const bestByDay: OfficialAnswers[] = [];
  for (const day of ['D1', 'D2']) {
    let best: OfficialAnswers | null = null;
    let bestScore = 0;
    let ambiguous = false;
    for (const url of urls.filter((value) => value.includes(`_${day}_`))) {
      const path = resolve(TMP_DIR, `${basename(url)}`);
      try {
        await downloadPdf(url, path);
        const parsed = parseGabaritoText(await pdfText(path), url);
        const currentScore = score(parsed, questions);
        if (currentScore > bestScore) {
          best = parsed;
          bestScore = currentScore;
          ambiguous = false;
        } else if (best && currentScore === bestScore &&
          serializeOfficial({ ...parsed, sourceUrl: '' }) !==
          serializeOfficial({ ...best, sourceUrl: '' })) {
          ambiguous = true;
        }
      } catch {
        // URL inexistente para este ano: seguir para o próximo caderno.
      } finally {
        rmSync(path, { force: true });
      }
      await sleep(DOWNLOAD_DELAY_MS);
    }
    if (best && !ambiguous) bestByDay.push(best);
    else if (ambiguous) console.warn(`Gabarito ${year} ${day}: cadernos empatados com respostas diferentes`);
  }

  if (bestByDay.length === 0) return null;
  const merged = bestByDay.reduce((acc, current) => mergeOfficial(acc, current));
  if (bestByDay.length === 2) {
    db.prepare(
      'insert into ingest_state (key, value, updated_at) values (?, ?, ?) ' +
        'on conflict(key) do update set value = excluded.value, updated_at = excluded.updated_at',
    ).run(cacheKey, serializeOfficial(merged), new Date().toISOString());
  }
  console.log(`Gabarito oficial ${year}: ${bestByDay.map((item) => item.sourceUrl.split('/').pop()).join(' + ')}`);
  return merged;
}

interface YearReport {
  year: number;
  expected: number;
  fetched: number;
  inserted: number;
  skipped: number;
  invalid: number;
  verified: number;
  anuladas: number;
  divergences: number;
  checked: number;
  cached: boolean;
  officialSource: string | null;
}

async function ingestYear(
  db: Database.Database,
  year: number,
  lines: { invalidas: string[]; divergencias: string[]; alternativasImagem: string[] },
): Promise<YearReport> {
  const { bundle, cached } = await loadOrFetchExam(year);
  const official = await loadOfficialAnswers(db, year, bundle.questions);
  const examId = ensureExam(db, year);
  const gabaritoHash = official ? officialHash(official) : null;

  const report: YearReport = {
    year,
    expected: bundle.exam.questions?.length ?? bundle.questions.length,
    fetched: bundle.questions.length,
    inserted: 0,
    skipped: 0,
    invalid: 0,
    verified: 0,
    anuladas: 0,
    divergences: 0,
    checked: 0,
    cached,
    officialSource: official?.sourceUrl ?? null,
  };

  for (const question of bundle.questions) {
    for (const alternative of question.alternatives) {
      if (!alternative.text && alternative.file) {
        lines.alternativasImagem.push(
          `| ${year} | ${question.index} | ${question.language ?? '—'} | ${alternative.letter} | ${alternative.file} |`,
        );
      }
    }

    const anulada = Boolean(official?.anuladas.has(question.index));
    const questionForValidation = anulada
      ? {
        ...question,
        correctAlternative: null,
        alternatives: question.alternatives.map((alternative) => ({
          ...alternative,
          isCorrect: false,
        })),
      }
      : question;
    const validation = validateQuestion(questionForValidation, { annulled: anulada });
    if (!validation.ok) {
      report.invalid += 1;
      lines.invalidas.push(
        `| ${year} | ${question.index} | ${question.language ?? '—'} | ${validation.reasons.join('; ')} |`,
      );
      continue;
    }

    const expectedOfficial = official ? officialAnswer(official, question) : null;
    const verified = expectedOfficial !== null && expectedOfficial === question.correctAlternative;
    if (anulada) report.anuladas += 1;
    if (official) {
      report.checked += 1;
      if (!verified) {
        report.divergences += 1;
        lines.divergencias.push(
          `| ${year} | ${question.index} | ${question.language ?? '—'} | ` +
            `${question.correctAlternative ?? '—'} | ${expectedOfficial ?? 'sem gabarito oficial'} | ` +
            `${anulada ? 'gabarito oficial anulado' :
              expectedOfficial === null ? 'sem gabarito oficial no PDF' : 'divergência'} |`,
        );
      }
    }
    if (verified) report.verified += 1;

    const status = anulada ? 'anulada' : 'ok';
    const checkpoint = checkpointForQuestion(question, {
      verified: verified || anulada,
      status,
      officialSource: official?.sourceUrl ?? null,
      gabaritoHash,
    });
    const inserted = db.transaction(() => {
      const existingId = findQuestionId(db, examId, question.index, question.language ?? '');
      if (existingId !== undefined) {
        const existing = db.prepare(
          'select answer_verified, status from questions where id = ?',
        ).get(existingId) as { answer_verified: number; status: string };
        if (
          hasCurrentQuestionCheckpoint(
            db, 'question:' + questionKey(question), existingId, checkpoint, question.alternatives.length,
          ) ||
          (!checkpoint.verified && (existing.answer_verified === 1 || existing.status === 'anulada'))
        ) {
          return false;
        }
      }
      storeQuestion(db, examId, question, checkpoint.verified, status, 'enem.dev', checkpoint, true);
      return existingId === undefined;
    }).immediate();
    if (inserted) report.inserted += 1;
    else report.skipped += 1;
  }

  return report;
}

function writeReports(
  reports: YearReport[],
  lines: { invalidas: string[]; divergencias: string[]; alternativasImagem: string[] },
): void {
  mkdirSync(REPORTS_DIR, { recursive: true });

  writeFileSync(resolve(REPORTS_DIR, 'invalidas.md'), [
    '# Questões inválidas',
    '',
    'Questões reprovadas pela validação (não inseridas no banco, mas listadas aqui).',
    '',
    '| ano | número | idioma | motivos |',
    '|---|---|---|---|',
    ...lines.invalidas,
    '',
  ].join('\n'));

  writeFileSync(resolve(REPORTS_DIR, 'divergencias.md'), [
    '# Divergências de gabarito (INEP vs enem.dev)',
    '',
    'Fonte oficial: página "Provas e Gabaritos" do INEP. O gabarito da fonte A nunca é alterado.',
    '',
    '| ano | número | idioma | fonte A | oficial | motivo |',
    '|---|---|---|---|---|---|',
    ...lines.divergencias,
    '',
  ].join('\n'));

  writeFileSync(resolve(REPORTS_DIR, 'alternativas_imagem.md'), [
    '# Alternativas compostas por imagem',
    '',
    'A Fonte A preenche `text = null` e `file` com uma URL. O texto simples gravado na alternativa é essa URL real (não inventada).',
    '',
    '| ano | número | idioma | letra | URL original |',
    '|---|---|---|---|---|',
    ...lines.alternativasImagem,
    '',
  ].join('\n'));

  writeFileSync(resolve(REPORTS_DIR, 'ingestao.md'), [
    '# Relatório de ingestão ENEM',
    '',
    '| ano | esperado (detalhe da prova) | obtido | inseridos | já existiam | inválidos | anuladas (oficial) | com gabarito oficial | verificados | divergências | cache | fonte oficial |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...reports.map((report) =>
      `| ${report.year} | ${report.expected} | ${report.fetched} | ${report.inserted} | ${report.skipped} | ` +
      `${report.invalid} | ${report.anuladas} | ${report.checked} | ${report.verified} | ${report.divergences} | ` +
      `${report.cached ? 'reaproveitado' : 'novo'} | ${report.officialSource ?? 'pendente'} |`,
    ),
    '',
    'Nota: o número "esperado" vem de `GET /exams/{year}` (Fonte A). A fonte não informa dia; `day` fica NULL.',
    '',
  ].join('\n'));
}

async function main(): Promise<void> {
  mkdirSync(REPORTS_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  const lines = {
    invalidas: [] as string[],
    divergencias: [] as string[],
    alternativasImagem: [] as string[],
  };
  const reports: YearReport[] = [];
  for (const year of YEARS) reports.push(await ingestYear(db, year, lines));

  const totals = db.prepare('select count(*) as n from questions').get() as { n: number };
  db.close();

  writeReports(reports, lines);
  for (const report of reports) {
    console.log(
      `${report.year}: esperado=${report.expected} obtido=${report.fetched} ` +
        `inseridos=${report.inserted} ja_existiam=${report.skipped} invalidos=${report.invalid} ` +
        `verificados=${report.verified}/${report.checked} divergencias=${report.divergences}`,
    );
  }
  console.log(`Total de questões no banco: ${totals.n}`);
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (invokedDirectly) {
  await main();
}
