/**
 * Formato do `search-index.json` (versão 3).
 *
 * Regra comum de busca (REST e acervo estático):
 * - o texto é normalizado com NFD, sem marcas combinantes e em minúsculas;
 * - dígitos subscritos são tratados como dígitos comuns, como na visão da FTS5;
 * - a consulta é dividida em tokens `[\p{L}\p{N}\p{Co}]+`;
 * - todos os tokens precisam existir como tokens inteiros no enunciado;
 * - hífens, pontuação e acentos não fazem parte do token;
 * - filtros explícitos são comparações exatas e valem junto com o texto (AND).
 *
 * O FTS5 do SQLite usa o tokenizador `unicode61`, que remove acentos do
 * enunciado e não transforma símbolos matemáticos (`𝑎`) nem sobrescritos
 * (`²`) em ASCII. Por isso usamos NFD (e não NFKD): NFKD converteria esses
 * caracteres e criaria resultados que o FTS não encontra.
 *
 * Para a paridade ser exata, o tokenizador daqui reproduz também dois detalhes
 * do `unicode61`: caracteres de uso privado (`U+E000–U+F8FF`, resíduos de
 * extração de PDF) fazem parte do token, e as variantes de micro/phi/sigma
 * final são dobradas para a forma canônica (`µ→μ`, `ϕ→φ`, `ς→σ`).
 * `String#toLowerCase` sozinho não faz essas dobras.
 *
 * O índice não guarda mais o texto completo de cada questão. Ele guarda:
 * - uma linha compacta por questão (metadados, flags e prévia de 180 chars);
 * - um vocabulário ordenado de tokens;
 * - uma lista de postings por token, codificada em base64 de deltas LEB128.
 *
 * Assim o cliente encontra termos depois dos 180 caracteres da prévia sem
 * baixar o enunciado inteiro, e a primeira busca fica menor.
 */

export const SEARCH_INDEX_FORMAT_VERSION = 3;
export const SEARCH_INDEX_TOKENIZER = 'unicode61-nfd-lower-subscript-digits';
export const SEARCH_PREVIEW_LENGTH = 180;

export const SEARCH_ROW_FIELDS = [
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
] as const;

export type SearchRowField = (typeof SEARCH_ROW_FIELDS)[number];
export type SearchRow = Array<number | string | null>;

export interface SearchIndexEntry {
  id: number;
  examId: number;
  year: number;
  day: number | null;
  source: string;
  institution: string | null;
  number: number;
  area: string;
  subject: string | null;
  topic: string | null;
  language: string | null;
  answer: string | null;
  status: string;
  hasImage: boolean;
  answerVerified: boolean;
  questionType: string;
  simulado: boolean;
  statementText: string;
}

export interface SearchIndexDictionaries {
  source: Array<string | null>;
  institution: Array<string | null>;
  area: Array<string | null>;
  subject: Array<string | null>;
  topic: Array<string | null>;
  language: Array<string | null>;
  answer: Array<string | null>;
  status: Array<string | null>;
  questionType: Array<string | null>;
}

export interface SearchIndexV3 {
  formatVersion: typeof SEARCH_INDEX_FORMAT_VERSION;
  generatedAt: string;
  total: number;
  tokenizer: typeof SEARCH_INDEX_TOKENIZER;
  previewLength: number;
  rowFields: readonly SearchRowField[];
  dictionaries: SearchIndexDictionaries;
  questions: SearchRow[];
  vocabulary: string[];
  postings: string[];
}

const FLAG_HAS_IMAGE = 1;
const FLAG_ANSWER_VERIFIED = 2;
const FLAG_SIMULADO = 4;

const SEARCH_CASE_FOLD: Readonly<Record<string, string>> = {
  '\u00b5': '\u03bc', // µ (micro sign) -> μ (grega minúscula)
  '\u03c2': '\u03c3', // ς (sigma final) -> σ (sigma)
  '\u03d5': '\u03c6', // ϕ (phi símbolo) -> φ (phi)
};

export function normalizeSearchText(text: string): string {
  return text
    .replace(/[₀-₉]/g, (digit) => String(digit.charCodeAt(0) - 0x2080))
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[\u00b5\u03c2\u03d5]/g, (char) => SEARCH_CASE_FOLD[char] ?? char);
}

export function searchTokens(text: string): string[] {
  // \p{Co} = private-use: o unicode61 do FTS5 mantém esses caracteres dentro
  // do token; separá-los faria a busca estática divergir da REST.
  return normalizeSearchText(text).match(/[\p{L}\p{N}\p{Co}]+/gu) ?? [];
}

function previewOf(text: string, previewLength: number): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, previewLength);
}

function dictionary(values: Array<string | null>): {
  values: Array<string | null>;
  index: Map<string, number>;
} {
  const indexes = new Map<string, number>();
  const unique: Array<string | null> = [];
  for (const value of values) {
    const key = JSON.stringify(value);
    if (!indexes.has(key)) {
      indexes.set(key, unique.length);
      unique.push(value);
    }
  }
  return { values: unique, index: indexes };
}

function indexOf(map: Map<string, number>, value: string | null): number {
  const index = map.get(JSON.stringify(value));
  if (index === undefined) throw new Error(`Valor ausente no dicionário: ${String(value)}`);
  return index;
}

/**
 * Codifica uma lista ordenada de índices de questões como deltas LEB128 em
 * base64. O primeiro valor é absoluto; os seguintes são a diferença para o
 * anterior. Um token comum (`de`) vira uma sequência curta de deltas 1.
 */
export function encodePostings(indexes: number[]): string {
  const bytes: number[] = [];
  let previous = 0;
  for (const index of indexes) {
    let delta = index - previous;
    previous = index;
    while (delta >= 0x80) {
      bytes.push((delta & 0x7f) | 0x80);
      delta = Math.floor(delta / 128);
    }
    bytes.push(delta);
  }
  return Buffer.from(bytes).toString('base64');
}

export interface BuildSearchIndexOptions {
  generatedAt?: string;
  previewLength?: number;
}

export function buildSearchIndex(
  entries: SearchIndexEntry[],
  options: BuildSearchIndexOptions = {},
): SearchIndexV3 {
  const previewLength = options.previewLength ?? SEARCH_PREVIEW_LENGTH;
  const postingsByToken = new Map<string, number[]>();

  for (const [position, entry] of entries.entries()) {
    // A mesma palavra pode aparecer várias vezes; para a busca (AND de
    // tokens) basta uma ocorrência por questão.
    for (const token of new Set(searchTokens(entry.statementText))) {
      const postings = postingsByToken.get(token);
      if (postings) postings.push(position);
      else postingsByToken.set(token, [position]);
    }
  }

  const vocabulary = [...postingsByToken.keys()].sort();
  const postings = vocabulary.map((token) => encodePostings(postingsByToken.get(token) ?? []));

  const dictionaries: SearchIndexDictionaries = {
    source: [],
    institution: [],
    area: [],
    subject: [],
    topic: [],
    language: [],
    answer: [],
    status: [],
    questionType: [],
  };
  const source = dictionary(entries.map((entry) => entry.source));
  const institution = dictionary(entries.map((entry) => entry.institution));
  const area = dictionary(entries.map((entry) => entry.area));
  const subject = dictionary(entries.map((entry) => entry.subject));
  const topic = dictionary(entries.map((entry) => entry.topic));
  const language = dictionary(entries.map((entry) => entry.language));
  const answer = dictionary(entries.map((entry) => entry.answer));
  const status = dictionary(entries.map((entry) => entry.status));
  const questionType = dictionary(entries.map((entry) => entry.questionType));
  dictionaries.source = source.values;
  dictionaries.institution = institution.values;
  dictionaries.area = area.values;
  dictionaries.subject = subject.values;
  dictionaries.topic = topic.values;
  dictionaries.language = language.values;
  dictionaries.answer = answer.values;
  dictionaries.status = status.values;
  dictionaries.questionType = questionType.values;

  const questions: SearchRow[] = entries.map((entry) => {
    const flags =
      (entry.hasImage ? FLAG_HAS_IMAGE : 0) |
      (entry.answerVerified ? FLAG_ANSWER_VERIFIED : 0) |
      (entry.simulado ? FLAG_SIMULADO : 0);
    return [
      entry.id,
      entry.examId,
      entry.year,
      entry.day,
      indexOf(source.index, entry.source),
      indexOf(institution.index, entry.institution),
      entry.number,
      indexOf(area.index, entry.area),
      indexOf(subject.index, entry.subject),
      indexOf(topic.index, entry.topic),
      indexOf(language.index, entry.language),
      indexOf(answer.index, entry.answer),
      indexOf(status.index, entry.status),
      indexOf(questionType.index, entry.questionType),
      flags,
      previewOf(entry.statementText, previewLength),
    ];
  });

  return {
    formatVersion: SEARCH_INDEX_FORMAT_VERSION,
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    total: entries.length,
    tokenizer: SEARCH_INDEX_TOKENIZER,
    previewLength,
    rowFields: SEARCH_ROW_FIELDS,
    dictionaries,
    questions,
    vocabulary,
    postings,
  };
}
