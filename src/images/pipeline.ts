import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import sharp from 'sharp';
import { extractImageUrls, rewriteImageTag } from '../ingest/normalize.js';
import type { Storage } from './storage.js';

const USER_AGENT = 'enem-open-api-images/0.1 (open-source; github.com/Thg1337/API-VESTIBULAR)';

export interface ProcessedImage {
  originalUrl: string;
  webp: Buffer;
  hash: string;
  width: number;
  height: number;
  bytes: number;
  originalBytes: number;
  altText: string | null;
}

export async function downloadImage(url: string): Promise<Buffer> {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'image/*' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} ao baixar ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

export async function processImage(
  bytes: Buffer,
  originalUrl: string,
  altText: string | null,
): Promise<ProcessedImage> {
  const { data, info } = await sharp(bytes)
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true });

  return {
    originalUrl,
    webp: data,
    hash: createHash('sha256').update(data).digest('hex'),
    width: info.width,
    height: info.height,
    bytes: data.length,
    originalBytes: bytes.length,
    altText,
  };
}

export function assetKey(hash: string): string {
  return `${hash.slice(0, 2)}/${hash.slice(2)}.webp`;
}

function altForUrl(html: string, url: string): string | null {
  const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = html.match(new RegExp(`<img\\b[^>]*${escaped}[^>]*>`, 'i'));
  const alt = match?.[0]?.match(/\balt\s*=\s*"([^"]*)"/i)?.[1];
  return alt ?? null;
}

export interface ImagePipelineReport {
  dryRun: boolean;
  originals: number;
  images: number;
  uploaded: number;
  reused: number;
  bytes: number;
  failures: Array<{ questionId: number; url: string; reason: string }>;
}

export async function runImagePipeline(
  db: Database.Database,
  storage: Storage,
  confirm: boolean,
  reportsDir: string,
  limit = 0,
): Promise<ImagePipelineReport> {
  const rows = db
    .prepare('select id, statement_html from questions where has_image = 1 and statement_html like ?')
    .all('%<img%') as Array<{ id: number; statement_html: string }>;

  const findAsset = db.prepare('select url from assets where hash = ?');
  const insertAsset = db.prepare(`
    insert or ignore into assets (question_id, url, hash, alt_text, width, height, bytes, original_bytes)
    values (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const updateHtml = db.prepare('update questions set statement_html = ? where id = ?');

  const report: ImagePipelineReport = {
    dryRun: !confirm,
    originals: rows.length,
    images: 0,
    uploaded: 0,
    reused: 0,
    bytes: 0,
    failures: [],
  };
  const cache = new Map<string, ProcessedImage>();

  for (const row of rows) {
    const urls = extractImageUrls(row.statement_html);
    let html = row.statement_html;

    if (limit > 0 && report.images >= limit) break;
    for (const url of urls) {
      if (limit > 0 && report.images >= limit) break;
      try {
        let image = cache.get(url);
        if (!image) {
          image = await processImage(await downloadImage(url), url, altForUrl(html, url));
          cache.set(url, image);
        }
        report.images += 1;
        report.bytes += image.bytes;

        if (!confirm) continue;

        let newUrl: string;
        const existing = findAsset.get(image.hash) as { url: string } | undefined;
        if (existing) {
          newUrl = existing.url;
          report.reused += 1;
        } else {
          newUrl = await storage.put(assetKey(image.hash), image.webp);
          report.uploaded += 1;
        }
        insertAsset.run(
          row.id, newUrl, image.hash, image.altText, image.width, image.height,
          image.bytes, image.originalBytes,
        );
        html = rewriteImageTag(html, url, newUrl, image.altText ?? undefined);
      } catch (error) {
        // Falha: mantém a URL original no HTML e segue em frente.
        report.failures.push({
          questionId: row.id,
          url,
          reason: error instanceof Error ? error.message : String(error),
        });
      }
    }

    if (confirm && html !== row.statement_html) updateHtml.run(html, row.id);
  }

  // Alternativas cujo "texto" é a URL real de uma imagem (Fonte A: text=null + file).
  const alternativeRows = db
    .prepare("select id, question_id, text from alternatives where text like 'https://enem.dev/%'")
    .all() as Array<{ id: number; question_id: number; text: string }>;
  for (const alternative of alternativeRows) {
    if (limit > 0 && report.images >= limit) break;
    try {
      let image = cache.get(alternative.text);
      if (!image) {
        image = await processImage(await downloadImage(alternative.text), alternative.text, null);
        cache.set(alternative.text, image);
      }
      report.images += 1;
      report.bytes += image.bytes;
      if (!confirm) continue;

      let newUrl: string;
      const existing = findAsset.get(image.hash) as { url: string } | undefined;
      if (existing) {
        newUrl = existing.url;
        report.reused += 1;
      } else {
        newUrl = await storage.put(assetKey(image.hash), image.webp);
        report.uploaded += 1;
      }
      insertAsset.run(
        alternative.question_id,
        newUrl,
        image.hash,
        null,
        image.width,
        image.height,
        image.bytes,
        image.originalBytes,
      );
      db.prepare('update alternatives set text = ? where id = ?').run(newUrl, alternative.id);
    } catch (error) {
      report.failures.push({
        questionId: alternative.question_id,
        url: alternative.text,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }

  mkdirSync(resolve(reportsDir), { recursive: true });
  writeFileSync(
    resolve(reportsDir, 'imagens_falhas.md'),
    [
      '# Falhas no processamento de imagens',
      '',
      '| questão (id) | URL original | motivo |',
      '|---|---|---|',
      ...report.failures.map(
        (failure) => `| ${failure.questionId} | ${failure.url} | ${failure.reason.replace(/\|/g, '\\|')} |`,
      ),
      '',
    ].join('\n'),
  );

  return report;
}
