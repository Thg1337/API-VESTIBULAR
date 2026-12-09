import type { z } from '@hono/zod-openapi';
import type { QuestionSchema } from './schemas.js';

type Question = z.infer<typeof QuestionSchema>;

/** Aplica a base pública apenas em URLs locais de assets. */
export function withAssetBase(url: string, assetBase: string): string {
  if (!assetBase) return url;
  return url.replace(/^\.?\/assets\//, () => `${assetBase}/`);
}

/** Aplica a base pública em src/href de HTML de enunciado ou contexto. */
export function withAssetBaseInHtml(html: string, assetBase: string): string {
  if (!assetBase) return html;
  return html.replace(
    /\b(src|href)=(["'])\.?\/assets\//g,
    (_match, attribute: string, quote: string) => `${attribute}=${quote}${assetBase}/`,
  );
}

/**
 * Prepara uma questão para o export estático sem alterar o contrato:
 * o contexto compartilhado é preservado e suas URLs de asset recebem a mesma base.
 */
export function mapQuestionForStaticExport(question: Question, assetBase: string): Question {
  return {
    ...question,
    statementHtml: withAssetBaseInHtml(question.statementHtml, assetBase),
    sharedContext: question.sharedContext
      ? {
          ...question.sharedContext,
          statementHtml: withAssetBaseInHtml(question.sharedContext.statementHtml, assetBase),
        }
      : null,
    alternatives: question.alternatives.map((alternative) => ({
      ...alternative,
      text: withAssetBase(alternative.text, assetBase),
    })),
    assets: question.assets.map((asset) => ({
      ...asset,
      url: withAssetBase(asset.url, assetBase),
    })),
  };
}
