import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import sharp from 'sharp';
import { expect, it, vi } from 'vitest';
import { getQuestion } from '../src/api/repository.js';
import { runImagePipeline } from '../src/images/pipeline.js';

it('preserva as cinco letras da questão 645 e deduplica o arquivo mesmo após uma falha', async () => {
  const db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  migrate(drizzle(db), { migrationsFolder: resolve('drizzle') });
  db.exec(`
    insert into exams (id, year, source) values (1, 2020, 'enem.dev');
    insert into questions (
      id, exam_id, external_id, source, number, area, statement_html, statement_text, answer,
      answer_verified
    ) values (645, 1, '2020:93:', 'enem.dev', 93, 'natureza', '<p>Enunciado</p>', 'Enunciado', 'A', 1);
  `);
  const letters = ['A', 'B', 'C', 'D', 'E'];
  const urls = [
    '75495fcb-deab-4b98-880c-0b991cedea78',
    '12474393-81b2-41ea-8fff-a7eaa7eeff86',
    '2ccc28c6-075c-4a46-9cd1-7d5fac78c728',
    'c2f5972e-7f32-422d-b9d8-e825dbc2d343',
    '528211e6-f79f-4239-81f5-e13e6548786e',
  ].map((file) => `https://enem.dev/2020/questions/93/${file}.png`);
  const insertAlternative = db.prepare(
    'insert into alternatives (question_id, letter, text, is_correct) values (645, ?, ?, ?)',
  );
  letters.forEach((letter, index) => insertAlternative.run(letter, urls[index], index === 0 ? 1 : 0));
  db.exec(`
    create trigger reject_c before insert on assets when new.alternative_letter = 'C'
    begin select raise(abort, 'falha simulada'); end;
  `);
  const png = await sharp({
    create: { width: 8, height: 8, channels: 3, background: 'red' },
  }).png().toBuffer();
  const fetchMock = vi.fn(async () => new Response(Uint8Array.from(png)));
  vi.stubGlobal('fetch', fetchMock);
  const put = vi.fn(async (key: string) => `/assets/${key}`);
  const storage = { kind: 'local', put } as const;
  const scratch = resolve('data/tmp');
  mkdirSync(scratch, { recursive: true });
  const output = mkdtempSync(join(scratch, 'pipeline-test-'));

  try {
    expect(getQuestion(db, 645)?.hasImage).toBe(true);
    const first = await runImagePipeline(db, storage, true, output);
    expect(first.failures).toEqual([
      { questionId: 645, url: urls[2], reason: 'falha simulada' },
    ]);
    expect(getQuestion(db, 645)?.alternatives[2]?.text).toBe(urls[2]);

    db.exec('drop trigger reject_c');
    const resumed = await runImagePipeline(db, storage, true, output);
    expect(resumed).toMatchObject({ images: 1, uploaded: 0, reused: 1, failures: [] });
    const question = getQuestion(db, 645);
    expect(question?.hasImage).toBe(true);
    expect(question?.assets.map((asset) => asset.alternativeLetter).sort()).toEqual(letters);
    expect(new Set(question?.assets.map((asset) => asset.url)).size).toBe(1);
    expect(question?.alternatives.filter((alternative) => alternative.isCorrect).map((a) => a.letter))
      .toEqual(['A']);
    expect(put).toHaveBeenCalledTimes(1);
    expect(await runImagePipeline(db, storage, true, output)).toMatchObject({
      images: 0, uploaded: 0, reused: 0, failures: [],
    });
    expect(fetchMock).toHaveBeenCalledTimes(6);
  } finally {
    vi.unstubAllGlobals();
    db.close();
    rmSync(output, { recursive: true, force: true });
  }
});
