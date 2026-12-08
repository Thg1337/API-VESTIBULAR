import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearRateLimitBuckets, createApp } from '../src/api/app.js';
import { getQuestion } from '../src/api/repository.js';

interface Fixture {
  db: Database.Database;
  withAsset: number;
  withoutAsset: number;
}

interface ApiAsset {
  url: string;
  altText: string | null;
  alternativeLetter: string | null;
  width: number;
  height: number;
  bytes: number;
}

interface ApiQuestion {
  id: number;
  hasImage: boolean;
  statementHtml: string;
  assets: ApiAsset[];
}

interface ApiQuestionList {
  data: ApiQuestion[];
  pagination: { total: number; limit: number; offset: number };
}

function createFixture(filename = ':memory:'): Fixture {
  const db = new Database(filename);
  db.pragma('foreign_keys = ON');
  migrate(drizzle(db), { migrationsFolder: resolve(process.cwd(), 'drizzle') });

  const examId = Number(
    db
      .prepare("insert into exams (year, day, source, source_url) values (2024, null, 'inep', ?)")
      .run('https://www.gov.br/inep/pt-br/areas-de-atuacao/enem/provas-e-gabaritos/2024')
      .lastInsertRowid,
  );

  const insertQuestion = db.prepare(`
    insert into questions
      (external_id, source, exam_id, number, area, language, language_key,
       statement_html, statement_text, answer, status, has_image, answer_verified)
    values (?, 'inep', ?, ?, ?, null, '', ?, ?, 'A', 'ok', ?, 1)
  `);

  const withAsset = Number(
    insertQuestion.run(
      'inep:2024:1:',
      examId,
      1,
      'natureza',
      '<p>Questão com figura</p><p><img src="/assets/7a/figura-2024.webp" alt="Gráfico"></p>',
      'Questão com figura',
      1,
    ).lastInsertRowid,
  );
  const withoutAsset = Number(
    insertQuestion.run(
      'inep:2024:2:',
      examId,
      2,
      'natureza',
      '<p>Questão sem figura</p>',
      'Questão sem figura',
      0,
    ).lastInsertRowid,
  );

  const insertAlternative = db.prepare(
    'insert into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)',
  );
  for (const letter of ['A', 'B', 'C', 'D', 'E']) {
    insertAlternative.run(withAsset, letter, `Alternativa ${letter}`, letter === 'A' ? 1 : 0);
  }

  db.prepare(
    `
    insert into assets
      (question_id, url, hash, alt_text, alternative_letter, width, height, bytes, original_bytes)
    values (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    withAsset,
    '/assets/7a/figura-2024.webp',
    'hash-inep-2024-1',
    'Gráfico de barras',
    'B',
    1200,
    800,
    54_321,
    120_000,
  );

  return { db, withAsset, withoutAsset };
}

const fixture = createFixture();
const app = createApp(fixture.db);

const expectedAsset: ApiAsset = {
  url: '/assets/7a/figura-2024.webp',
  altText: 'Gráfico de barras',
  alternativeLetter: 'B',
  width: 1200,
  height: 800,
  bytes: 54_321,
};

beforeEach(() => clearRateLimitBuckets());

describe('assets de questões INEP 2024', () => {
  it('repositório retorna url, alternativeLetter e hasImage = true', () => {
    const question = getQuestion(fixture.db, fixture.withAsset);

    expect(question?.hasImage).toBe(true);
    expect(question?.assets).toEqual([expectedAsset]);
  });

  it('API retorna o asset na questão e na lista da prova', async () => {
    const detail = await app.request(`/v1/questions/${fixture.withAsset}`);
    expect(detail.status).toBe(200);
    const body = (await detail.json()) as ApiQuestion;
    expect(body.hasImage).toBe(true);
    expect(body.assets).toEqual([expectedAsset]);
    expect(body.assets[0]?.alternativeLetter).toBe('B');

    const list = await app.request('/v1/exams/2024/questions?source=inep');
    expect(list.status).toBe(200);
    const listBody = (await list.json()) as ApiQuestionList;
    expect(listBody.pagination.total).toBe(2);
    const listed = listBody.data.find((question) => question.id === fixture.withAsset);
    expect(listed?.hasImage).toBe(true);
    expect(listed?.assets).toEqual([expectedAsset]);
  });

  it('hasImage é falso e assets é vazio quando não há asset', async () => {
    const question = getQuestion(fixture.db, fixture.withoutAsset);
    expect(question?.hasImage).toBe(false);
    expect(question?.assets).toEqual([]);

    const response = await app.request(`/v1/questions/${fixture.withoutAsset}`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as ApiQuestion;
    expect(body.hasImage).toBe(false);
    expect(body.assets).toEqual([]);
  });
});

describe('export estático de assets', () => {
  it('inclui assets e reescreve a URL quando PUBLIC_ASSET_BASE_URL está definido', () => {
    const root = process.cwd();
    const tsxCli = resolve(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');
    const exportScript = resolve(root, 'scripts', 'export-static.ts');
    const tempRoot = mkdtempSync(join(tmpdir(), 'enem-export-static-'));

    try {
      mkdirSync(join(tempRoot, 'data'), { recursive: true });
      mkdirSync(join(tempRoot, 'scripts'), { recursive: true });
      writeFileSync(
        join(tempRoot, 'scripts', 'static-index.html'),
        '<!doctype html><title>fixture</title>',
      );
      writeFileSync(join(tempRoot, 'scripts', 'static-api-client.js'), 'export {};\n');

      const local = createFixture(join(tempRoot, 'data', 'enem.db'));
      local.db.close();

      const assetBase = 'https://cdn.example.test/assets';
      const result = spawnSync(process.execPath, [tsxCli, exportScript], {
        cwd: tempRoot,
        encoding: 'utf8',
        timeout: 120_000,
        env: {
          ...process.env,
          PUBLIC_ASSET_BASE_URL: assetBase,
          STATIC_COPY_ASSETS: 'false',
        },
      });
      if (result.status !== 0) {
        throw new Error(`export-static falhou:\n${result.stdout}\n${result.stderr}`);
      }

      const outDir = join(tempRoot, 'dist-static');
      const exported = JSON.parse(readFileSync(join(outDir, '2024-inep-unico-1.json'), 'utf8')) as {
        data: ApiQuestion[];
      };
      expect(exported.data).toHaveLength(2);

      const withAsset = exported.data.find((question) => question.id === local.withAsset);
      expect(withAsset?.hasImage).toBe(true);
      expect(withAsset?.assets).toHaveLength(1);
      expect(withAsset?.assets[0]).toMatchObject({
        url: 'https://cdn.example.test/assets/7a/figura-2024.webp',
        alternativeLetter: 'B',
      });
      expect(withAsset?.statementHtml).toContain(
        'src="https://cdn.example.test/assets/7a/figura-2024.webp"',
      );

      const withoutAsset = exported.data.find((question) => question.id === local.withoutAsset);
      expect(withoutAsset?.hasImage).toBe(false);
      expect(withoutAsset?.assets).toEqual([]);

      const index = JSON.parse(readFileSync(join(outDir, 'index.json'), 'utf8')) as {
        assetBase: string;
        totalAssets: number;
        totalQuestions: number;
      };
      expect(index.assetBase).toBe(assetBase);
      expect(index.totalAssets).toBe(1);
      expect(index.totalQuestions).toBe(2);

      const search = JSON.parse(readFileSync(join(outDir, 'search-index.json'), 'utf8')) as {
        questions: Array<{
          id: number;
          hasImage: boolean;
          searchText: string;
          answerVerified: boolean;
          questionType: string;
          simulado: boolean;
        }>;
      };
      const withAssetSearch = search.questions.find(
        (question) => question.id === local.withAsset,
      );
      expect(withAssetSearch?.hasImage).toBe(true);
      expect(withAssetSearch?.searchText).toBe('questao com figura');
      expect(withAssetSearch?.answerVerified).toBe(true);
      expect(withAssetSearch?.questionType).toBe('multipla_escolha');
      expect(withAssetSearch?.simulado).toBe(true);
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
