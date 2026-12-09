/**
 * Cliente mínimo para o acervo estático publicado no GitHub Pages.
 *
 * Uso:
 *   import { createClient } from 'https://thg1337.github.io/API-VESTIBULAR/api-client.js';
 *   const api = createClient();
 *   const exam = await api.findExam({ year: 2026, source: 'fgv', day: 2 });
 *   const questions = await api.getQuestions(exam.id);
 *
 * A busca segue a mesma regra da API REST:
 * - normaliza NFD, remove acentos e caixa;
 * - cada termo precisa existir como token inteiro no enunciado;
 * - filtros explícitos são comparações exatas em AND com o texto.
 *
 * O índice v3 guarda postings compactos (base64 de deltas LEB128) em vez do
 * texto completo. Índices v1/v2 com `searchText` continuam aceitos.
 */

const DEFAULT_BASE = new URL('.', import.meta.url);

const DEFAULT_ROW_FIELDS = [
  'id',
  'examId',
  'year',
  'day',
  'source',
  'institution',
  'number',
  'area',
  'subject',
  'topic',
  'language',
  'answer',
  'status',
  'questionType',
  'flags',
  'preview',
];

const FLAG_HAS_IMAGE = 1;
const FLAG_ANSWER_VERIFIED = 2;
const FLAG_SIMULADO = 4;

function resolveBase(baseUrl) {
  const base = new URL(baseUrl || DEFAULT_BASE, DEFAULT_BASE);
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  return base;
}

function sameValue(actual, expected) {
  return expected === undefined || actual === expected;
}

const CASE_FOLD = {
  '\u00b5': '\u03bc', // µ (micro sign) -> μ
  '\u03c2': '\u03c3', // ς (sigma final) -> σ
  '\u03d5': '\u03c6', // ϕ (phi símbolo) -> φ
};

function normalize(value, foldSubscripts) {
  // NFD (não NFKD) acompanha o tokenizador unicode61 do FTS5: símbolos como
  // `𝑎` e `²` continuam sendo tokens próprios, em vez de virarem `a`/`2`.
  // As dobras abaixo reproduzem o case folding do unicode61.
  const text = String(value ?? '');
  const normalized = foldSubscripts
    ? text.replace(/[₀-₉]/g, (digit) => String(digit.charCodeAt(0) - 0x2080))
    : text;
  return normalized
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[\u00b5\u03c2\u03d5]/g, (char) => CASE_FOLD[char] ?? char);
}

function tokensOf(value, foldSubscripts = true) {
  // \p{Co} = private-use: o unicode61 mantém esses caracteres no token.
  return normalize(value, foldSubscripts).match(/[\p{L}\p{N}\p{Co}]+/gu) ?? [];
}

function isCompactIndex(index) {
  return (
    index !== null &&
    typeof index === 'object' &&
    Number(index.formatVersion) >= 3 &&
    Array.isArray(index.questions) &&
    Array.isArray(index.vocabulary) &&
    Array.isArray(index.postings)
  );
}

function decodePostings(encoded) {
  if (typeof encoded !== 'string' || encoded.length === 0) return [];

  const binary = atob(encoded);
  const values = [];
  let value = 0;
  let shift = 0;
  for (let index = 0; index < binary.length; index += 1) {
    const byte = binary.charCodeAt(index);
    value += (byte & 0x7f) * 2 ** shift;
    if (byte & 0x80) {
      shift += 7;
    } else {
      values.push(value);
      value = 0;
      shift = 0;
    }
  }

  let previous = 0;
  return values.map((delta) => {
    previous += delta;
    return previous;
  });
}

function intersectSorted(lists) {
  if (lists.length === 0) return [];
  const sorted = [...lists].sort((left, right) => left.length - right.length);
  let result = sorted[0] ?? [];
  for (let index = 1; index < sorted.length && result.length > 0; index += 1) {
    const other = new Set(sorted[index]);
    result = result.filter((value) => other.has(value));
  }
  return result;
}

function dictionaryValue(dictionaries, field, index) {
  const values = dictionaries[field];
  return Array.isArray(values) ? (values[index] ?? null) : null;
}

function rowToQuestion(row, dictionaries, positions) {
  const flag = row[positions.flags] ?? 0;
  return {
    id: row[positions.id],
    examId: row[positions.examId],
    year: row[positions.year],
    day: row[positions.day],
    source: dictionaryValue(dictionaries, 'source', row[positions.source]),
    institution: dictionaryValue(dictionaries, 'institution', row[positions.institution]),
    number: row[positions.number],
    area: dictionaryValue(dictionaries, 'area', row[positions.area]),
    subject: dictionaryValue(dictionaries, 'subject', row[positions.subject]),
    topic: dictionaryValue(dictionaries, 'topic', row[positions.topic]),
    language: dictionaryValue(dictionaries, 'language', row[positions.language]),
    answer: dictionaryValue(dictionaries, 'answer', row[positions.answer]),
    status: dictionaryValue(dictionaries, 'status', row[positions.status]),
    questionType: dictionaryValue(dictionaries, 'questionType', row[positions.questionType]),
    hasImage: (flag & FLAG_HAS_IMAGE) !== 0,
    answerVerified: (flag & FLAG_ANSWER_VERIFIED) !== 0,
    simulado: (flag & FLAG_SIMULADO) !== 0,
    preview: row[positions.preview],
  };
}

function matchesFilters(question, filters) {
  if (!sameValue(question.examId, filters.examId)) return false;
  if (!sameValue(question.year, filters.year)) return false;
  if (!sameValue(question.source, filters.source)) return false;
  if (!sameValue(question.institution, filters.institution)) return false;
  if (!sameValue(question.day, filters.day)) return false;
  if (!sameValue(question.area, filters.area)) return false;
  if (!sameValue(question.subject, filters.subject)) return false;
  if (!sameValue(question.topic, filters.topic)) return false;
  if (!sameValue(question.language, filters.language)) return false;
  if (!sameValue(question.answer, filters.answer)) return false;
  if (!sameValue(question.status, filters.status)) return false;
  if (!sameValue(question.hasImage, filters.hasImage)) return false;
  if (!sameValue(question.answerVerified, filters.answerVerified)) return false;
  if (!sameValue(question.questionType, filters.questionType)) return false;
  if (!sameValue(question.simulado, filters.simulado)) return false;
  return true;
}

/**
 * Ordem canonica da listagem (consulta vazia), identica a `listQuestions`:
 * ano desc, numero asc, idioma asc (null como '') e id asc como desempate.
 * Os tres primeiros campos ja existem em cada linha do indice v3; o id fecha
 * empates de provas diferentes com o mesmo ano/numero/idioma.
 */
function compareCanonical(left, right) {
  const yearDifference = Number(right.year) - Number(left.year);
  if (yearDifference !== 0) return yearDifference;
  const numberDifference = Number(left.number) - Number(right.number);
  if (numberDifference !== 0) return numberDifference;
  const leftLanguage = left.language ?? '';
  const rightLanguage = right.language ?? '';
  if (leftLanguage !== rightLanguage) return leftLanguage < rightLanguage ? -1 : 1;
  return Number(left.id) - Number(right.id);
}

/** Ordem canonica da busca textual, identica a `searchQuestions`: id asc. */
function compareById(left, right) {
  return Number(left.id) - Number(right.id);
}

class CatalogFileMissing extends Error {}

export function createClient(options = {}) {
  const base = resolveBase(options.baseUrl);
  const cache = new Map();
  const searchable = new WeakMap();
  let indexPromise = null;
  let refreshPromise = null;
  let compactCache = null;

  async function fetchJson(path, revalidate = false) {
    const url = new URL(path, base).href;
    if (!revalidate && cache.has(url)) return cache.get(url);

    const promise = (async () => {
      const response = await fetch(url, { cache: 'no-cache' });
      if (!response.ok) {
        const message = `Falha ao carregar ${url}: HTTP ${response.status}`;
        if (!revalidate && response.status === 404) throw new CatalogFileMissing(message);
        throw new Error(message);
      }
      return response.json();
    })();

    cache.set(url, promise);
    try {
      return await promise;
    } catch (error) {
      if (cache.get(url) === promise) cache.delete(url);
      throw error;
    }
  }

  function getIndex() {
    if (!indexPromise) {
      const pending = fetchJson('index.json', true).catch((error) => {
        // Uma falha de rede/HTTP nao pode envenenar o cliente: a proxima
        // chamada tenta de novo sem exigir refresh().
        if (indexPromise === pending) indexPromise = null;
        throw error;
      });
      indexPromise = pending;
    }
    return indexPromise;
  }

  async function refresh() {
    if (!refreshPromise) {
      cache.clear();
      indexPromise = null;
      compactCache = null;
      refreshPromise = getIndex().finally(() => { refreshPromise = null; });
    }
    return refreshPromise;
  }

  async function withCatalog(operation) {
    const pending = getIndex();
    const index = await pending;
    try {
      return await operation(index);
    } catch (error) {
      if (!(error instanceof CatalogFileMissing)) throw error;
      // O Pages pode aposentar arquivos da revisão anterior entre duas leituras.
      const updated = await (indexPromise === pending ? refresh() : getIndex());
      return operation(updated);
    }
  }

  async function listExams() {
    return (await getIndex()).exams;
  }

  function selectExam(exams, selector) {
    if (typeof selector === 'number' || typeof selector === 'string') {
      return exams.find((exam) => exam.id === Number(selector)) ?? null;
    }
    if (!selector || typeof selector !== 'object') {
      throw new TypeError('findExam espera um id ou { year, source, day }.');
    }
    return (
      exams.find(
        (exam) =>
          sameValue(exam.id, selector.id === undefined ? undefined : Number(selector.id)) &&
          sameValue(exam.year, selector.year) &&
          sameValue(exam.source, selector.source) &&
          sameValue(exam.day, selector.day),
      ) ?? null
    );
  }

  async function findExam(selector) {
    return selectExam(await listExams(), selector);
  }

  function loadExam(selector, catalog) {
    const exam = selectExam(catalog.exams, selector);
    if (!exam) {
      throw new Error(`Prova não encontrada: ${JSON.stringify(selector)}`);
    }
    return fetchJson(exam.json);
  }

  async function getExam(selector) {
    return withCatalog((catalog) => loadExam(selector, catalog));
  }

  async function getQuestions(selector) {
    return (await getExam(selector)).data;
  }

  function loadSearchIndex(catalog) {
    return fetchJson(catalog.searchIndex ?? 'search-index.json');
  }

  async function getSearchIndex() {
    return withCatalog(loadSearchIndex);
  }

  function getCompact(index) {
    if (compactCache && compactCache.index === index) return compactCache;

    const rowFields = Array.isArray(index.rowFields) ? index.rowFields : DEFAULT_ROW_FIELDS;
    const positions = Object.fromEntries(rowFields.map((field, position) => [field, position]));
    compactCache = {
      index,
      positions,
      dictionaries: index.dictionaries ?? {},
      vocabulary: new Map(index.vocabulary.map((token, position) => [token, position])),
      postings: new Map(),
      questions: new Map(),
    };
    return compactCache;
  }

  function compactQuestion(compact, position) {
    let question = compact.questions.get(position);
    if (!question) {
      question = rowToQuestion(
        compact.index.questions[position],
        compact.dictionaries,
        compact.positions,
      );
      compact.questions.set(position, question);
    }
    return question;
  }

  function compactCandidates(index, compact, tokens, all) {
    if (all) {
      return Array.from({ length: index.questions.length }, (_, position) => position);
    }
    if (tokens.length === 0) return [];

    const lists = [];
    for (const token of tokens) {
      const position = compact.vocabulary.get(token);
      if (position === undefined) return [];

      let list = compact.postings.get(token);
      if (!list) {
        list = decodePostings(index.postings[position]);
        compact.postings.set(token, list);
      }
      lists.push(list);
    }
    return intersectSorted(lists);
  }

  function legacyTokens(question) {
    let tokens = searchable.get(question);
    if (!tokens) {
      tokens = new Set(tokensOf(question.searchText ?? question.preview ?? ''));
      searchable.set(question, tokens);
    }
    return tokens;
  }

  function legacyCandidates(index, tokens, all) {
    const questions = Array.isArray(index.questions) ? index.questions : [];
    if (all) return questions;
    if (tokens.length === 0) return [];
    return questions.filter((question) => {
      const available = legacyTokens(question);
      return tokens.every((token) => available.has(token));
    });
  }

  async function loadQuestion(id, index) {
    let examId;
    if (index.questionMap) {
      const map = await fetchJson(index.questionMap);
      examId = map.questions[id];
    } else {
      const search = await loadSearchIndex(index);
      if (isCompactIndex(search)) {
        const compact = getCompact(search);
        const position = search.questions.findIndex(
          (row) => row[compact.positions.id] === id,
        );
        examId = position >= 0 ? compactQuestion(compact, position).examId : undefined;
      } else {
        examId = search.questions.find((question) => question.id === id)?.examId;
      }
    }
    if (!examId) throw new Error(`Questão não encontrada: ${id}`);
    const payload = await loadExam(examId, index);
    const question = payload.data.find((item) => item.id === id);
    if (!question) throw new Error(`Questão ${id} ausente no arquivo da prova ${examId}.`);
    return question;
  }

  async function getQuestion(id) {
    return withCatalog((catalog) => loadQuestion(Number(id), catalog));
  }

  async function search(query = '', filters = {}) {
    const { limit = 20, offset = 0, ...rest } = filters;
    const safeLimit = Number(limit);
    const safeOffset = Number(offset);
    if (!Number.isInteger(safeLimit) || safeLimit < 1 || safeLimit > 100 ||
        !Number.isSafeInteger(safeOffset) || safeOffset < 0) {
      throw new RangeError('Use limit entre 1 e 100 e offset inteiro não negativo.');
    }
    const index = await getSearchIndex();
    const all = String(query ?? '').trim().length === 0;
    const compactIndex = isCompactIndex(index);
    const foldSubscripts = !compactIndex || index.tokenizer === 'unicode61-nfd-lower-subscript-digits';
    const tokens = [...new Set(tokensOf(query, foldSubscripts))];
    const matched = [];

    if (compactIndex) {
      const compact = getCompact(index);
      for (const position of compactCandidates(index, compact, tokens, all)) {
        const question = compactQuestion(compact, position);
        if (matchesFilters(question, rest)) matched.push(question);
      }
    } else {
      for (const question of legacyCandidates(index, tokens, all)) {
        if (matchesFilters(question, rest)) matched.push(question);
      }
    }

    // Consulta vazia segue a listagem (ano desc, numero, idioma, id);
    // consulta com texto segue a busca FTS (id asc). Ordenar antes de paginar
    // garante que offset/limit cortem exatamente a mesma sequencia da REST.
    matched.sort(all ? compareCanonical : compareById);
    return {
      data: matched.slice(safeOffset, safeOffset + safeLimit),
      total: matched.length,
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
