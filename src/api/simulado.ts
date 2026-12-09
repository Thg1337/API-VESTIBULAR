/**
 * Regras compartilhadas de elegibilidade para simulados.
 *
 * A lista de marcadores e o gerador da condição SQL vivem no mesmo módulo para
 * que `questionIsReadyForSimulado` (JavaScript) e o filtro `simulado=true`
 * (SQL) não divirjam.
 */

const PLACEHOLDER_TEXTS = [
  '[imagem]',
  '[imagem a]',
  '[imagem b]',
  '[imagem c]',
  '[imagem d]',
  '[imagem e]',
  '[figura]',
  '[gráfico]',
  '[grafico]',
  '[tabela]',
  '[foto]',
] as const;

const PLACEHOLDER_SET = new Set<string>(PLACEHOLDER_TEXTS);

function normalizeAlternativeText(text: string): string {
  return text.trim().toLowerCase();
}

export function isPlaceholderAlternativeText(text: string): boolean {
  return PLACEHOLDER_SET.has(normalizeAlternativeText(text));
}

/**
 * Uma alternativa tem conteúdo utilizável quando o texto, depois de removidos
 * os espaços nas pontas, não está vazio e não é apenas um marcador visual.
 * Expressões como `[OH⁻] < ...` não são marcadores: só há comparação exata.
 */
export function isUsableAlternativeText(text: string): boolean {
  const normalized = normalizeAlternativeText(text);
  return normalized.length > 0 && !PLACEHOLDER_SET.has(normalized);
}

// String.prototype.trim() remove mais que o espaço ASCII. O trim do SQLite,
// por padrão, remove apenas espaços; esta lista reproduz os mesmos caracteres
// para que a regra SQL e a regra JavaScript concordem também em casos extremos.
const JS_WHITESPACE_CODEPOINTS = [
  0x0009, 0x000a, 0x000b, 0x000c, 0x000d, 0x0020, 0x00a0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003,
  0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000,
  0xfeff,
] as const;

const SQL_TRIM_CHARACTERS = String.fromCodePoint(...JS_WHITESPACE_CODEPOINTS);

function sqlTrim(expression: string): string {
  return `trim(${expression}, '${SQL_TRIM_CHARACTERS}')`;
}

/**
 * O lower() do SQLite sem ICU só rebaixa ASCII; o toLowerCase() do JavaScript
 * rebaixa também caracteres acentuados. Para cada marcador, geramos as formas
 * que o lower() do SQLite pode devolver a partir de uma variante em caixa alta.
 */
function sqliteLowercaseVariants(value: string): string[] {
  let variants: string[] = [''];
  for (const character of value) {
    const upper = character.toUpperCase();
    const codePoint = character.codePointAt(0);
    const upperIsSingleCharacter = [...upper].length === 1;
    const canRemainUppercase =
      codePoint !== undefined && codePoint > 0x7f && upper !== character && upperIsSingleCharacter;
    const options = canRemainUppercase ? [character, upper] : [character];
    variants = variants.flatMap((prefix) => options.map((option) => prefix + option));
  }
  return variants;
}

const SQL_PLACEHOLDERS = [
  ...new Set(PLACEHOLDER_TEXTS.flatMap((text) => sqliteLowercaseVariants(text))),
];

export interface SimuladoCondition {
  sql: string;
  params: string[];
}

export function simuladoCondition(alias: string): SimuladoCondition {
  const trimmedText = sqlTrim('sa.text');
  const placeholders = SQL_PLACEHOLDERS.map(() => '?').join(', ');
  return {
    sql:
      `(${alias}.question_type = 'multipla_escolha' ` +
      `and not exists (select 1 from simulado_exclusions sx where sx.question_id = ${alias}.id) ` +
      `and ${alias}.status <> 'anulada' ` +
      `and ${alias}.answer_verified = 1 ` +
      `and ${alias}.answer is not null ` +
      `and (select count(*) from alternatives sa where sa.question_id = ${alias}.id) >= 2 ` +
      `and exists (select 1 from alternatives sa where sa.question_id = ${alias}.id and sa.letter = ${alias}.answer) ` +
      `and not exists (` +
      `select 1 from alternatives sa where sa.question_id = ${alias}.id ` +
      `and (${trimmedText} = '' or lower(${trimmedText}) in (${placeholders})) ` +
      `and not exists (select 1 from assets sat where sat.question_id = ${alias}.id and sat.alternative_letter = sa.letter)` +
      `))`,
    params: [...SQL_PLACEHOLDERS],
  };
}
