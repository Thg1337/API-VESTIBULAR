import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import type { SourceQuestion } from './types.js';

const ALLOWED_TAGS = [
  'p', 'br', 'b', 'strong', 'i', 'em', 'u', 'sub', 'sup', 'img',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
  'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'span',
];

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: {
    img: ['src', 'alt', 'width', 'height'],
    a: ['href', 'title'],
    td: ['colspan', 'rowspan'],
    th: ['colspan', 'rowspan'],
  },
  allowedSchemes: ['http', 'https'],
  allowedSchemesAppliedToAttributes: ['href', 'src'],
  disallowedTagsMode: 'discard',
  nonTextTags: ['script', 'style', 'textarea', 'option'],
};

/**
 * A Fonte A usa `context` para o texto principal e, em muitas questões, deixa esse campo nulo
 * e coloca o enunciado em `alternativesIntroduction`. Concatenar os dois campos reais preserva
 * o conteúdo sem inventar nada.
 */
export function statementMarkdown(question: SourceQuestion): string {
  return [question.context, question.alternativesIntroduction]
    .filter((part): part is string => Boolean(part && part.trim() !== ''))
    .join('\n\n');
}

export function statementToHtml(markdown: string | null): string {
  const raw = marked.parse(markdown ?? '', { async: false, gfm: true }) as string;
  return sanitizeHtml(raw, SANITIZE_OPTIONS);
}

export function statementToText(markdown: string | null): string {
  return (markdown ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`|>|\*/g, '')
    .replace(/\[|\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractImageUrls(html: string): string[] {
  const urls: string[] = [];
  const pattern = /<img\b[^>]*?\bsrc\s*=\s*"([^"]+)"/gi;
  for (const match of html.matchAll(pattern)) {
    const url = match[1];
    if (url) urls.push(url);
  }
  return [...new Set(urls)];
}

export function rewriteImageTag(
  html: string,
  originalUrl: string,
  newUrl: string,
  altText?: string,
): string {
  const escaped = originalUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(<img\\b[^>]*?\\bsrc\\s*=\\s*")${escaped}(")`, 'gi');
  return html.replace(pattern, (_full, prefix: string, suffix: string) => {
    const alt = altText === undefined ? '' : ` alt="${altText.replace(/"/g, '&quot;')}"`;
    return `${prefix}${newUrl}${suffix.replace(/^"/, `"${alt}`)}`;
  });
}
