import { URL } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '../scripts/static-api-client.js';
import { buildSearchIndex } from '../src/search/index-format.ts';

const index = {
  exams: [
    { id: 1, year: 2021, day: 1, source: 'fuvest', questions: 2, json: '2021-fuvest-dia-1-1.json' },
  ],
  searchIndex: 'search-index.json',
  questionMap: 'question-map.json',
};

const searchIndex = {
  total: 2,
  questions: [
    {
      id: 1,
      examId: 1,
      year: 2021,
      day: 1,
      source: 'fuvest',
      number: 1,
      area: 'natureza',
      subject: null,
      topic: null,
      language: null,
      answer: 'A',
      status: 'ok',
      hasImage: true,
      answerVerified: true,
      questionType: 'multipla_escolha',
      simulado: true,
      preview: 'A fotossíntese converte energia luminosa em energia química.',
      searchText:
        'a fotossintese converte energia luminosa em energia quimica. ' +
        'depois dos primeiros 180 caracteres aparece a criptografia quantica.',
    },
    {
      id: 2,
      examId: 1,
      year: 2021,
      day: 1,
      source: 'fuvest',
      number: 2,
      area: 'natureza',
      subject: null,
      topic: null,
      language: null,
      answer: null,
      status: 'anulada',
      hasImage: false,
      answerVerified: false,
      questionType: 'multipla_escolha',
      simulado: false,
      preview: 'A pandemia de COVID-19 mudou a rotina das escolas.',
      searchText: 'a pandemia de covid 19 mudou a rotina das escolas.',
    },
  ],
};

const examPayload = {
  exam: index.exams[0],
  data: [{ id: 1, examId: 1, statementText: 'A fotossíntese...' }],
  pagination: { total: 1, limit: 20, offset: 0 },
};

const v3Entries = [
  {
    id: 1,
    examId: 1,
    year: 2021,
    day: 1,
    source: 'fuvest',
    institution: 'fuvest',
    number: 1,
    area: 'natureza',
    subject: null,
    topic: null,
    language: null,
    answer: 'A',
    status: 'ok',
    hasImage: false,
    answerVerified: true,
    questionType: 'multipla_escolha',
    simulado: true,
    statementText: 'A fotossíntese converte energia luminosa em energia química.',
  },
  {
    id: 2,
    examId: 1,
    year: 2021,
    day: 1,
    source: 'fuvest',
    institution: 'fuvest',
    number: 2,
    area: 'natureza',
    subject: null,
    topic: null,
    language: null,
    answer: 'B',
    status: 'ok',
    hasImage: false,
    answerVerified: true,
    questionType: 'multipla_escolha',
    simulado: true,
    statementText: 'As energias renováveis e a bioenergia movem a economia.',
  },
  {
    id: 3,
    examId: 1,
    year: 2021,
    day: 1,
    source: 'fuvest',
    institution: 'fuvest',
    number: 3,
    area: 'humanas',
    subject: null,
    topic: null,
    language: 'inglês',
    answer: 'A',
    status: 'ok',
    hasImage: false,
    answerVerified: true,
    questionType: 'multipla_escolha',
    simulado: true,
    statementText: 'A bioenergia e a energia nuclear no debate.',
  },
  {
    id: 4,
    examId: 2,
    year: 2021,
    day: null,
    source: 'enem.dev',
    institution: 'inep',
    number: 1,
    area: 'humanas',
    subject: null,
    topic: null,
    language: null,
    answer: null,
    status: 'anulada',
    hasImage: false,
    answerVerified: false,
    questionType: 'multipla_escolha',
    simulado: false,
    statementText: 'A energia nuclear é tema de prova.',
  },
  {
    id: 5,
    examId: 2,
    year: 2021,
    day: null,
    source: 'enem.dev',
    institution: 'inep',
    number: 2,
    area: 'humanas',
    subject: null,
    topic: null,
    language: null,
    answer: 'C',
    status: 'ok',
    hasImage: false,
    answerVerified: true,
    questionType: 'multipla_escolha',
    simulado: true,
    statementText: 'A energia solar cresce no Brasil.',
  },
  {
    id: 6,
    examId: 1,
    year: 2021,
    day: 1,
    source: 'fuvest',
    institution: 'fuvest',
    number: 4,
    area: 'humanas',
    subject: null,
    topic: null,
    language: 'espanhol',
    answer: 'A',
    status: 'ok',
    hasImage: false,
    answerVerified: true,
    questionType: 'multipla_escolha',
    simulado: false,
    statementText: 'A prova em espanhol traz um texto.',
  },
  {
    id: 7,
    examId: 2,
    year: 2021,
    day: null,
    source: 'enem.dev',
    institution: 'inep',
    number: 4,
    area: 'humanas',
    subject: null,
    topic: null,
    language: 'ingles',
    answer: 'B',
    status: 'ok',
    hasImage: false,
    answerVerified: true,
    questionType: 'multipla_escolha',
    simulado: false,
    statementText: 'A prova em ingles traz um texto.',
  },
];

const searchIndexV3 = buildSearchIndex(v3Entries, {
  generatedAt: '2026-12-08T00:00:00.000Z',
});

const v3Catalog = {
  exams: [
    {
      id: 1,
      year: 2021,
      day: 1,
      source: 'fuvest',
      questions: 4,
      json: '2021-fuvest-dia-1-1.json',
    },
    {
      id: 2,
      year: 2021,
      day: null,
      source: 'enem.dev',
      questions: 3,
      json: '2021-enem-dev-unico-2.json',
    },
  ],
  searchIndex: 'search-index.json',
  questionMap: 'question-map.json',
};

function jsonResponse(data) {
  return { ok: true, status: 200, json: async () => data };
}

function installFetch(handler) {
  const calls = [];
  const fetchMock = vi.fn(async (url) => {
    calls.push(String(url));
    return handler(String(url), calls.length);
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('cliente estático', () => {
  it('busca sem acento e encontra termos depois dos 180 caracteres', async () => {
    installFetch((url) => {
      if (url.endsWith('search-index.json')) return jsonResponse(searchIndex);
      if (url.endsWith('index.json')) return jsonResponse(index);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    expect((await api.search('fotossíntese')).total).toBe(1);
    expect((await api.search('fotossintese')).total).toBe(1);
    expect((await api.search('criptografia')).total).toBe(1);
    expect((await api.search('COVID-19')).total).toBe(1);
    expect((await api.search('COVID 19')).total).toBe(1);
  });

  it('filtra simulados e preserva o acervo completo', async () => {
    installFetch((url) => {
      if (url.endsWith('search-index.json')) return jsonResponse(searchIndex);
      if (url.endsWith('index.json')) return jsonResponse(index);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    const simulados = await api.search('a', { simulado: true });
    expect(simulados.total).toBe(1);
    expect(simulados.data[0].id).toBe(1);

    const todos = await api.search('a');
    expect(todos.total).toBe(2);
  });

  it('aplica a regra de token inteiro também a índices v2 antigos', async () => {
    const legacy = {
      total: 1,
      questions: [
        {
          id: 9,
          examId: 1,
          year: 2021,
          day: 1,
          source: 'fuvest',
          number: 9,
          area: 'natureza',
          subject: null,
          topic: null,
          language: null,
          answer: 'A',
          status: 'ok',
          hasImage: false,
          answerVerified: true,
          questionType: 'multipla_escolha',
          simulado: true,
          preview: 'As energias renováveis movem a economia.',
          searchText: 'as energias renovaveis movem a economia.',
        },
      ],
    };
    installFetch((url) => {
      if (url.endsWith('search-index.json')) return jsonResponse(legacy);
      if (url.endsWith('index.json')) return jsonResponse(index);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    expect((await api.search('energia')).total).toBe(0);
    expect((await api.search('energias')).data.map((question) => question.id)).toEqual([9]);
  });

  it('aceita export v1 que só tinha preview', async () => {
    const legacy = {
      total: 1,
      questions: [
        {
          id: 10,
          examId: 1,
          year: 2021,
          day: 1,
          source: 'fuvest',
          number: 10,
          area: 'natureza',
          subject: null,
          topic: null,
          language: null,
          answer: 'A',
          status: 'ok',
          hasImage: false,
          answerVerified: true,
          questionType: 'multipla_escolha',
          simulado: true,
          preview: 'A fotossíntese converte energia luminosa.',
        },
      ],
    };
    installFetch((url) => {
      if (url.endsWith('search-index.json')) return jsonResponse(legacy);
      if (url.endsWith('index.json')) return jsonResponse(index);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    expect((await api.search('fotossintese')).data.map((question) => question.id)).toEqual([10]);
  });

  it('aplica a mesma ordenação canônica em índices v1/v2', async () => {
    const legacy = {
      total: 3,
      questions: [
        {
          id: 11,
          examId: 1,
          year: 2021,
          day: 1,
          source: 'fuvest',
          number: 2,
          area: 'natureza',
          subject: null,
          topic: null,
          language: null,
          answer: 'A',
          status: 'ok',
          hasImage: false,
          answerVerified: true,
          questionType: 'multipla_escolha',
          simulado: true,
          preview: 'A segunda questão fala de energia.',
          searchText: 'a segunda questao fala de energia.',
        },
        {
          id: 10,
          examId: 1,
          year: 2021,
          day: 1,
          source: 'fuvest',
          number: 1,
          area: 'natureza',
          subject: null,
          topic: null,
          language: null,
          answer: 'B',
          status: 'ok',
          hasImage: false,
          answerVerified: true,
          questionType: 'multipla_escolha',
          simulado: true,
          preview: 'A primeira questão fala de energia.',
          searchText: 'a primeira questao fala de energia.',
        },
        {
          id: 9,
          examId: 2,
          year: 2022,
          day: null,
          source: 'enem.dev',
          number: 5,
          area: 'natureza',
          subject: null,
          topic: null,
          language: null,
          answer: 'C',
          status: 'ok',
          hasImage: false,
          answerVerified: true,
          questionType: 'multipla_escolha',
          simulado: true,
          preview: 'A questão de 2022 fala de energia.',
          searchText: 'a questao de 2022 fala de energia.',
        },
      ],
    };
    installFetch((url) => {
      if (url.endsWith('search-index.json')) return jsonResponse(legacy);
      if (url.endsWith('index.json')) return jsonResponse(index);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    // Listagem: 2022 primeiro; em 2021, número 1 antes do 2.
    expect((await api.search('')).data.map((question) => question.id)).toEqual([9, 10, 11]);
    // Busca textual: id asc, independente da ordem do array legado.
    expect((await api.search('energia')).data.map((question) => question.id)).toEqual([9, 10, 11]);
    expect((await api.search('', { limit: 1, offset: 1 })).data.map((question) => question.id)).toEqual([
      10,
    ]);
  });

  it('mantém respostas bem-sucedidas em cache', async () => {
    const { calls } = installFetch((url) => {
      if (url.endsWith('index.json')) return jsonResponse(index);
      if (url.endsWith('2021-fuvest-dia-1-1.json')) return jsonResponse(examPayload);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    await api.listExams();
    await api.listExams();
    await api.getExam(1);
    await api.getExam(1);

    expect(calls.filter((url) => url.endsWith('index.json'))).toHaveLength(1);
    expect(calls.filter((url) => url.endsWith('2021-fuvest-dia-1-1.json'))).toHaveLength(1);
  });

  it('mantém o mapa e a prova da mesma revisão durante um refresh concorrente', async () => {
    let newer = false;
    let releaseOld;
    let oldStarted;
    const oldStartedPromise = new Promise((resolve) => { oldStarted = resolve; });
    const oldMap = new Promise((resolve) => { releaseOld = resolve; });
    const catalog = (revision) => ({
      ...index,
      questionMap: `map.${revision}.json`,
      exams: [{ ...index.exams[0], json: `exam.${revision}.json` }],
    });
    const { calls } = installFetch((url) => {
      const path = new URL(url).pathname;
      if (path === '/acervo/index.json') return jsonResponse(catalog(newer ? 'new' : 'old'));
      if (path === '/acervo/map.old.json') {
        oldStarted();
        return oldMap;
      }
      if (path === '/acervo/map.new.json') return jsonResponse({ questions: { 101: 1 } });
      if (path === '/acervo/exam.old.json' || path === '/acervo/exam.new.json') {
        return jsonResponse({ data: [{ id: 101, revision: path.includes('.new.') ? 'new' : 'old' }] });
      }
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo' });
    const oldQuestion = api.getQuestion('101');
    await oldStartedPromise;
    newer = true;
    await api.refresh();
    expect(await api.getQuestion('101')).toMatchObject({ revision: 'new' });
    releaseOld(jsonResponse({ questions: { 101: 1 } }));
    expect(await oldQuestion).toMatchObject({ revision: 'old' });
    expect(await api.getExam('1')).toMatchObject({ data: [{ revision: 'new' }] });
    expect(calls.filter((url) => url.endsWith('exam.new.json'))).toHaveLength(1);
    await expect(api.search('', { limit: 101 })).rejects.toThrow(RangeError);
  });

  it('recarrega o catálogo se a publicação aposentar os arquivos durante a leitura', async () => {
    let deployed = false;
    const { calls } = installFetch((url) => {
      const path = new URL(url).pathname;
      if (path.endsWith('/index.json')) {
        const release = deployed ? 'new' : 'old';
        return jsonResponse({
          ...index,
          questionMap: `map.${release}.json`,
          exams: [{ ...index.exams[0], json: `exam.${release}.json` }],
        });
      }
      if (path.endsWith('/map.old.json') || path.endsWith('/map.new.json')) {
        return jsonResponse({ questions: { 101: 1 } });
      }
      if (path.endsWith('/exam.old.json')) {
        deployed = true;
        return { ok: false, status: 404 };
      }
      if (path.endsWith('/exam.new.json')) return jsonResponse({ data: [{ id: 101 }] });
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });
    await expect(Promise.all([api.getQuestion('101'), api.getQuestion('101')]))
      .resolves.toEqual([{ id: 101 }, { id: 101 }]);
    expect(calls.filter((url) => url.endsWith('/index.json'))).toHaveLength(2);
    expect(calls.filter((url) => url.endsWith('/exam.new.json'))).toHaveLength(1);
  });

  it('tenta de novo após falha de rede, sem refresh()', async () => {
    const { calls } = installFetch((url, call) => {
      if (call === 1) throw new TypeError('fetch failed');
      if (url.endsWith('index.json')) return jsonResponse(index);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    await expect(api.listExams()).rejects.toThrow('fetch failed');
    await expect(api.listExams()).resolves.toHaveLength(1);
    expect(calls.filter((url) => url.endsWith('index.json'))).toHaveLength(2);
  });

  it('tenta de novo após HTTP 503, sem refresh()', async () => {
    const { calls } = installFetch((url, call) => {
      if (call === 1) return { ok: false, status: 503, json: async () => ({}) };
      if (url.endsWith('index.json')) return jsonResponse(index);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    await expect(api.listExams()).rejects.toThrow('HTTP 503');
    await expect(api.listExams()).resolves.toHaveLength(1);
    expect(calls.filter((url) => url.endsWith('index.json'))).toHaveLength(2);
  });

  it('tenta de novo o arquivo da prova após HTTP 503', async () => {
    const { calls } = installFetch((url) => {
      if (url.endsWith('index.json')) return jsonResponse(index);
      if (url.endsWith('2021-fuvest-dia-1-1.json')) {
        if (calls.filter((item) => item.endsWith('2021-fuvest-dia-1-1.json')).length === 1) {
          return { ok: false, status: 503, json: async () => ({}) };
        }
        return jsonResponse(examPayload);
      }
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    await expect(api.getExam(1)).rejects.toThrow('HTTP 503');
    await expect(api.getExam(1)).resolves.toMatchObject({ data: examPayload.data });
    expect(calls.filter((url) => url.endsWith('2021-fuvest-dia-1-1.json'))).toHaveLength(2);
  });
});

describe('cliente estático com índice v3', () => {
  it.each([
    ['unicode61-nfd-lower', 'h₂co₃', 0],
    ['unicode61-nfd-lower-subscript-digits', 'h2co3', 1],
  ])('respeita a normalização do tokenizador %s', async (tokenizer, token, asciiTotal) => {
    const formulas = {
      ...buildSearchIndex([{ ...v3Entries[0], statementText: 'H₂CO₃' }]),
      tokenizer,
      vocabulary: [token],
    };
    installFetch((url) => {
      if (url.endsWith('search-index.json')) return jsonResponse(formulas);
      if (url.endsWith('index.json')) return jsonResponse(v3Catalog);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });
    expect((await api.search('H₂CO₃')).data.map(({ id }) => id)).toEqual([1]);
    expect((await api.search('H2CO3')).total).toBe(asciiTotal);
  });

  it('exige token inteiro e não casa "energia" em "energias"/"bioenergia"', async () => {
    installFetch((url) => {
      if (url.endsWith('search-index.json')) return jsonResponse(searchIndexV3);
      if (url.endsWith('index.json')) return jsonResponse(v3Catalog);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    expect((await api.search('energia')).data.map((question) => question.id)).toEqual([
      1, 3, 4, 5,
    ]);
    expect((await api.search('energias')).data.map((question) => question.id)).toEqual([2]);
    expect((await api.search('bioenergia')).data.map((question) => question.id)).toEqual([2, 3]);
    expect((await api.search('ENERGIA')).total).toBe(4);
  });

  it('aplica filtros explícitos em AND com o texto', async () => {
    installFetch((url) => {
      if (url.endsWith('search-index.json')) return jsonResponse(searchIndexV3);
      if (url.endsWith('index.json')) return jsonResponse(v3Catalog);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    expect((await api.search('energia', { simulado: true })).data.map((q) => q.id)).toEqual([
      1, 3, 5,
    ]);
    expect((await api.search('energia', { simulado: false })).data.map((q) => q.id)).toEqual([4]);
    expect((await api.search('energia', { institution: 'inep' })).data.map((q) => q.id)).toEqual([
      4, 5,
    ]);
    expect((await api.search('energia', { source: 'fuvest', day: 1 })).data.map((q) => q.id)).toEqual([
      1, 3,
    ]);
    expect((await api.search('energia', { language: 'inglês' })).data.map((q) => q.id)).toEqual([3]);
    expect((await api.search('energia', { area: 'natureza' })).data.map((q) => q.id)).toEqual([1]);
    expect((await api.search('energia', { examId: 2 })).data.map((q) => q.id)).toEqual([4, 5]);
    expect((await api.search('energia', { status: 'anulada' })).data.map((q) => q.id)).toEqual([4]);
    expect((await api.search('energia', { answer: 'A' })).data.map((q) => q.id)).toEqual([1, 3]);
    expect((await api.search('energia', { answerVerified: true })).data.map((q) => q.id)).toEqual([
      1, 3, 5,
    ]);
    expect((await api.search('energia', { hasImage: false })).total).toBe(4);
  });

  it('mantém busca vazia como listagem e consulta sem tokens como vazia', async () => {
    installFetch((url) => {
      if (url.endsWith('search-index.json')) return jsonResponse(searchIndexV3);
      if (url.endsWith('index.json')) return jsonResponse(v3Catalog);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    expect((await api.search('')).total).toBe(7);
    expect((await api.search('')).data.map((q) => q.id)).toEqual([1, 4, 2, 5, 3, 6, 7]);
    expect((await api.search('   ', { simulado: true })).data.map((q) => q.id)).toEqual([
      1, 2, 5, 3,
    ]);
    expect((await api.search('!!!')).total).toBe(0);
  });

  it('ordena listagem por ano desc, número, idioma e id; busca por id', async () => {
    installFetch((url) => {
      if (url.endsWith('search-index.json')) return jsonResponse(searchIndexV3);
      if (url.endsWith('index.json')) return jsonResponse(v3Catalog);
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    // Consulta vazia: ano desc, numero asc, idioma asc (null como '') e id.
    expect((await api.search('')).data.map((q) => q.id)).toEqual([1, 4, 2, 5, 3, 6, 7]);
    // Empate de ano/numero/idioma (ids 1 e 4; 2 e 5) desempata por id.
    expect((await api.search('', { year: 2021, source: 'fuvest' })).data.map((q) => q.id)).toEqual([
      1, 2, 3, 6,
    ]);
    // Empate de ano/numero com idiomas diferentes: espanhol antes de ingles.
    expect((await api.search('', { year: 2021, area: 'humanas' })).data.map((q) => q.id)).toEqual([
      4, 5, 3, 6, 7,
    ]);

    // Busca textual: sempre id asc, mesmo que os postings estejam em outra ordem.
    expect((await api.search('energia')).data.map((q) => q.id)).toEqual([1, 3, 4, 5]);
    expect((await api.search('A')).data.map((q) => q.id)).toEqual([1, 2, 3, 4, 5, 6, 7]);

    // Paginação corta a sequência canônica, não a ordem do índice.
    expect((await api.search('', { limit: 3, offset: 0 })).data.map((q) => q.id)).toEqual([1, 4, 2]);
    expect((await api.search('', { limit: 3, offset: 3 })).data.map((q) => q.id)).toEqual([5, 3, 6]);
    expect((await api.search('', { limit: 3, offset: 6 })).data.map((q) => q.id)).toEqual([7]);
    expect((await api.search('energia', { limit: 2, offset: 1 })).data.map((q) => q.id)).toEqual([
      3, 4,
    ]);
  });

  it('encontra questão pelo índice v3 mesmo sem question-map', async () => {
    const catalogWithoutMap = { ...v3Catalog, questionMap: undefined };
    installFetch((url) => {
      if (url.endsWith('search-index.json')) return jsonResponse(searchIndexV3);
      if (url.endsWith('index.json')) return jsonResponse(catalogWithoutMap);
      if (url.endsWith('2021-fuvest-dia-1-1.json')) {
        return jsonResponse({ data: [{ id: 1, examId: 1, statementText: 'A fotossíntese...' }] });
      }
      throw new Error(`URL inesperada: ${url}`);
    });
    const api = createClient({ baseUrl: 'https://exemplo.test/acervo/' });

    await expect(api.getQuestion(1)).resolves.toMatchObject({ id: 1, examId: 1 });
    await expect(api.getQuestion(99)).rejects.toThrow('Questão não encontrada');
  });
});
