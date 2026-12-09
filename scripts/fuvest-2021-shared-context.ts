import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import Database from 'better-sqlite3';

export type SharedContextKind = 'texto' | 'imagem' | 'tabela' | 'misto';

export interface Fuvest2021GroupSpec {
  slug: string;
  title: string;
  kind: SharedContextKind;
  numberStart: number;
  numberEnd: number;
  /** Trecho que inicia o enunciado proprio da questao que guarda o material. */
  promptMarker: string | null;
}

/**
 * Grupos confirmados no OCR/caderno oficial da Fuvest 2021 (prova 110).
 * O marcador separa o material compartilhado do enunciado da questao-base.
 */
export const FUVEST_2021_GROUPS: Fuvest2021GroupSpec[] = [
  {
    slug: 'fuvest-2021-q56-58',
    title: 'TEXTO PARA AS QUESTÕES DE 56 A 58',
    kind: 'texto',
    numberStart: 56,
    numberEnd: 58,
    promptMarker: 'Conforme o texto, um critério',
  },
  {
    slug: 'fuvest-2021-q59-60',
    title: 'TEXTO PARA AS QUESTÕES 59 E 60',
    kind: 'texto',
    numberStart: 59,
    numberEnd: 60,
    promptMarker: 'Conforme o texto, um aspecto',
  },
  {
    slug: 'fuvest-2021-q63-65',
    title: 'TEXTO PARA AS QUESTÕES 63 A 65',
    kind: 'texto',
    numberStart: 63,
    numberEnd: 65,
    promptMarker: 'As vírgulas em',
  },
  {
    slug: 'fuvest-2021-q68-69',
    title: 'TEXTO PARA AS QUESTÕES 68 E 69',
    kind: 'texto',
    numberStart: 68,
    numberEnd: 69,
    promptMarker: 'Ao substituir a pessoa verbal',
  },
  {
    slug: 'fuvest-2021-q72-74',
    title: 'TEXTO PARA AS QUESTÕES 72 A 74',
    kind: 'texto',
    numberStart: 72,
    numberEnd: 74,
    promptMarker: 'Sem prejuízo de sentido',
  },
  {
    slug: 'fuvest-2021-q78-80',
    title: 'TEXTO PARA AS QUESTÕES 78 A 80',
    kind: 'texto',
    numberStart: 78,
    numberEnd: 80,
    promptMarker: 'Os últimos quatro versos',
  },
  {
    slug: 'fuvest-2021-q83-84',
    title: 'ENUNCIADOS PARA AS QUESTÕES 83 E 84',
    kind: 'misto',
    numberStart: 83,
    numberEnd: 84,
    // O material inclui tabela e esquema quimico; nao ha questoes 83/84 no banco.
    promptMarker: null,
  },
];

interface QuestionRow {
  id: number;
  number: number;
  statement_text: string;
  statement_html: string;
}

export interface ExtractedSharedContext {
  statementText: string;
  statementHtml: string;
}

export interface AppliedGroup {
  slug: string;
  contextId: number;
  holderId: number;
  holderNumber: number;
  dependentIds: number[];
  dependentNumbers: number[];
  missingNumbers: number[];
}

export interface SkippedGroup {
  slug: string;
  reason: string;
}

export interface ApplyReport {
  examId: number;
  groups: AppliedGroup[];
  skipped: SkippedGroup[];
}

function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function stripGroupTitleFromText(text: string, title: string): string {
  const normalized = text.trim();
  if (!normalized.startsWith(title)) return normalized;
  return normalized.slice(title.length).replace(/^\s*\n+/, '').trim();
}

function stripGroupTitleFromHtml(html: string, title: string): string {
  const normalized = html.trim();
  if (!normalized.startsWith('<p>')) return normalized;
  const firstEnd = normalized.indexOf('</p>');
  if (firstEnd < 0) return normalized;
  const firstParagraph = normalized.slice(0, firstEnd + 4);
  if (plainText(firstParagraph) === plainText(title)) {
    return normalized.slice(firstEnd + 4).trim();
  }
  return normalized;
}

/**
 * Separa o material compartilhado do enunciado proprio da questao-base.
 * Nao reescreve o texto: apenas corta no marcador oficial e remove o titulo
 * do grupo, que passa a ser exposto em `sharedContext.title`.
 */
export function extractSharedContext(
  statementText: string,
  statementHtml: string,
  spec: Fuvest2021GroupSpec,
): ExtractedSharedContext {
  if (spec.promptMarker === null) {
    throw new Error(`Grupo ${spec.slug} nao tem marcador de enunciado; extracao nao suportada`);
  }

  const textIndex = statementText.indexOf(spec.promptMarker);
  if (textIndex < 0) {
    throw new Error(`Marcador textual nao encontrado em ${spec.slug}: ${spec.promptMarker}`);
  }
  const htmlIndex = statementHtml.indexOf(spec.promptMarker);
  if (htmlIndex < 0) {
    throw new Error(`Marcador HTML nao encontrado em ${spec.slug}: ${spec.promptMarker}`);
  }
  const paragraphStart = statementHtml.lastIndexOf('<p>', htmlIndex);
  if (paragraphStart < 0) {
    throw new Error(`Paragrafo do marcador nao encontrado em ${spec.slug}`);
  }

  const contextText = stripGroupTitleFromText(
    statementText.slice(0, textIndex),
    spec.title,
  );
  const contextHtml = stripGroupTitleFromHtml(
    statementHtml.slice(0, paragraphStart),
    spec.title,
  );

  if (!contextText || !contextHtml) {
    throw new Error(`Contexto vazio em ${spec.slug}`);
  }

  return { statementText: contextText, statementHtml: contextHtml };
}

function groupQuestions(
  db: Database.Database,
  examId: number,
  spec: Fuvest2021GroupSpec,
): QuestionRow[] {
  return db
    .prepare(
      'select id, number, statement_text, statement_html from questions ' +
        'where exam_id = ? and number between ? and ? order by number',
    )
    .all(examId, spec.numberStart, spec.numberEnd) as QuestionRow[];
}

function missingNumbers(spec: Fuvest2021GroupSpec, rows: QuestionRow[]): number[] {
  const present = new Set(rows.map((row) => row.number));
  const missing: number[] = [];
  for (let number = spec.numberStart; number <= spec.numberEnd; number += 1) {
    if (!present.has(number)) missing.push(number);
  }
  return missing;
}

export function applyFuvest2021SharedContexts(
  db: Database.Database,
  examId: number,
): ApplyReport {
  const groups: AppliedGroup[] = [];
  const skipped: SkippedGroup[] = [];

  const upsertContext = db.prepare(`
    insert into shared_contexts
      (exam_id, slug, kind, title, statement_html, statement_text, number_start, number_end)
    values (?, ?, ?, ?, ?, ?, ?, ?)
    on conflict(exam_id, slug) do update set
      kind = excluded.kind,
      title = excluded.title,
      statement_html = excluded.statement_html,
      statement_text = excluded.statement_text,
      number_start = excluded.number_start,
      number_end = excluded.number_end
  `);
  const findContext = db.prepare(
    'select id from shared_contexts where exam_id = ? and slug = ?',
  );
  const upsertLink = db.prepare(`
    insert into question_shared_contexts (question_id, context_id, role)
    values (?, ?, ?)
    on conflict(question_id, context_id) do update set role = excluded.role
  `);

  for (const spec of FUVEST_2021_GROUPS) {
    const marker = spec.promptMarker;
    if (marker === null) {
      skipped.push({
        slug: spec.slug,
        reason: 'material sem marcador textual seguro (tabela/esquema) e sem questão no banco',
      });
      continue;
    }
    const rows = groupQuestions(db, examId, spec);
    const holder = rows.filter((row) => row.statement_text.includes(marker));
    if (holder.length === 0) {
      const reason =
        rows.length === 0
          ? 'nenhuma questão do grupo existe no banco'
          : 'nenhuma questão do grupo contém o marcador do enunciado';
      skipped.push({ slug: spec.slug, reason });
      continue;
    }
    if (holder.length > 1) {
      throw new Error(
        `Grupo ${spec.slug} tem mais de uma questão com o material: ` +
          holder.map((row) => row.id).join(', '),
      );
    }

    const holderRow = holder[0]!;
    const dependents = rows.filter((row) => row.id !== holderRow.id);
    const extracted = extractSharedContext(
      holderRow.statement_text,
      holderRow.statement_html,
      spec,
    );

    upsertContext.run(
      examId,
      spec.slug,
      spec.kind,
      spec.title,
      extracted.statementHtml,
      extracted.statementText,
      spec.numberStart,
      spec.numberEnd,
    );
    const context = findContext.get(examId, spec.slug) as { id: number } | undefined;
    if (!context) throw new Error(`Contexto ${spec.slug} nao encontrado apos upsert`);

    upsertLink.run(holderRow.id, context.id, 'holder');
    for (const dependent of dependents) {
      upsertLink.run(dependent.id, context.id, 'dependent');
    }

    const desiredIds = [holderRow.id, ...dependents.map((row) => row.id)];
    const placeholders = desiredIds.map(() => '?').join(', ');
    db.prepare(
      `delete from question_shared_contexts where context_id = ? ` +
        `and question_id not in (${placeholders})`,
    ).run(context.id, ...desiredIds);

    groups.push({
      slug: spec.slug,
      contextId: context.id,
      holderId: holderRow.id,
      holderNumber: holderRow.number,
      dependentIds: dependents.map((row) => row.id),
      dependentNumbers: dependents.map((row) => row.number),
      missingNumbers: missingNumbers(spec, rows),
    });
  }

  return { examId, groups, skipped };
}

function main(): void {
  const args = process.argv.slice(2);
  const dbFlag = args.indexOf('--db');
  const dbArg = dbFlag >= 0 ? args[dbFlag + 1] : undefined;
  const dbPath = dbArg
    ? resolve(process.cwd(), dbArg)
    : process.env.DB_PATH
      ? resolve(process.cwd(), process.env.DB_PATH)
      : resolve(process.cwd(), 'data', 'enem.db');
  const dryRun = args.includes('--dry-run');

  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 30000');

  const exam = db
    .prepare("select id from exams where source = 'fuvest' and year = 2021 and day = 1")
    .get() as { id: number } | undefined;
  if (!exam) {
    db.close();
    throw new Error('Prova da Fuvest 2021 dia 1 nao encontrada no banco');
  }

  db.exec('BEGIN');
  try {
    const report = applyFuvest2021SharedContexts(db, exam.id);
    db.exec(dryRun ? 'ROLLBACK' : 'COMMIT');

    console.log(`Banco: ${dbPath}${dryRun ? ' (dry-run, rollback)' : ''}`);
    console.log(`Prova: ${report.examId}`);
    for (const group of report.groups) {
      console.log(
        `- ${group.slug}: contexto ${group.contextId}; base q${group.holderNumber} ` +
          `(id ${group.holderId}); dependentes ` +
          `${group.dependentNumbers.length ? group.dependentNumbers.map((n) => `q${n}`).join(', ') : 'nenhuma'}` +
          `${group.missingNumbers.length ? `; ausentes ${group.missingNumbers.map((n) => `q${n}`).join(', ')}` : ''}`,
      );
    }
    for (const group of report.skipped) {
      console.log(`- ${group.slug}: ignorado (${group.reason})`);
    }
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  } finally {
    db.close();
  }
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (invokedDirectly) {
  main();
}
