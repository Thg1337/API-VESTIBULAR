import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { describe, expect, it } from 'vitest';
import { parseGabaritoText } from '../src/ingest/gabarito.js';
import {
  extractImageUrls,
  rewriteImageTag,
  statementToHtml,
  statementToText,
} from '../src/ingest/normalize.js';
import {
  ensureExam,
  findQuestionId,
  hasCheckpoint,
  hasCurrentQuestionCheckpoint,
  markCheckpoint,
  storeAlternatives,
  storeQuestion,
} from '../src/ingest/store.js';
import type { Letter, SourceQuestion } from '../src/ingest/types.js';
import { validateQuestion } from '../src/ingest/validate.js';

function syntheticQuestion(overrides: Partial<SourceQuestion> = {}): SourceQuestion {
  const letters: Letter[] = ['A', 'B', 'C', 'D', 'E'];
  return {
    title: 'Questão sintética',
    index: 1,
    discipline: 'linguagens',
    language: null,
    year: 2099,
    context: '**Enunciado sintético** com ![](https://example.test/imagem.png)',
    files: ['https://example.test/imagem.png'],
    correctAlternative: 'B',
    alternativesIntroduction: null,
    alternatives: letters.map((letter) => ({
      letter,
      text: `Alternativa sintética ${letter}`,
      file: null,
      isCorrect: letter === 'B',
    })),
    ...overrides,
  };
}

function freshDatabase(path = ':memory:'): Database.Database {
  const sqlite = new Database(path);
  sqlite.pragma('foreign_keys = ON');
  migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
  return sqlite;
}

describe('validação de questão (fixtures sintéticas)', () => {
  it('aceita uma questão bem formada', () => {
    expect(validateQuestion(syntheticQuestion())).toEqual({ ok: true, reasons: [] });
  });

  it('aceita a área indefinida no lote da Fuvest', () => {
    const sqlite = freshDatabase();
    const examId = ensureExam(sqlite, 2099, 'fuvest');
    const question = syntheticQuestion({ discipline: 'indefinida' });
    expect(validateQuestion(question).ok).toBe(true);
    storeQuestion(sqlite, examId, question, false, 'ok', 'fuvest');
    expect(sqlite.prepare('select area from questions').pluck().get()).toBe('indefinida');
    sqlite.close();
  });

  it('aceita alternativa-imagem (texto nulo com URL em file) e rejeita alternativa totalmente vazia', () => {
    const withFile = syntheticQuestion({
      alternatives: syntheticQuestion().alternatives.map((alternative) => ({
        ...alternative,
        text: null,
        file: 'https://example.test/alternativa.png',
      })),
    });
    expect(validateQuestion(withFile).ok).toBe(true);

    const empty = syntheticQuestion({
      alternatives: syntheticQuestion().alternatives.map((alternative) => ({
        ...alternative,
        text: null,
      })),
    });
    expect(validateQuestion(empty).ok).toBe(false);
  });

  it('rejeita área desconhecida da fonte em vez de assumir linguagens', () => {
    const unknown = validateQuestion(syntheticQuestion({ discipline: 'educacao-fisica' }));
    expect(unknown.ok).toBe(false);
    expect(unknown.reasons.some((reason) => reason.includes('área da fonte'))).toBe(true);
  });

  it('usa alternativesIntroduction quando context está vazio', () => {
    const onlyIntro = syntheticQuestion({
      context: null,
      alternativesIntroduction: 'Enunciado sintético na introdução das alternativas',
    });
    expect(validateQuestion(onlyIntro).ok).toBe(true);
  });

  it('rejeita enunciado vazio, alternativa repetida, duas corretas e gabarito divergente', () => {
    const empty = validateQuestion(syntheticQuestion({ context: '   ' }));
    expect(empty.ok).toBe(false);
    expect(empty.reasons).toContain('enunciado vazio');

    const duplicated = validateQuestion(
      syntheticQuestion({
        alternatives: syntheticQuestion().alternatives.map((alternative, index) =>
          index === 1 ? { ...alternative, letter: 'A' } : alternative,
        ),
      }),
    );
    expect(duplicated.ok).toBe(false);

    const twoCorrect = validateQuestion(
      syntheticQuestion({
        alternatives: syntheticQuestion().alternatives.map((alternative, index) =>
          index === 0 ? { ...alternative, isCorrect: true } : alternative,
        ),
      }),
    );
    expect(twoCorrect.ok).toBe(false);
    expect(twoCorrect.reasons.some((reason) => reason.includes('alternativa correta'))).toBe(true);

    const mismatch = validateQuestion(syntheticQuestion({ correctAlternative: 'E' }));
    expect(mismatch.ok).toBe(false);
    expect(mismatch.reasons.some((reason) => reason.includes('diverge'))).toBe(true);
  });

  it('aceita questão anulada sem gabarito e rejeita anulada com alternativa correta', () => {
    const annulled = syntheticQuestion({
      correctAlternative: null,
      alternatives: syntheticQuestion().alternatives.map((alternative) => ({
        ...alternative,
        isCorrect: false,
      })),
    });
    expect(validateQuestion(annulled, { annulled: true })).toEqual({ ok: true, reasons: [] });

    const withCorrect = syntheticQuestion({
      correctAlternative: null,
    });
    const invalid = validateQuestion(withCorrect, { annulled: true });
    expect(invalid.ok).toBe(false);
    expect(invalid.reasons.some((reason) => reason.includes('anulada'))).toBe(true);
  });
});

describe('sanitização e reescrita de HTML', () => {
  it('converte Markdown e remove script, atributos on* e javascript:', () => {
    const html = statementToHtml(
      '<script>alert(1)</script><p onclick="alert(2)">Texto</p>' +
        '<img src="javascript:alert(3)">\n\n**Negrito sintético**',
    );
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onclick');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('<strong>Negrito sintético</strong>');
  });

  it('extrai e reescreve a URL de uma tag <img>', () => {
    const html = statementToHtml('![](https://example.test/antigo.png)');
    const urls = extractImageUrls(html);
    expect(urls).toEqual(['https://example.test/antigo.png']);
    const rewritten = rewriteImageTag(
      html,
      'https://example.test/antigo.png',
      'https://cdn.example.test/novo.webp',
      'texto alternativo',
    );
    expect(rewritten).toContain('https://cdn.example.test/novo.webp');
    expect(rewritten).toContain('alt="texto alternativo"');
    expect(rewritten).not.toContain('antigo.png');
  });

  it('produz texto puro sem sintaxe Markdown', () => {
    expect(statementToText('**Enunciado** ![](https://example.test/a.png)')).toBe('Enunciado');
  });
});

describe('parser de gabarito oficial (fixture sintética)', () => {
  it('separa inglês/espanhol nas questões 1-5 e lê as demais', () => {
    const text = 'QUESTÃO GABARITO INGLÊS ESPANHOL 1 B A 2 D E 3 A C 4 E B 5 C D ' +
      '46 C 47 D 48 A';
    const official = parseGabaritoText(text, 'https://example.test/gabarito.pdf');
    expect(official.byLanguage.ingles.get(1)).toBe('B');
    expect(official.byLanguage.espanhol.get(1)).toBe('A');
    expect(official.byLanguage.ingles.get(5)).toBe('C');
    expect(official.byNumber.get(46)).toBe('C');
    expect(official.byNumber.get(48)).toBe('A');
  });

  it('lida com números quebrados e questão anulada do PDF oficial', () => {
    const official = parseGabaritoText('12 1 C 12 2 D 177 Anulado', 'https://example.test/g.pdf');
    expect(official.byNumber.get(121)).toBe('C');
    expect(official.byNumber.get(122)).toBe('D');
    expect(official.anuladas.has(177)).toBe(true);
    expect(official.byNumber.has(177)).toBe(false);
  });
});

describe('idempotência de gravação', () => {
  it('segmenta provas sem dia pela fonte e preserva seus IDs', () => {
    const sqlite = freshDatabase();
    const first = ensureExam(sqlite, 2099);
    const second = ensureExam(sqlite, 2099, 'inep', 'https://example.test/inep');
    expect(second).not.toBe(first);
    expect(ensureExam(sqlite, 2099)).toBe(first);
    expect(ensureExam(sqlite, 2099, 'inep')).toBe(second);
    storeQuestion(sqlite, first, syntheticQuestion({ correctAlternative: 'A' }), true);
    storeQuestion(sqlite, second, syntheticQuestion(), true, 'ok', 'inep');
    expect(findQuestionId(sqlite, first, 1, '')).not.toBe(findQuestionId(sqlite, second, 1, ''));
    expect(() => storeQuestion(sqlite, first, syntheticQuestion(), true, 'ok', 'inep'))
      .toThrow('incompatível');
    sqlite.close();
  });

  it('retoma um checkpoint antigo e atualiza A para B apenas se todas as escritas passarem', () => {
    const sqlite = freshDatabase();
    const examId = ensureExam(sqlite, 2099);
    const key = 'question:2099:1:';
    const checkpoint = { answer: 'B', status: 'ok', verified: true, source: 'enem.dev' } as const;
    storeQuestion(sqlite, examId, syntheticQuestion({ correctAlternative: 'A' }), false);
    markCheckpoint(sqlite, key);
    expect(hasCheckpoint(sqlite, key, checkpoint)).toBe(false);
    const state = () => ({
      question: sqlite.prepare('select id, answer, status, answer_verified from questions').get(),
      correct: sqlite.prepare('select letter from alternatives where is_correct = 1').pluck().get(),
    });
    const before = state();
    sqlite.exec(`create trigger reject_checkpoint before update on ingest_state
      begin select raise(abort, 'checkpoint bloqueado'); end`);
    expect(() => storeQuestion(sqlite, examId, syntheticQuestion(), true, 'ok', 'enem.dev', checkpoint, true))
      .toThrow('checkpoint bloqueado');
    expect(state()).toEqual(before);
    expect(hasCheckpoint(sqlite, key, 'ok')).toBe(true);
    sqlite.exec('drop trigger reject_checkpoint');
    storeQuestion(sqlite, examId, syntheticQuestion(), true, 'ok', 'enem.dev', checkpoint, true);
    expect(state()).toEqual({
      question: { id: findQuestionId(sqlite, examId, 1, ''), answer: 'B', status: 'ok', answer_verified: 1 },
      correct: 'B',
    });
    expect(hasCheckpoint(sqlite, key, checkpoint)).toBe(true);
    sqlite.close();
  });

  it('revalida alternativas se o checkpoint coincidir mas as marcações ou letras divergirem', () => {
    const sqlite = freshDatabase();
    const examId = ensureExam(sqlite, 2099);
    const key = 'question:2099:1:';
    const checkpoint = { answer: 'B', status: 'ok', verified: true, source: 'enem.dev' } as const;
    storeQuestion(sqlite, examId, syntheticQuestion(), true, 'ok', 'enem.dev', checkpoint);
    const questionId = findQuestionId(sqlite, examId, 1, '')!;
    expect(hasCurrentQuestionCheckpoint(sqlite, key, questionId, checkpoint, 5)).toBe(true);

    sqlite.exec("update alternatives set is_correct = letter = 'A'; delete from alternatives where letter = 'E'");
    sqlite.exec("update alternatives set text = 'Texto revisado' where letter = 'C'");
    expect(hasCurrentQuestionCheckpoint(sqlite, key, questionId, checkpoint, 5)).toBe(false);

    storeQuestion(sqlite, examId, syntheticQuestion(), true, 'ok', 'enem.dev', checkpoint, true);
    expect(hasCurrentQuestionCheckpoint(sqlite, key, questionId, checkpoint, 5)).toBe(true);
    expect(sqlite.prepare("select text from alternatives where letter = 'C'").pluck().get())
      .toBe('Texto revisado');
    sqlite.close();
  });

  it('retoma pelo comando de ingestão quando o cache traz um gabarito oficial para um checkpoint antigo', () => {
    const scratch = resolve('data/tmp');
    mkdirSync(scratch, { recursive: true });
    const work = mkdtempSync(join(scratch, 'ingest-test-'));
    const dbPath = join(work, 'data', 'enem.db');
    const question = syntheticQuestion();
    const key = 'question:2099:1:';
    const sourceUrl = 'https://example.test/gabarito-dia-1.pdf + https://example.test/gabarito-dia-2.pdf';
    mkdirSync(join(work, 'data', 'cache'), { recursive: true });
    writeFileSync(join(work, 'data', 'cache', '2099.json.gz'), gzipSync(JSON.stringify({
      year: 2099,
      exam: { year: 2099 },
      questions: [question],
    })));
    const sqlite = freshDatabase(dbPath);
    try {
      const enem = ensureExam(sqlite, 2099);
      const fuvest = ensureExam(sqlite, 2099, 'fuvest');
      storeQuestion(sqlite, enem, syntheticQuestion({ correctAlternative: 'A' }), false);
      storeQuestion(sqlite, fuvest, syntheticQuestion({ discipline: 'indefinida' }), true, 'ok', 'fuvest');
      markCheckpoint(sqlite, key);
      markCheckpoint(sqlite, 'gabarito:2099', JSON.stringify({
        byNumber: [[1, 'B']],
        anuladas: [],
        byLanguage: { ingles: [], espanhol: [] },
        sourceUrl,
      }));

      const result = spawnSync(process.execPath, [
        resolve('node_modules/tsx/dist/cli.mjs'),
        resolve('src/ingest/ingest.ts'),
      ], {
        cwd: work,
        env: { ...process.env, DB_PATH: dbPath, INGEST_YEARS: '2099' },
        encoding: 'utf8',
        timeout: 8_000,
      });
      expect(result.status, result.stderr || result.error?.message).toBe(0);
      expect(sqlite.prepare('select answer, answer_verified from questions where exam_id = ?').get(enem))
        .toEqual({ answer: 'B', answer_verified: 1 });
      expect(sqlite.prepare('select area from questions where exam_id = ?').pluck().get(fuvest))
        .toBe('indefinida');
      const saved = sqlite.prepare('select value from ingest_state where key = ?').pluck().get(key);
      expect(JSON.parse(String(saved))).toMatchObject({ answer: 'B', verified: true, officialSource: sourceUrl });
    } finally {
      sqlite.close();
      rmSync(work, { recursive: true, force: true });
    }
  }, 10_000);
  it('reprocessar a mesma questão não duplica registros', () => {
    const sqlite = freshDatabase();
    const examId = ensureExam(sqlite, 2099);
    const question = syntheticQuestion();

    storeQuestion(sqlite, examId, question, true);
    storeQuestion(sqlite, examId, question, true);

    const questions = sqlite.prepare('select count(*) as n from questions').get() as { n: number };
    const alternatives = sqlite.prepare('select count(*) as n from alternatives').get() as { n: number };
    expect(questions.n).toBe(1);
    expect(alternatives.n).toBe(5);
    expect(hasCheckpoint(sqlite, 'question:2099:1:')).toBe(true);
    sqlite.close();
  });

  it('completa alternativas de uma questão já existente sem duplicar', () => {
    const sqlite = freshDatabase();
    const examId = ensureExam(sqlite, 2099);
    const question = syntheticQuestion();
    storeQuestion(sqlite, examId, question, true);
    sqlite.prepare('delete from alternatives').run();

    const questionId = findQuestionId(sqlite, examId, question.index, '');
    expect(questionId).toBeDefined();
    storeAlternatives(sqlite, questionId!, question.alternatives);

    const alternatives = sqlite.prepare('select count(*) as n from alternatives').get() as {
      n: number;
    };
    const correct = sqlite
      .prepare('select letter from alternatives where is_correct = 1')
      .all() as Array<{ letter: string }>;
    expect(alternatives.n).toBe(5);
    expect(correct).toEqual([{ letter: 'B' }]);
    sqlite.close();
  });

  it('mantém questões de idiomas diferentes com o mesmo número', () => {
    const sqlite = freshDatabase();
    const examId = ensureExam(sqlite, 2099);
    storeQuestion(sqlite, examId, syntheticQuestion({ language: 'ingles' }), true);
    storeQuestion(sqlite, examId, syntheticQuestion({ language: 'espanhol' }), true);
    const questions = sqlite.prepare('select count(*) as n from questions').get() as { n: number };
    expect(questions.n).toBe(2);
    sqlite.close();
  });
});

describe('garantias de unicidade e checkpoint por fonte', () => {
  it('ensureExam é idempotente e separa enem.dev de inep no mesmo ano', () => {
    const sqlite = freshDatabase();
    try {
      const enem = ensureExam(sqlite, 2099);
      expect(ensureExam(sqlite, 2099)).toBe(enem);
      expect(ensureExam(sqlite, 2099, 'enem.dev')).toBe(enem);

      const inep = ensureExam(sqlite, 2099, 'inep', 'https://example.test/inep');
      expect(inep).not.toBe(enem);
      expect(ensureExam(sqlite, 2099, 'inep')).toBe(inep);

      const exams = sqlite
        .prepare('select id, year, day, source from exams order by id')
        .all();
      expect(exams).toEqual([
        { id: enem, year: 2099, day: null, source: 'enem.dev' },
        { id: inep, year: 2099, day: null, source: 'inep' },
      ]);
    } finally {
      sqlite.close();
    }
  });

  it('duas conexões no mesmo arquivo não criam duas provas dia NULL para o mesmo ano/fonte', () => {
    const scratch = resolve('data/tmp');
    mkdirSync(scratch, { recursive: true });
    const work = mkdtempSync(join(scratch, 'ingest-ensure-exam-'));
    const dbPath = join(work, 'enem.db');
    const first = freshDatabase(dbPath);
    const second = new Database(dbPath);
    second.pragma('foreign_keys = ON');
    try {
      const created = ensureExam(first, 2099);
      // A segunda conexão insere com INSERT OR IGNORE e lê o ID já gravado.
      expect(ensureExam(second, 2099)).toBe(created);
      expect(ensureExam(first, 2099, 'inep')).not.toBe(created);

      const count = first
        .prepare("select count(*) as n from exams where year = 2099 and day is null and source = 'enem.dev'")
        .get() as { n: number };
      expect(count.n).toBe(1);

      // O índice único parcial rejeita uma inserção direta duplicada.
      expect(() =>
        second
          .prepare("insert into exams (year, day, source) values (2099, null, 'enem.dev')")
          .run(),
      ).toThrow(/UNIQUE constraint failed/);
    } finally {
      first.close();
      second.close();
      rmSync(work, { recursive: true, force: true });
    }
  });

  it('grava questões e checkpoints distintos para enem.dev e inep no mesmo ano/número', () => {
    const sqlite = freshDatabase();
    try {
      const enem = ensureExam(sqlite, 2099);
      const inep = ensureExam(sqlite, 2099, 'inep');

      storeQuestion(sqlite, enem, syntheticQuestion(), true);
      storeQuestion(sqlite, inep, syntheticQuestion(), true, 'ok', 'inep');

      const enemKey = 'question:2099:1:';
      const inepKey = 'question:inep:2099:1:';
      expect(hasCheckpoint(sqlite, enemKey)).toBe(true);
      expect(hasCheckpoint(sqlite, inepKey)).toBe(true);

      const keys = sqlite
        .prepare("select key from ingest_state where key like 'question:%' order by key")
        .pluck()
        .all();
      expect(keys).toEqual([enemKey, inepKey]);

      const questions = sqlite
        .prepare('select id, exam_id, source, external_id from questions order by id')
        .all() as Array<{ id: number; exam_id: number; source: string; external_id: string }>;
      expect(questions).toHaveLength(2);
      expect(questions.map((question) => question.exam_id)).toEqual([enem, inep]);
      expect(questions.map((question) => question.source)).toEqual(['enem.dev', 'inep']);
      expect(new Set(questions.map((question) => question.id)).size).toBe(2);
      expect(findQuestionId(sqlite, enem, 1, '')).not.toBe(findQuestionId(sqlite, inep, 1, ''));
    } finally {
      sqlite.close();
    }
  });
});
