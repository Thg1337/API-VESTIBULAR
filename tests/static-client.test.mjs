import { afterEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '../scripts/static-api-client.js';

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
