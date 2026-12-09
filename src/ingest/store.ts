import type Database from 'better-sqlite3';
import {
  extractImageUrls,
  statementMarkdown,
  statementToHtml,
  statementToText,
} from './normalize.js';
import type { Letter, SourceQuestion } from './types.js';

/**
 * Resumo do estado confirmado de uma questão importada.
 *
 * O checkpoint antigo gravava apenas `ok`, sem dizer se o gabarito havia sido
 * verificado, qual era a resposta ou de onde veio o gabarito. Com isso, uma
 * reimportação que descobria o gabarito oficial era ignorada. Passamos a gravar
 * o resumo completo e só pulamos uma questão quando ele é equivalente.
 */
export interface CheckpointSummary {
  verified: boolean;
  status: 'ok' | 'anulada';
  answer: Letter | null;
  /** Origem da questão: enem.dev, inep, fuvest, ... */
  source: string;
  /** URL do gabarito oficial usado na verificação (quando houver). */
  officialSource?: string | null;
  /** Hash do gabarito oficial usado na verificação (quando houver). */
  gabaritoHash?: string | null;
}

/** String antiga (`ok`) ainda é aceita na leitura, mas é tratada como desatualizada. */
export type CheckpointValue = CheckpointSummary | string;

function serializeCheckpoint(value: CheckpointValue): string {
  if (typeof value === 'string') return value;
  const { verified, status, answer, source, officialSource = null, gabaritoHash = null } = value;
  // Ordem fixa das chaves: a decisão de pular é feita comparando esta string.
  return JSON.stringify({ answer, gabaritoHash, officialSource, source, status, verified });
}

export function ensureExam(
  db: Database.Database,
  year: number,
  source = 'enem.dev',
  sourceUrl: string | null = source === 'enem.dev' ? `https://api.enem.dev/v1/exams/${year}` : null,
): number {
  // O UNIQUE(year, day, source) do SQLite não cobre `day is null`: NULL é distinto
  // de NULL em índice único. Por isso a busca e a inserção precisam ser
  // serializadas (BEGIN IMMEDIATE) e filtradas também pela fonte.
  const find = db.prepare(
    'select id from exams where year = ? and day is null and source = ? order by id asc limit 1',
  );
  const insert = db.prepare(
    'insert into exams (year, day, source, source_url) values (?, null, ?, ?)',
  );
  return db.transaction(() => {
    const existing = find.get(year, source) as { id: number } | undefined;
    if (existing) return existing.id; // preserva o ID já existente
    insert.run(year, source, sourceUrl);
    const created = find.get(year, source) as { id: number } | undefined;
    if (!created) throw new Error(`Não foi possível obter exam_id de ${year} (${source})`);
    return created.id;
  }).immediate();
}

/**
 * Verifica a existência do checkpoint. Com `expected`, só considera equivalente
 * um resumo idêntico (incluindo verified/status/answer/fonte/hash do gabarito).
 * Sem `expected`, mantém a semântica legada de "existe checkpoint" para callers
 * que ainda não fornecem o resumo.
 */
export function hasCheckpoint(
  db: Database.Database,
  key: string,
  expected?: CheckpointValue,
): boolean {
  const row = db.prepare('select value from ingest_state where key = ?').get(key) as
    | { value: string | null }
    | undefined;
  if (!row) return false;
  if (expected === undefined) return true;
  return row.value === serializeCheckpoint(expected);
}

export function markCheckpoint(
  db: Database.Database,
  key: string,
  value: CheckpointValue = 'ok',
): void {
  db.prepare(
    'insert into ingest_state (key, value, updated_at) values (?, ?, ?) ' +
      'on conflict(key) do update set value = excluded.value, updated_at = excluded.updated_at',
  ).run(key, serializeCheckpoint(value), new Date().toISOString());
}

export function hasCurrentQuestionCheckpoint(
  db: Database.Database,
  key: string,
  questionId: number,
  expected: CheckpointSummary,
  alternativeCount: number,
): boolean {
  if (!hasCheckpoint(db, key, expected)) return false;
  const state = db.prepare(`
    select q.answer, q.status, q.answer_verified,
      (select count(*) from alternatives a where a.question_id = q.id) as alternative_count,
      (select count(*) from alternatives a where a.question_id = q.id and a.is_correct = 1) as correct_count,
      (select letter from alternatives a where a.question_id = q.id and a.is_correct = 1 limit 1) as correct_letter
    from questions q where q.id = ?
  `).get(questionId) as {
    answer: Letter | null;
    status: string;
    answer_verified: number;
    alternative_count: number;
    correct_count: number;
    correct_letter: Letter | null;
  } | undefined;
  return state !== undefined &&
    state.answer === expected.answer &&
    state.status === expected.status &&
    Boolean(state.answer_verified) === expected.verified &&
    state.alternative_count >= alternativeCount &&
    state.correct_count === (expected.answer === null ? 0 : 1) &&
    state.correct_letter === expected.answer;
}

export function mapDiscipline(discipline: string | null): string {
  const mapping: Record<string, string> = {
    linguagens: 'linguagens',
    'ciencias-humanas': 'humanas',
    'ciencias-natureza': 'natureza',
    matematica: 'matematica',
    // A Fuvest tem questões legitimamente classificadas como 'indefinida';
    // o CHECK de questions aceita esse valor (ver src/db/schema.ts).
    indefinida: 'indefinida',
  };
  const area = discipline ? mapping[discipline] : undefined;
  if (!area) throw new Error(`Área da fonte não mapeada: ${String(discipline)}`);
  return area;
}

export function questionKey(question: SourceQuestion): string {
  return `${question.year}:${question.index}:${question.language ?? ''}`;
}

export function findQuestionId(
  db: Database.Database,
  examId: number,
  number: number,
  languageKey: string,
): number | undefined {
  const row = db
    .prepare('select id from questions where exam_id = ? and number = ? and language_key = ?')
    .get(examId, number, languageKey) as { id: number } | undefined;
  return row?.id;
}

export interface StoreAlternativesOptions {
  /** Quando informada, `is_correct` é derivado do gabarito, não da flag da fonte. */
  answer?: Letter | null;
  /** Apaga alternativas fora do lote (obsoletas) antes de gravar. */
  replace?: boolean;
  preserveText?: boolean;
}

export function storeAlternatives(
  db: Database.Database,
  questionId: number,
  alternatives: SourceQuestion['alternatives'],
  options: StoreAlternativesOptions = {},
): void {
  const { answer, replace = false, preserveText = false } = options;
  const upsert = db.prepare(`
    insert into alternatives (question_id, letter, text, is_correct)
    values (?, ?, ?, ?)
    on conflict(question_id, letter) do update set
      text = case when ? then alternatives.text else excluded.text end,
      is_correct = excluded.is_correct
  `);
  // Chamado dentro de storeQuestion, este bloco vira um SAVEPOINT; chamado
  // sozinho, é uma transação comum. Nunca deixa um subconjunto de alternativas.
  db.transaction(() => {
    for (const alternative of alternatives) {
      // Preserva a URL real do arquivo como texto simples quando a alternativa é uma imagem.
      const isCorrect =
        answer === undefined
          ? alternative.isCorrect
          : answer !== null && answer === alternative.letter;
      upsert.run(
        questionId,
        alternative.letter,
        alternative.text?.trim() ? alternative.text : alternative.file ?? alternative.text ?? '',
        isCorrect ? 1 : 0,
        preserveText ? 1 : 0,
      );
    }
    if (replace) {
      const letters = alternatives.map((alternative) => alternative.letter);
      if (letters.length === 0) {
        db.prepare('delete from alternatives where question_id = ?').run(questionId);
      } else {
        const placeholders = letters.map(() => '?').join(', ');
        db.prepare(
          `delete from alternatives where question_id = ? and letter not in (${placeholders})`,
        ).run(questionId, ...letters);
      }
    }
  })();
}

export function storeQuestion(
  db: Database.Database,
  examId: number,
  question: SourceQuestion,
  verified: boolean,
  status: 'ok' | 'anulada' = 'ok',
  source = 'enem.dev',
  checkpoint?: CheckpointValue,
  preserveContent = false,
): void {
  const languageKey = question.language ?? '';
  const externalId = source === 'inep' ? `inep:${questionKey(question)}` : questionKey(question);
  const checkpointKey = source === 'enem.dev' || source === 'inep'
    ? `question:${externalId}`
    : `question:${source}:${externalId}`;
  const area = mapDiscipline(question.discipline);
  const markdown = statementMarkdown(question);
  const html = statementToHtml(markdown);
  const text = statementToText(markdown);
  const hasImage = Number(extractImageUrls(html).length > 0 || question.files.length > 0 ||
    question.alternatives.some((alternative) => alternative.file !== null));
  const answer = status === 'anulada' ? null : question.correctAlternative;
  const checkpointValue: CheckpointValue = checkpoint ?? {
    verified,
    status,
    answer,
    source,
    officialSource: null,
    gabaritoHash: null,
  };
  if (typeof checkpointValue !== 'string' && (
    checkpointValue.answer !== answer ||
    checkpointValue.status !== status ||
    checkpointValue.verified !== verified ||
    checkpointValue.source !== source
  )) {
    throw new Error('Checkpoint incompatível com a questão importada');
  }

  // Questão + alternativas + checkpoint são gravados em uma única transação.
  // Se qualquer etapa falhar, o estado anterior (inclusive o checkpoint) volta
  // intacto e a reexecução pode retomar sem resíduos.
  db.transaction(() => {
    const exam = db.prepare('select source, year from exams where id = ?').get(examId) as
      | { source: string; year: number }
      | undefined;
    if (exam?.source !== source || exam.year !== question.year) {
      throw new Error(`Prova ${examId} incompatível com a fonte ${source} e o ano ${question.year}`);
    }
    const byExternalId = db
      .prepare('select id from questions where source = ? and external_id = ?')
      .get(source, externalId) as { id: number } | undefined;
    const existingId = byExternalId?.id ?? findQuestionId(db, examId, question.index, languageKey);
    let questionId: number;

    if (existingId === undefined) {
      const result = db.prepare(`
        insert into questions
          (external_id, source, exam_id, number, area, subject, topic, language, language_key,
           statement_html, statement_text, answer, status, has_image, answer_verified)
        values (?, ?, ?, ?, ?, null, null, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        externalId,
        source,
        examId,
        question.index,
        area,
        languageKey,
        languageKey,
        html,
        text,
        answer,
        status,
        hasImage,
        verified ? 1 : 0,
      );
      questionId = Number(result.lastInsertRowid);
    } else if (preserveContent) {
      questionId = existingId;
      db.prepare('update questions set answer = ?, status = ?, answer_verified = ? where id = ?')
        .run(answer, status, verified ? 1 : 0, questionId);
    } else {
      // Preserva o ID: a reimportação corrige o registro existente em vez de
      // inserir uma nova linha (o antigo `insert or ignore` mantinha answer='A').
      questionId = existingId;
      db.prepare(`
        update questions set
          external_id = ?, exam_id = ?, area = ?, language = ?, language_key = ?,
          statement_html = ?, statement_text = ?, answer = ?, status = ?,
          has_image = ?, answer_verified = ?
        where id = ?
      `).run(
        externalId,
        examId,
        area,
        languageKey,
        languageKey,
        html,
        text,
        answer,
        status,
        hasImage,
        verified ? 1 : 0,
        questionId,
      );
    }

    // Atualiza as marcações antigas sem substituir recortes e textos revisados.
    if (preserveContent && existingId !== undefined) {
      db.prepare('update alternatives set is_correct = coalesce(letter = ?, 0) where question_id = ?')
        .run(answer, questionId);
      storeAlternatives(db, questionId, question.alternatives, { answer, preserveText: true });
    } else {
      storeAlternatives(db, questionId, question.alternatives, { answer, replace: true });
    }
    if (answer !== null && !db.prepare(
      'select 1 from alternatives where question_id = ? and letter = ? and is_correct = 1',
    ).get(questionId, answer)) {
      throw new Error(`Gabarito ${answer} sem alternativa na questão ${questionId}`);
    }
    // Última escrita da transação: checkpoint nunca precede o commit efetivo.
    markCheckpoint(db, checkpointKey, checkpointValue);
  }).immediate();
}
