import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
      1,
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

  it('hasImage é falso quando a flag legada existe sem imagem disponível', async () => {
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
      mkdirSync(join(tempRoot, 'scripts', 'static-fonts'), { recursive: true });
      for (const font of [
        'ibm-plex-sans-latin.woff2',
        'ibm-plex-mono-400-latin.woff2',
        'ibm-plex-mono-500-latin.woff2',
      ]) {
        writeFileSync(join(tempRoot, 'scripts', 'static-fonts', font), 'fixture');
      }

      const local = createFixture(join(tempRoot, 'data', 'enem.db'));
      local.db.exec(`
        insert into institutions (id, slug, name, publish) values (10, 'privada', 'Privada', 0);
        insert into exams (id, year, source, institution_id) values (10, 2030, 'fgv', 10);
        insert into questions (id, external_id, source, exam_id, number, area, statement_html, statement_text)
          values (10, 'privada:1', 'fgv', 10, 1, 'humanas',
            '<img src="/assets/7a/privada.webp">', 'Texto privado');
      `);
      local.db.close();
      mkdirSync(join(tempRoot, 'data', 'assets', '7a'), { recursive: true });
      for (const name of ['figura-2024.webp', 'privada.webp']) {
        writeFileSync(join(tempRoot, 'data', 'assets', '7a', name), 'fixture');
      }

      const assetBase = 'https://cdn.example.test/assets';
      const exportStatic = () => spawnSync(process.execPath, [tsxCli, exportScript], {
        cwd: tempRoot,
        encoding: 'utf8',
        timeout: 120_000,
        env: {
          ...process.env,
          DB_PATH: join(tempRoot, 'data', 'enem.db'),
          PUBLIC_ASSET_BASE_URL: assetBase,
          STATIC_COPY_ASSETS: 'true',
        },
      });
      const result = exportStatic();
      if (result.status !== 0) {
        throw new Error(`export-static falhou:\n${result.stdout}\n${result.stderr}`);
      }

      const outDir = join(tempRoot, 'dist-static');
      expect(existsSync(join(outDir, 'assets', '7a', 'figura-2024.webp'))).toBe(true);
      expect(existsSync(join(outDir, 'assets', '7a', 'privada.webp'))).toBe(false);
      const paths = JSON.parse(readFileSync(join(outDir, 'index.json'), 'utf8')) as {
        exams: Array<{ json: string }>; searchIndex: string;
      };
      const exported = JSON.parse(readFileSync(join(outDir, paths.exams[0]!.json), 'utf8')) as {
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
      expect(paths.exams).toHaveLength(1);
      expect(index.totalAssets).toBe(1);
      expect(index.totalQuestions).toBe(2);

      const search = JSON.parse(readFileSync(join(outDir, paths.searchIndex), 'utf8')) as {
        formatVersion: number;
        rowFields: string[];
        dictionaries: { questionType: Array<string | null> };
        questions: Array<Array<number | string | null>>;
      };
      expect(search.formatVersion).toBe(3);
      const field = (name: string): number => {
        const index = search.rowFields.indexOf(name);
        expect(index).toBeGreaterThanOrEqual(0);
        return index;
      };
      const idIndex = field('id');
      const flagsIndex = field('flags');
      const previewIndex = field('preview');
      const questionTypeIndex = field('questionType');
      const withAssetSearch = search.questions.find(
        (question) => question[idIndex] === local.withAsset,
      );
      expect(withAssetSearch).toBeDefined();
      const flags = Number(withAssetSearch?.[flagsIndex] ?? 0);
      expect((flags & 1) !== 0).toBe(true); // hasImage
      expect((flags & 2) !== 0).toBe(true); // answerVerified
      expect((flags & 4) !== 0).toBe(true); // simulado
      expect(withAssetSearch?.[previewIndex]).toBe('Questão com figura');
      expect(
        search.dictionaries.questionType[Number(withAssetSearch?.[questionTypeIndex])],
      ).toBe('multipla_escolha');

      const catalogBeforeFailure = readFileSync(join(outDir, 'index.json'));
      rmSync(join(tempRoot, 'data', 'assets', '7a', 'figura-2024.webp'));
      const failed = exportStatic();
      expect(failed.status).not.toBe(0);
      expect(failed.stderr).toContain('Asset público ausente ou vazio');
      expect(readFileSync(join(outDir, 'index.json'))).toEqual(catalogBeforeFailure);
      expect(existsSync(join(outDir, 'assets', '7a', 'figura-2024.webp'))).toBe(true);
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
