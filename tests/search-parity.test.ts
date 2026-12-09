import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearRateLimitBuckets, createApp } from '../src/api/app.js';
import { listQuestions, type QuestionFilters } from '../src/api/repository.js';
import {
  buildSearchIndex,
  searchTokens,
  type SearchIndexEntry,
} from '../src/search/index-format.js';
import { createClient, type StaticSearchFilters } from '../scripts/static-api-client.js';

interface QuestionSpec {
  examId: number;
  number: number;
  area: string;
  language?: string;
  subject?: string | null;
  topic?: string | null;
  statement: string;
  answer: string | null;
  status?: string;
  verified?: number;
  questionType?: string;
  emptyAlternative?: string;
}

function fixtureDatabase(): Database.Database {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });

  sqlite
    .prepare("insert into institutions (slug, name, publish, license_status) values ('fuvest', 'Fuvest', 1, 'incerto')")
    .run();
  sqlite
    .prepare("insert into institutions (slug, name, publish, license_status) values ('inep', 'INEP', 1, 'incerto')")
    .run();

  const insertExam = sqlite.prepare(
    'insert into exams (year, day, source, source_url, institution_id) values (?, ?, ?, ?, ?)',
  );
  insertExam.run(2021, 1, 'fuvest', null, 1);
  insertExam.run(2021, null, 'enem.dev', null, 2);
  insertExam.run(2022, 1, 'fuvest', null, 1);

  const insertQuestion = sqlite.prepare(
    `insert into questions
      (external_id, source, exam_id, number, area, subject, topic, language, language_key,
       statement_html, statement_text, answer, status, has_image, answer_verified, question_type)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
  );
  const insertAlternative = sqlite.prepare(
    'insert into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)',
  );

  const specs: QuestionSpec[] = [
    {
      examId: 1,
      number: 1,
      area: 'natureza',
      statement: 'A fotossíntese converte energia luminosa em energia química.',
      answer: 'A',
    },
    {
      examId: 1,
      number: 2,
      area: 'natureza',
      statement: 'As energias renováveis e a bioenergia movem a economia. Fórmula: H₂CO₃.',
      answer: 'B',
    },
    {
      examId: 1,
      number: 3,
      area: 'humanas',
      language: 'inglês',
      statement: 'A bioenergia e a energia nuclear no debate.',
      answer: 'A',
    },
    {
      examId: 1,
      number: 4,
      area: 'natureza',
      statement: 'A energia nuclear é tema de prova.',
      answer: 'A',
      status: 'anulada',
    },
    {
      examId: 1,
      number: 5,
      area: 'natureza',
      statement: 'A energia nuclear é tema de prova.',
      answer: null,
      verified: 0,
    },
    {
      examId: 1,
      number: 6,
      area: 'natureza',
      statement: 'A energia nuclear é tema de prova.',
      answer: 'A',
      emptyAlternative: 'E',
    },
    {
      examId: 1,
      number: 7,
      area: 'natureza',
      statement: `${'Texto inicial sem o termo procurado. '.repeat(8)}A criptografia quântica protege a mensagem.`,
      answer: 'B',
    },
    {
      examId: 2,
      number: 1,
      area: 'humanas',
      statement: 'A energia solar no ENEM.',
      answer: 'C',
    },
    {
      examId: 3,
      number: 1,
      area: 'matematica',
      subject: 'História',
      topic: 'Brasil',
      statement: 'Questão de 2022 sobre energia.',
      answer: 'D',
    },
    {
      examId: 3,
      number: 2,
      area: 'linguagens',
      statement: 'COVID-19 e a energia no Brasil.',
      answer: 'E',
    },
    {
      examId: 3,
      number: 3,
      area: 'linguagens',
      statement: 'A energia em uma questão discursiva.',
      answer: null,
      verified: 0,
      questionType: 'discursiva',
    },
    // Empates propositais: mesmo ano/numero com idiomas diferentes e mesmo
    // ano/numero/idioma em provas diferentes (desempate por id).
    {
      examId: 1,
      number: 8,
      area: 'humanas',
      language: 'espanhol',
      statement: 'A energia no texto em espanhol.',
      answer: 'A',
    },
    {
      examId: 2,
      number: 8,
      area: 'humanas',
      language: 'ingles',
      statement: 'A energia no texto em inglês.',
      answer: 'B',
    },
    {
      examId: 1,
      number: 9,
      area: 'humanas',
      language: 'portugues',
      statement: 'A energia no texto em português.',
      answer: 'C',
    },
    {
      examId: 2,
      number: 9,
      area: 'humanas',
      language: 'espanhol',
      statement: 'A energia no texto em espanhol do ENEM.',
      answer: 'D',
    },
    // Casos de borda do tokenizador unicode61: uso privado (resíduo de PDF),
    // variantes de micro/phi e sigma final.
    {
      examId: 3,
      number: 4,
      area: 'linguagens',
      statement: 'de segunda. \uF7BFPor qué todos los demás.',
      answer: 'A',
    },
    {
      examId: 3,
      number: 5,
      area: 'natureza',
      statement: 'A dose foi de 5 µg; o símbolo µ aparece sozinho e ϕ/φ também.',
      answer: 'B',
    },
    {
      examId: 3,
      number: 6,
      area: 'humanas',
      statement: 'A letra ς aparece no fim desta palavra grega.',
      answer: 'C',
    },
  ];

  for (const [index, spec] of specs.entries()) {
    const id = index + 1;
    const language = spec.language ?? '';
    // O indice guarda `language`; a REST ordena por `language_key`. Os dois
    // valores so diferem por acento, entao a chave normalizada preserva a
    // mesma comparacao lexicografica usada no cliente estatico.
    const languageKey = language
      .normalize('NFD')
      .replace(/\p{M}+/gu, '')
      .toLowerCase();
    const result = insertQuestion.run(
      `fixture:${id}`,
      spec.examId === 2 ? 'enem.dev' : 'fuvest',
      spec.examId,
      spec.number,
      spec.area,
      spec.subject ?? null,
      spec.topic ?? null,
      language,
      languageKey,
      `<p>${spec.statement}</p>`,
      spec.statement,
      spec.answer,
      spec.status ?? 'ok',
      spec.verified ?? 1,
      spec.questionType ?? 'multipla_escolha',
    );
    const questionId = Number(result.lastInsertRowid);
    for (const letter of ['A', 'B', 'C', 'D', 'E']) {
      const text = spec.emptyAlternative === letter ? '' : `Alternativa ${letter} da questão ${index + 1}`;
      insertAlternative.run(questionId, letter, text, letter === spec.answer ? 1 : 0);
    }
  }

  return sqlite;
}

const db = fixtureDatabase();
const app = createApp(db);

const examRows = db
  .prepare(
    'select e.id, e.year, e.day, e.source, i.slug as institution ' +
      'from exams e left join institutions i on i.id = e.institution_id',
  )
  .all() as Array<{
  id: number;
  year: number;
  day: number | null;
  source: string;
  institution: string | null;
}>;
const examById = new Map(examRows.map((exam) => [exam.id, exam]));

const entries: SearchIndexEntry[] = listQuestions(db, {}, 1000, 0).data.map((question) => {
  const exam = examById.get(question.examId);
  if (!exam) throw new Error(`Prova do fixture ausente: ${question.examId}`);
  return {
    id: question.id,
    examId: question.examId,
    year: exam.year,
    day: exam.day,
    source: exam.source,
    institution: exam.institution,
    number: question.number,
    area: question.area,
    subject: question.subject,
    topic: question.topic,
    language: question.language,
    answer: question.answer,
    status: question.status,
    hasImage: question.hasImage,
    answerVerified: question.answerVerified,
    questionType: question.questionType,
    simulado: question.simulado,
    statementText: question.statementText,
  };
});

const searchIndex = buildSearchIndex(entries, {
  generatedAt: '2026-12-08T00:00:00.000Z',
});

const catalog = {
  exams: examRows.map((exam) => ({
    id: exam.id,
    year: exam.year,
    day: exam.day,
    source: exam.source,
    questions: entries.filter((entry) => entry.examId === exam.id).length,
    json: `${exam.year}-${exam.source}-${exam.day ?? 'unico'}-${exam.id}.json`,
  })),
  searchIndex: 'search-index.json',
  questionMap: 'question-map.json',
};

function jsonResponse(data: unknown) {
  return { ok: true, status: 200, json: async () => data };
}

function installStaticFetch(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: unknown) => {
      const url = String(input);
      if (url.endsWith('search-index.json')) return jsonResponse(searchIndex);
      if (url.endsWith('index.json')) return jsonResponse(catalog);
      throw new Error(`URL inesperada: ${url}`);
    }),
  );
}

async function restSearchPage(
  query: string,
  filters: Record<string, string | number | boolean> = {},
  limit = 100,
  offset = 0,
): Promise<{ ids: number[]; total: number }> {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    offset: String(offset),
  });
  for (const [key, value] of Object.entries(filters)) params.set(key, String(value));
  const response = await app.request(`/v1/search?${params.toString()}`);
  expect(response.status).toBe(200);
  const body = (await response.json()) as {
    data: Array<{ id: number }>;
    pagination: { total: number };
  };
  return {
    ids: body.data.map((question) => question.id),
    total: body.pagination.total,
  };
}

/** Consulta vazia da REST: mesma regra de `listQuestions` usada pelo export. */
function restListPage(
  filters: Record<string, string | number | boolean> = {},
  limit = 100,
  offset = 0,
): { ids: number[]; total: number } {
  const page = listQuestions(db, filters as QuestionFilters, limit, offset);
  return {
    ids: page.data.map((question) => question.id),
    total: page.pagination.total,
  };
}

async function staticPage(
  query: string,
  filters: StaticSearchFilters = {},
  limit = 500,
  offset = 0,
): Promise<{ ids: number[]; total: number }> {
  const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });
  const result = await api.search(query, { ...filters, limit: Math.min(limit, 100), offset });
  for (let next = 100; next < limit && offset + next < result.total; next += 100) {
    result.data.push(...(await api.search(query, { ...filters, limit: Math.min(100, limit - next), offset: offset + next })).data);
  }
  return {
    ids: result.data.map((question) => question.id),
    total: result.total,
  };
}

function decodePostings(encoded: string): number[] {
  const bytes = Buffer.from(encoded, 'base64');
  const result: number[] = [];
  let previous = 0;
  let index = 0;
  while (index < bytes.length) {
    let delta = 0;
    let shift = 0;
    for (;;) {
      const byte = bytes[index++]!;
      delta |= (byte & 0x7f) << shift;
      if ((byte & 0x80) === 0) break;
      shift += 7;
    }
    previous += delta;
    result.push(previous);
  }
  return result;
}

async function restIds(
  query: string,
  filters: Record<string, string | number | boolean> = {},
): Promise<{ ids: number[]; total: number }> {
  return restSearchPage(query, filters, 100, 0);
}

async function staticIds(
  query: string,
  filters: StaticSearchFilters = {},
): Promise<{ ids: number[]; total: number }> {
  return staticPage(query, filters, 500, 0);
}

beforeEach(() => {
  clearRateLimitBuckets();
  installStaticFetch();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('paridade REST × acervo estático', () => {
  it('tokeniza como o unicode61 do FTS5 nos casos de borda', () => {
    expect(searchTokens('\uF7BFpor')).toEqual(['\uF7BFpor']);
    expect(searchTokens('µg')).toEqual(['μg']);
    expect(searchTokens('ϕ')).toEqual(['φ']);
    expect(searchTokens('ς')).toEqual(['σ']);
    expect(searchTokens('𝑎²')).toEqual(['𝑎²']);
    expect(searchTokens('𝑎 ²')).toEqual(['𝑎', '²']);
  });

  it('mantém o vocabulário do índice idêntico ao FTS5', () => {
    db.exec("create virtual table vocab using fts5vocab('questions_fts', 'row')");
    const fts = new Map(
      (
        db.prepare('select term, doc from vocab').all() as Array<{ term: string; doc: number }>
      ).map((row) => [row.term, row.doc]),
    );
    const indexed = new Map(
      searchIndex.vocabulary.map((term, position) => [
        term,
        decodePostings(searchIndex.postings[position]!).length,
      ]),
    );
    expect(Object.fromEntries([...indexed].sort())).toEqual(
      Object.fromEntries([...fts].sort()),
    );
    db.exec('drop table vocab');
  });

  it('compara a sequência de IDs para texto, acentos, hífens e tokens inteiros', async () => {
    const cases: string[] = [
      'energia',
      'energias',
      'bioenergia',
      'fotossíntese',
      'fotossintese',
      'FOTOSSINTESE',
      'COVID-19',
      'covid 19',
      'criptografia',
      'fuvest',
      'natureza',
      'a',
      '!!!',
      'por',
      '\uF7BFpor',
      '\uF7BFPor',
      'µ',
      'µg',
      'μg',
      'ϕ',
      'φ',
      'ς',
      'σ',
    ];

    for (const query of cases) {
      const [rest, stat] = await Promise.all([restIds(query), staticIds(query)]);
      expect(stat, `texto: ${query}`).toEqual(rest);
    }
  });

  it('encontra a mesma fórmula com ou sem dígitos subscritos', async () => {
    const expected = await restIds('H₂CO₃');
    expect(expected.total).toBe(1);
    expect(await restIds('H2CO3')).toEqual(expected);
    expect(await staticIds('H₂CO₃')).toEqual(expected);
    expect(await staticIds('H2CO3')).toEqual(expected);
  });

  it('compara a sequência da consulta vazia com listQuestions', async () => {
    const cases: Array<Record<string, string | number | boolean>> = [
      {},
      { area: 'natureza' },
      { area: 'humanas' },
      { source: 'fuvest' },
      { year: 2021 },
      { year: 2022 },
      { language: 'inglês' },
      { language: 'espanhol' },
      { language: 'portugues' },
      { examId: 1 },
      { simulado: true },
      { simulado: false },
      { source: 'fuvest', year: 2021, area: 'humanas' },
    ];

    for (const filters of cases) {
      const rest = restListPage(filters);
      const stat = await staticPage('', filters, 500, 0);
      expect(stat, `vazio ${JSON.stringify(filters)}`).toEqual(rest);
    }
  });

  it('compara filtros explícitos, inclusive simulado=false', async () => {
    const cases: Array<[string, Record<string, string | number | boolean>]> = [
      ['energia', { simulado: true }],
      ['energia', { simulado: false }],
      ['energia', { area: 'natureza' }],
      ['energia', { source: 'fuvest' }],
      ['energia', { institution: 'inep' }],
      ['energia', { year: 2022 }],
      ['energia', { day: 1 }],
      ['energia', { language: 'inglês' }],
      ['energia', { examId: 2 }],
      ['energia', { subject: 'História' }],
      ['energia', { topic: 'Brasil' }],
      ['energia', { questionType: 'discursiva' }],
      ['energia', { answer: 'A' }],
      ['energia', { status: 'anulada' }],
      ['energia', { hasImage: false }],
      ['energia', { answerVerified: true }],
      ['energia', { source: 'fuvest', day: 1, area: 'natureza', simulado: true }],
    ];

    for (const [query, filters] of cases) {
      const [rest, stat] = await Promise.all([restIds(query, filters), staticIds(query, filters)]);
      expect(stat, `${query} ${JSON.stringify(filters)}`).toEqual(rest);
    }
  });

  it('compara paginação (offset/limit) nas duas ordens', async () => {
    const emptyRest = restListPage({}, 100, 0);
    const emptyStat = await staticPage('', {}, 500, 0);
    expect(emptyStat.ids).toEqual(emptyRest.ids);

    for (const [limit, offset] of [
      [3, 0],
      [3, 3],
      [3, 6],
      [5, 2],
      [100, 0],
    ] as const) {
      const rest = restListPage({}, limit, offset);
      const stat = await staticPage('', {}, limit, offset);
      expect(stat, `vazio limit=${limit} offset=${offset}`).toEqual(rest);
      expect(stat.ids, `fatia vazia limit=${limit} offset=${offset}`).toEqual(
        emptyRest.ids.slice(offset, offset + limit),
      );
    }

    const textRest = await restSearchPage('energia', {}, 100, 0);
    const textStat = await staticPage('energia', {}, 500, 0);
    expect(textStat.ids).toEqual(textRest.ids);

    for (const [limit, offset] of [
      [2, 0],
      [2, 2],
      [4, 3],
      [100, 0],
    ] as const) {
      const rest = await restSearchPage('energia', {}, limit, offset);
      const stat = await staticPage('energia', {}, limit, offset);
      expect(stat, `texto limit=${limit} offset=${offset}`).toEqual(rest);
      expect(stat.ids, `fatia texto limit=${limit} offset=${offset}`).toEqual(
        textRest.ids.slice(offset, offset + limit),
      );
    }
  });

  it('desempata ano/número/idioma por id e idioma por ordem lexical', async () => {
    const rest = restListPage({ year: 2021 }, 100, 0);
    const stat = await staticPage('', { year: 2021 }, 500, 0);
    expect(stat).toEqual(rest);

    // 2021: numero 1 repete em duas provas (ids 1 e 8, mesmo idioma) e os
    // numeros 8/9 repetem com idiomas diferentes (ids 12-15).
    expect(stat.ids).toEqual([1, 8, 2, 3, 4, 5, 6, 7, 12, 13, 15, 14]);
  });
});
