import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearRateLimitBuckets, createApp } from '../src/api/app.js';
import { getRandomQuestion, listQuestions, searchQuestions } from '../src/api/repository.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
type Letter = (typeof LETTERS)[number];

const PLACEHOLDERS = [
  '[imagem]',
  '[imagem A]',
  '[imagem B]',
  '[imagem C]',
  '[imagem D]',
  '[imagem E]',
  '[figura]',
  '[gráfico]',
  '[grafico]',
  '[tabela]',
  '[foto]',
] as const;

interface QuestionSpec {
  key: string;
  alternatives?: Partial<Record<Letter, string>>;
  assetLetters?: Letter[];
  statementAsset?: boolean;
}

function fixtureDatabase(): { db: Database.Database; ids: Map<string, number> } {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
  sqlite.prepare("insert into exams (year, day, source) values (2024, null, 'enem.dev')").run();

  const specs: QuestionSpec[] = [
    { key: 'marcador-sem-asset', alternatives: { E: '[imagem]' } },
    { key: 'marcador-com-asset', alternatives: { E: '[imagem E]' }, assetLetters: ['E'] },
    { key: 'texto-vazio-com-asset', alternatives: { E: '' }, assetLetters: ['E'] },
    { key: 'texto-normal' },
    {
      key: 'visual-valida',
      alternatives: { A: '', B: '', C: '', D: '', E: '' },
      assetLetters: ['A', 'B', 'C', 'D', 'E'],
    },
    { key: 'marcador-letra-sem-asset', alternatives: { E: '[imagem A]' } },
    { key: 'expressao-quimica', alternatives: { E: '[OH⁻] < ...' } },
    { key: 'marcador-maiusculo', alternatives: { E: '  [GRÁFICO]  ' } },
    { key: 'marcador-case', alternatives: { E: '[IMAGEM]' } },
    { key: 'marcador-trim', alternatives: { E: '  [imagem]  ' } },
    {
      key: 'marcador-espacos-unicode',
      alternatives: { E: '\t\n\u00a0\u2000\ufeff[imagem]\ufeff\u2000\u00a0\n\t' },
    },
    { key: 'marcador-com-texto', alternatives: { E: '[imagem] veja a figura' } },
    {
      key: 'marcador-com-asset-de-outra-letra',
      alternatives: { E: '[imagem]' },
      assetLetters: ['D'],
    },
    {
      key: 'marcador-com-asset-de-enunciado',
      alternatives: { E: '[imagem]' },
      statementAsset: true,
    },
    { key: 'texto-vazio-sem-asset', alternatives: { E: '' } },
  ];

  for (const [index, placeholder] of PLACEHOLDERS.entries()) {
    specs.push({
      key: `placeholder-${index}-sem-asset`,
      alternatives: { E: placeholder },
    });
    specs.push({
      key: `placeholder-${index}-com-asset`,
      alternatives: { E: placeholder },
      assetLetters: ['E'],
    });
  }

  const insertQuestion = sqlite.prepare(`
    insert into questions
      (external_id, source, exam_id, number, area, language_key, statement_html,
       statement_text, answer, status, answer_verified, question_type)
    values (?, 'enem.dev', 1, ?, 'linguagens', '', ?, ?, 'A', 'ok', 1, 'multipla_escolha')
  `);
  const insertAlternative = sqlite.prepare(
    'insert into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)',
  );
  const insertAsset = sqlite.prepare(`
    insert into assets
      (question_id, url, hash, alt_text, alternative_letter, width, height, bytes)
    values (?, ?, ?, ?, ?, 100, 100, 100)
  `);

  const ids = new Map<string, number>();
  for (const [index, spec] of specs.entries()) {
    const number = index + 1;
    const statement = `Questão de elegibilidade ${number}`;
    const result = insertQuestion.run(spec.key, number, `<p>${statement}</p>`, statement);
    const id = Number(result.lastInsertRowid);
    ids.set(spec.key, id);

    for (const letter of LETTERS) {
      const text = spec.alternatives?.[letter] ?? `Alternativa ${letter} da questão ${number}`;
      insertAlternative.run(id, letter, text, letter === 'A' ? 1 : 0);
    }
    for (const letter of spec.assetLetters ?? []) {
      insertAsset.run(
        id,
        `/assets/test/${spec.key}-${letter}.webp`,
        `hash-${spec.key}-${letter}`,
        `Figura da alternativa ${letter}`,
        letter,
      );
    }
    if (spec.statementAsset) {
      insertAsset.run(
        id,
        `/assets/test/${spec.key}-enunciado.webp`,
        `hash-${spec.key}-enunciado`,
        'Figura do enunciado',
        null,
      );
    }
  }

  return { db: sqlite, ids };
}

const { db, ids } = fixtureDatabase();
const app = createApp(db);

type Question = ReturnType<typeof listQuestions>['data'][number];

function allQuestions(): Question[] {
  return listQuestions(db, { examId: 1 }, 200, 0).data;
}

function questionByKey(key: string): Question {
  const id = ids.get(key);
  if (id === undefined) throw new Error(`Questão de teste ausente: ${key}`);
  const question = allQuestions().find((item) => item.id === id);
  if (!question) throw new Error(`Questão de teste não listada: ${key}`);
  return question;
}

beforeEach(() => clearRateLimitBuckets());

describe('elegibilidade de simulados', () => {
  it('considera texto real ou asset vinculado à letra da alternativa', () => {
    const expectations: Array<[string, boolean]> = [
      ['marcador-sem-asset', false],
      ['marcador-com-asset', true],
      ['texto-vazio-com-asset', true],
      ['texto-normal', true],
      ['visual-valida', true],
      ['marcador-letra-sem-asset', false],
      ['expressao-quimica', true],
      ['marcador-maiusculo', false],
      ['marcador-case', false],
      ['marcador-trim', false],
      ['marcador-espacos-unicode', false],
      ['marcador-com-texto', true],
      ['marcador-com-asset-de-outra-letra', false],
      ['marcador-com-asset-de-enunciado', false],
      ['texto-vazio-sem-asset', false],
    ];

    for (const [key, expected] of expectations) {
      expect(questionByKey(key).simulado, key).toBe(expected);
    }
  });

  it('trata todos os marcadores placeholder como sem texto quando não há asset', () => {
    for (const [index, placeholder] of PLACEHOLDERS.entries()) {
      expect(questionByKey(`placeholder-${index}-sem-asset`).simulado, placeholder).toBe(false);
      expect(questionByKey(`placeholder-${index}-com-asset`).simulado, placeholder).toBe(true);
    }
  });

  it('faz question.simulado concordar com o filtro simulado=true', () => {
    const all = listQuestions(db, { examId: 1 }, 200, 0);
    const filtered = listQuestions(db, { examId: 1, simulado: true }, 200, 0);
    const expectedIds = all.data
      .filter((question) => question.simulado)
      .map((question) => question.id);

    expect(filtered.data.map((question) => question.id)).toEqual(expectedIds);
    expect(filtered.pagination.total).toBe(expectedIds.length);
    expect(filtered.data.every((question) => question.simulado)).toBe(true);
  });

  it('preserva no catálogo uma questão retirada por revisão editorial', () => {
    const id = questionByKey('texto-normal').id;
    db.transaction(() => {
      db.prepare('insert into simulado_exclusions (question_id, reason, source_url) values (?, ?, ?)')
        .run(id, 'Alternativa incompleta', 'https://example.test/prova.pdf');
      expect(questionByKey('texto-normal').simulado).toBe(false);
      expect(listQuestions(db, { simulado: true }, 200, 0).data.some((q) => q.id === id))
        .toBe(false);
      expect(listQuestions(db, { simulado: false }, 200, 0).data.map((q) => q.id))
        .toContain(id);
      db.prepare('delete from simulado_exclusions where question_id = ?').run(id);
    })();
  });

  it('aplica o mesmo critério na busca e na questão aleatória', () => {
    const filtered = listQuestions(db, { examId: 1, simulado: true }, 200, 0).data;
    const search = searchQuestions(db, 'elegibilidade', { examId: 1, simulado: true }, 200, 0);
    const filteredIds = filtered.map((question) => question.id).sort((a, b) => a - b);
    const searchIds = search.data.map((question) => question.id).sort((a, b) => a - b);

    expect(search.pagination.total).toBe(filtered.length);
    expect(searchIds).toEqual(filteredIds);
    expect(search.data.every((question) => question.simulado)).toBe(true);

    const random = getRandomQuestion(db, { examId: 1, simulado: true });
    expect(random).not.toBeNull();
    expect(random?.simulado).toBe(true);
    expect(filteredIds).toContain(random?.id);
  });

  it('expõe o mesmo filtro na API REST', async () => {
    const filtered = listQuestions(db, { examId: 1, simulado: true }, 200, 0);

    const listResponse = await app.request('/v1/exams/2024/questions?simulado=true&limit=100');
    expect(listResponse.status).toBe(200);
    const listBody = (await listResponse.json()) as {
      data: Array<{ id: number; simulado: boolean }>;
      pagination: { total: number };
    };
    expect(listBody.pagination.total).toBe(filtered.pagination.total);
    expect(listBody.data.map((question) => question.id)).toEqual(
      filtered.data.map((question) => question.id),
    );
    expect(listBody.data.every((question) => question.simulado)).toBe(true);

    const randomResponse = await app.request('/v1/questions/random?simulado=true&examId=1');
    expect(randomResponse.status).toBe(200);
    const randomBody = (await randomResponse.json()) as { simulado: boolean };
    expect(randomBody.simulado).toBe(true);
  });
});
