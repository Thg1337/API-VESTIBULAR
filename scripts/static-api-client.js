/**
 * Cliente mínimo para o acervo estático publicado no GitHub Pages.
 *
 * Uso:
 *   import { createClient } from 'https://thg1337.github.io/API-VESTIBULAR/api-client.js';
 *   const api = createClient();
 *   const exam = await api.findExam({ year: 2026, source: 'fgv', day: 2 });
 *   const questions = await api.getQuestions(exam.id);
 */

const DEFAULT_BASE = new URL('.', import.meta.url);

function resolveBase(baseUrl) {
  if (baseUrl instanceof URL) return baseUrl;
  if (typeof baseUrl === 'string' && baseUrl.length > 0) {
    return new URL(baseUrl, DEFAULT_BASE);
  }
  return DEFAULT_BASE;
}

function sameValue(actual, expected) {
  return expected === undefined || actual === expected;
}

export function createClient(options = {}) {
  const base = resolveBase(options.baseUrl);
  const cache = new Map();
  let indexPromise = null;

  async function fetchJson(path, revalidate = false) {
    const url = new URL(path, base).href;
    if (!revalidate && cache.has(url)) return cache.get(url);

    const promise = (async () => {
      const response = await fetch(url, { cache: revalidate ? 'no-cache' : 'default' });
      if (!response.ok) {
        throw new Error(`Falha ao carregar ${url}: HTTP ${response.status}`);
      }
      return response.json();
    })();

    cache.set(url, promise);
    try {
      return await promise;
    } catch (error) {
      cache.delete(url);
      throw error;
    }
  }

  async function getIndex() {
    if (!indexPromise) indexPromise = fetchJson('index.json', true);
    return indexPromise;
  }

  async function refresh() {
    cache.clear();
    indexPromise = null;
    return getIndex();
  }

  async function listExams() {
    return (await getIndex()).exams;
  }

  async function findExam(selector) {
    const exams = await listExams();
    if (typeof selector === 'number') {
      return exams.find((exam) => exam.id === selector) ?? null;
    }
    if (!selector || typeof selector !== 'object') {
      throw new TypeError('findExam espera um id ou { year, source, day }.');
    }
    return (
      exams.find(
        (exam) =>
          sameValue(exam.id, selector.id) &&
          sameValue(exam.year, selector.year) &&
          sameValue(exam.source, selector.source) &&
          sameValue(exam.day, selector.day),
      ) ?? null
    );
  }

  async function getExam(selector) {
    const exam = await findExam(selector);
    if (!exam) {
      throw new Error(`Prova não encontrada: ${JSON.stringify(selector)}`);
    }
    return fetchJson(exam.json);
  }

  async function getQuestions(selector) {
    return (await getExam(selector)).data;
  }

  async function getSearchIndex() {
    const index = await getIndex();
    return fetchJson(index.searchIndex ?? 'search-index.json');
  }

  async function getQuestion(id) {
    const index = await getIndex();
    let examId;
    if (index.questionMap) {
      const map = await fetchJson(index.questionMap);
      examId = map.questions[id];
    } else {
      const search = await getSearchIndex();
      examId = search.questions.find((question) => question.id === id)?.examId;
    }
    if (!examId) throw new Error(`Questão não encontrada: ${id}`);
    const payload = await getExam(examId);
    const question = payload.data.find((item) => item.id === id);
    if (!question) throw new Error(`Questão ${id} ausente no arquivo da prova ${examId}.`);
    return question;
  }

  async function search(query = '', filters = {}) {
    const { limit = 50, offset = 0, ...rest } = filters;
    const normalized = String(query).trim().toLowerCase();
    const entries = (await getSearchIndex()).questions.filter((question) => {
      if (!sameValue(question.year, rest.year)) return false;
      if (!sameValue(question.source, rest.source)) return false;
      if (!sameValue(question.day, rest.day)) return false;
      if (!sameValue(question.area, rest.area)) return false;
      if (!sameValue(question.subject, rest.subject)) return false;
      if (!sameValue(question.language, rest.language)) return false;
      if (!sameValue(question.answer, rest.answer)) return false;
      if (!sameValue(question.hasImage, rest.hasImage)) return false;
      if (!normalized) return true;
      return [
        question.preview,
        question.subject,
        question.topic,
        question.area,
        question.language,
        question.source,
        question.year,
        question.number,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalized);
    });

    const safeLimit = Math.max(0, Math.min(Number(limit) || 0, 500));
    const safeOffset = Math.max(0, Number(offset) || 0);
    return {
      data: entries.slice(safeOffset, safeOffset + safeLimit),
      total: entries.length,
      limit: safeLimit,
      offset: safeOffset,
    };
  }

  function resolveAssetUrl(url) {
    // No export do Pages as imagens usam ./assets; no modo raiz usam /assets.
    // Em ambos os casos, resolvemos contra a base do acervo.
    if (url.startsWith('/assets/')) return new URL(url.slice(1), base).href;
    return new URL(url, base).href;
  }

  function imageUrl(url) {
    return resolveAssetUrl(url);
  }

  function resolveHtml(html) {
    return html.replace(
      /\b(src|href)=(["'])((?:\.\/|\/)?assets\/[^"']+)\2/g,
      (_match, attribute, quote, path) =>
        `${attribute}=${quote}${resolveAssetUrl(path)}${quote}`,
    );
  }

  return {
    baseUrl: base.href,
    getIndex,
    refresh,
    listExams,
    findExam,
    getExam,
    getQuestions,
    getSearchIndex,
    getQuestion,
    search,
    imageUrl,
    resolveHtml,
  };
}

export default createClient;
