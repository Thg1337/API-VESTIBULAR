import { resolve } from 'node:path';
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

function freshDatabase(): Database.Database {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
  return sqlite;
}

describe('validação de questão (fixtures sintéticas)', () => {
  it('aceita uma questão bem formada', () => {
    expect(validateQuestion(syntheticQuestion())).toEqual({ ok: true, reasons: [] });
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
