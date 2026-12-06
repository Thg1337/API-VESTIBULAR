import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { ExamBundle, SourceExamSummary, SourceQuestion } from './types.js';
import { examUrl, fetchJson, questionUrl } from './source-client.js';

const CACHE_DIR = resolve(process.cwd(), 'data', 'cache');

export function cachePath(year: number): string {
  return join(CACHE_DIR, `${year}.json.gz`);
}

export function readCache(year: number): ExamBundle | null {
  const path = cachePath(year);
  if (!existsSync(path)) return null;
  return JSON.parse(gunzipSync(readFileSync(path)).toString('utf8')) as ExamBundle;
}

function writeCache(bundle: ExamBundle): number {
  mkdirSync(CACHE_DIR, { recursive: true });
  const bytes = gzipSync(Buffer.from(JSON.stringify(bundle), 'utf8'), { level: 6 });
  writeFileSync(cachePath(bundle.year), bytes);
  return bytes.length;
}

export async function loadOrFetchExam(year: number): Promise<{ bundle: ExamBundle; cached: boolean }> {
  const cached = readCache(year);
  if (cached) return { bundle: cached, cached: true };

  const exam = await fetchJson<SourceExamSummary>(examUrl(year));
  const list = exam.questions ?? [];
  const questions: SourceQuestion[] = [];
  for (const item of list) {
    const question = await fetchJson<SourceQuestion>(questionUrl(year, item.index, item.language));
    questions.push(question);
  }

  const bundle: ExamBundle = { year, exam, questions };
  const bytes = writeCache(bundle);
  console.log(`Cache gravado: ${cachePath(year)} (${bytes} bytes, ${questions.length} questões)`);
  return { bundle, cached: false };
}
