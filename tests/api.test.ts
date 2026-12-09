import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearRateLimitBuckets, createApp } from '../src/api/app.js';
import { AssetSchema } from '../src/api/schemas.js';

function fixtureDatabase(): Database.Database {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });

  sqlite
    .prepare("insert into exams (year, day, source, source_url) values (2023, null, 'enem.dev', ?)")
    .run('https://api.enem.dev/v1/exams/2023');

  const insertQuestion = sqlite.prepare(`
    insert into questions
      (external_id, source, exam_id, number, area, subject, topic, language, language_key,
       statement_html, statement_text, answer, status, has_image, answer_verified)
    values (?, 'enem.dev', 1, ?, 'linguagens', 'Gramática', 'Sintaxe', null, '', ?, ?, 'A', 'ok', ?, 1)
  `);
  const insertAlternative = sqlite.prepare(
    'insert into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)',
  );

  for (let number = 1; number <= 2; number += 1) {
    insertQuestion.run(
      `2023:${number}:`,
      number,
      `<p>Enunciado sintético ${number}</p>`,
      `Enunciado sintético ${number}`,
      number === 1 ? 1 : 0,
    );
    for (const letter of ['A', 'B', 'C', 'D', 'E']) {
      insertAlternative.run(number, letter, `Alternativa sintética ${letter}`, letter === 'A' ? 1 : 0);
    }
  }

  const insertAsset = sqlite.prepare(
    `insert into assets
       (question_id, url, hash, alt_text, alternative_letter, width, height, bytes)
     values (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  // Asset comum: a coluna nullable permanece NULL.
  insertAsset.run(1, '/assets/aa/sintetica.webp', 'abc123', 'alt sintético', null, 1200, 600, 1234);
  // Figura de alternativa visual: preserva a letra da alternativa.
  insertAsset.run(
    2,
    '/assets/bb/alternativa-a.webp',
    'def456',
    'Figura da alternativa A',
    'A',
    800,
    400,
    4321,
  );
  return sqlite;
}

const db = fixtureDatabase();
const app = createApp(db);

beforeEach(() => clearRateLimitBuckets());

type JsonBody = Record<string, unknown>;

async function getJson(path: string): Promise<{ status: number; body: JsonBody; response: Response }> {
  const response = await app.request(path);
  const body = (await response.json()) as JsonBody;
  return { status: response.status, body, response };
}

function validateWithOpenApi(doc: Record<string, unknown>, path: string, body: unknown): void {
  const pointer = path.replace(/\//g, '~1');
  const schema = {
    ...doc,
    $ref: `#/paths/${pointer}/get/responses/200/content/application~1json/schema`,
  };
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  const validate = ajv.compile(schema);
  expect(validate(body), JSON.stringify(validate.errors)).toBe(true);
}

describe('endpoints v1 (banco SQLite em memória)', () => {
  it('GET /v1/exams', async () => {
    const { status, body } = await getJson('/v1/exams');
    expect(status).toBe(200);
    expect(body.data).toHaveLength(1);
    expect(body.pagination).toEqual({ total: 1, limit: 20, offset: 0 });
  });

  it('GET /v1/exams/:year', async () => {
    const { status, body } = await getJson('/v1/exams/2023');
    expect(status).toBe(200);
    expect(body.year).toBe(2023);
  });

  it('GET /v1/exams/:year/questions com filtros e paginação', async () => {
    const { status, body } = await getJson(
      '/v1/exams/2023/questions?limit=1&offset=1&area=linguagens',
    );
    expect(status).toBe(200);
    expect(body.data).toHaveLength(1);
    expect(body.pagination).toEqual({ total: 2, limit: 1, offset: 1 });
  });

  it('GET /v1/questions/:id', async () => {
    const { status, body } = await getJson('/v1/questions/1');
    expect(status).toBe(200);
    expect(body.alternatives).toHaveLength(5);
    expect(body.assets).toHaveLength(1);
    expect(body.answer).toBe('A');
  });

  it('expõe alternativeLetter null para assets existentes', async () => {
    const { status, body } = await getJson('/v1/questions/1');
    expect(status).toBe(200);
    const assets = body.assets as Array<Record<string, unknown>>;
    expect(assets).toHaveLength(1);
    expect(assets[0]).toHaveProperty('alternativeLetter', null);
  });

  it('expõe alternativeLetter da figura de alternativa visual', async () => {
    const { status, body } = await getJson('/v1/questions/2');
    expect(status).toBe(200);
    const assets = body.assets as Array<{ url: string; alternativeLetter: string | null }>;
    expect(assets).toHaveLength(1);
    expect(assets[0]?.url).toBe('/assets/bb/alternativa-a.webp');
    expect(assets[0]?.alternativeLetter).toBe('A');
  });

  it('GET /v1/questions/random', async () => {
    const { status, body } = await getJson('/v1/questions/random?area=linguagens&year=2023');
    expect(status).toBe(200);
    expect(body.area).toBe('linguagens');
  });

  it('GET /v1/subjects', async () => {
    const { status, body } = await getJson('/v1/subjects');
    expect(status).toBe(200);
    expect(body).toEqual([{ area: 'linguagens', subject: 'Gramática', topic: 'Sintaxe', total: 2 }]);
  });

  it('agrega subject com topic nulo e ignora subject vazio', async () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
    sqlite.prepare("insert into exams (year, day, source) values (2098, null, 'enem.dev')").run();
    const insert = sqlite.prepare(
      `insert into questions
        (external_id, exam_id, number, area, subject, topic, language, language_key,
         statement_html, statement_text)
       values (?, 1, ?, 'humanas', ?, ?, null, '', '<p>teste</p>', 'teste')`,
    );
    insert.run('2098:1:', 1, 'História', null);
    insert.run('2098:2:', 2, '   ', 'Tópico sem disciplina');

    const localApp = createApp(sqlite);
    const response = await localApp.request('/v1/subjects');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      { area: 'humanas', subject: 'História', topic: null, total: 1 },
    ]);
    sqlite.close();
  });

  it('filtra questões por subject e topic', async () => {
    const bySubject = await getJson('/v1/exams/2023/questions?subject=Gram%C3%A1tica');
    expect(bySubject.status).toBe(200);
    expect((bySubject.body.pagination as { total: number }).total).toBe(2);

    const byTopic = await getJson('/v1/exams/2023/questions?topic=Sintaxe');
    expect(byTopic.status).toBe(200);
    expect((byTopic.body.pagination as { total: number }).total).toBe(2);

    const both = await getJson(
      '/v1/exams/2023/questions?subject=Gram%C3%A1tica&topic=Sintaxe',
    );
    expect(both.status).toBe(200);
    expect((both.body.pagination as { total: number }).total).toBe(2);

    const none = await getJson('/v1/exams/2023/questions?subject=Gram%C3%A1tica&topic=Outro');
    expect(none.status).toBe(200);
    expect((none.body.pagination as { total: number }).total).toBe(0);
    expect(none.body.data).toEqual([]);
  });

  it('GET /v1/search via FTS5', async () => {
    const { status, body } = await getJson('/v1/search?q=sintetico');
    expect(status).toBe(200);
    expect((body.pagination as { total: number }).total).toBeGreaterThanOrEqual(1);
  });

  it('GET /v1/health', async () => {
    const { status, body } = await getJson('/v1/health');
    expect(status).toBe(200);
    expect(body).toEqual({ status: 'ok', exams: 1, questions: 2 });
  });

  it('retorna 404 para recursos inexistentes e 400 para entradas inválidas', async () => {
    expect((await getJson('/v1/exams/1999')).status).toBe(404);
    expect((await getJson('/v1/questions/999999')).status).toBe(404);
    expect((await getJson('/v1/nao-existe')).status).toBe(404);
    expect((await getJson('/v1/exams?limit=101')).status).toBe(400);
    expect((await getJson('/v1/exams/2023/questions?area=invalida')).status).toBe(400);
    expect((await getJson('/v1/search')).status).toBe(400);
    const notFound = (await getJson('/v1/exams/1999')).body as { error: { code: string } };
    expect(notFound.error.code).toBe('not_found');
  });

  it('envia ETag, Cache-Control, CORS e responde 304 com If-None-Match', async () => {
    const first = await app.request('/v1/exams');
    const etag = first.headers.get('ETag');
    expect(etag).toBeTruthy();
    expect(first.headers.get('Cache-Control')).toContain('max-age=');
    expect(first.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(first.headers.get('X-RateLimit-Limit')).toBe('60');

    const second = await app.request('/v1/exams', { headers: { 'If-None-Match': etag ?? '' } });
    expect(second.status).toBe(304);
    expect(second.headers.get('ETag')).toBe(etag);
    expect(second.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(await second.text()).toBe('');
    const preflight = await app.request('/v1/exams', {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://example.test',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'if-none-match, cache-control',
      },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('Access-Control-Allow-Headers')?.toLowerCase())
      .toContain('cache-control');
    for (const condition of ['*', `W/${etag}`, `"another", ${etag}`]) {
      const response = await app.request('/v1/exams', { headers: { 'If-None-Match': condition } });
      expect(response.status).toBe(304);
    }
    expect(first.headers.get('Access-Control-Expose-Headers')).toContain('ETag');
  });

  it('devolve language null quando o banco guarda string vazia', async () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
    sqlite.prepare("insert into exams (year, day, source) values (2099, null, 'enem.dev')").run();
    sqlite
      .prepare(
        `insert into questions
          (external_id, exam_id, number, area, language, language_key, statement_html, statement_text)
         values ('2099:1:', 1, 1, 'linguagens', '', '', '<p>teste</p>', 'teste')`,
      )
      .run();
    const localApp = createApp(sqlite);
    const response = await localApp.request('/v1/questions/1');
    const body = (await response.json()) as { language: string | null };
    expect(body.language).toBeNull();
    sqlite.close();
  });

  it('oculta instituicoes e questoes com publish = 0', async () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
    sqlite
      .prepare(
        "insert into institutions (slug, name, publish, license_status) values ('ufrn', 'UFRN', 0, 'incerto')",
      )
      .run();
    sqlite
      .prepare("insert into exams (year, day, source, institution_id) values (2013, 2, 'ufrn', 1)")
      .run();
    sqlite
      .prepare(
        `insert into questions
          (external_id, source, exam_id, number, area, language_key, statement_html, statement_text)
         values ('ufrn:2013:2:1', 'ufrn', 1, 1, 'humanas', '', '<p>teste</p>', 'teste')`,
      )
      .run();
    const localApp = createApp(sqlite);

    const health = (await (await localApp.request('/v1/health')).json()) as {
      exams: number;
      questions: number;
    };
    expect(health).toEqual({ status: 'ok', exams: 0, questions: 0 });
    expect(await (await localApp.request('/v1/institutions')).json()).toEqual([]);
    expect(await (await localApp.request('/v1/questions/1')).status).toBe(404);
    expect(
      await (await localApp.request('/v1/questions/random?institution=ufrn')).status,
    ).toBe(404);
    sqlite.close();
  });

  it('serve assets locais em /assets', async () => {
    const directory = resolve(process.cwd(), 'data', 'assets', '__test__');
    const file = resolve(directory, 'pixel.webp');
    mkdirSync(directory, { recursive: true });
    writeFileSync(file, Buffer.from('test'));
    const sqlite = new Database(':memory:');
    const localApp = createApp(sqlite);
    try {
      const response = await localApp.request('/assets/__test__/pixel.webp');
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('image/webp');
      expect(Buffer.from(await response.arrayBuffer()).toString()).toBe('test');
    } finally {
      sqlite.close();
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('gera OpenAPI 3.1 e valida cada resposta contra o schema gerado', async () => {
    const docResponse = await app.request('/openapi.json');
    const doc = (await docResponse.json()) as Record<string, unknown>;
    expect(doc.openapi).toBe('3.1.0');

    const cases: Array<[string, string]> = [
      ['/v1/exams', '/v1/exams'],
      ['/v1/exams/2023', '/v1/exams/{year}'],
      ['/v1/exams/id/1', '/v1/exams/id/{id}'],
      ['/v1/exams/2023/questions', '/v1/exams/{year}/questions'],
      ['/v1/exams/id/1/questions', '/v1/exams/id/{id}/questions'],
      ['/v1/questions/random', '/v1/questions/random'],
      ['/v1/questions/1', '/v1/questions/{id}'],
      ['/v1/subjects', '/v1/subjects'],
      ['/v1/search?q=sintetico', '/v1/search'],
      ['/v1/health', '/v1/health'],
    ];
    for (const [url, specPath] of cases) {
      const { status, body } = await getJson(url);
      expect(status).toBe(200);
      validateWithOpenApi(doc, specPath, body);
    }
  });
});

describe('contrato de assets de alternativa visual', () => {
  const baseAsset = {
    url: '/assets/aa/exemplo.webp',
    altText: null,
    width: 1200,
    height: 600,
    bytes: 1234,
  };

  it('AssetSchema aceita alternativeLetter nullable e letras A-E', () => {
    expect(AssetSchema.safeParse({ ...baseAsset, alternativeLetter: null }).success).toBe(true);
    for (const letter of ['A', 'B', 'C', 'D', 'E']) {
      expect(AssetSchema.safeParse({ ...baseAsset, alternativeLetter: letter }).success).toBe(true);
    }
  });

  it('AssetSchema rejeita letra inválida ou minúscula', () => {
    expect(AssetSchema.safeParse({ ...baseAsset, alternativeLetter: 'F' }).success).toBe(false);
    expect(AssetSchema.safeParse({ ...baseAsset, alternativeLetter: 'a' }).success).toBe(false);
    expect(AssetSchema.safeParse({ ...baseAsset, alternativeLetter: '' }).success).toBe(false);
  });

  it('Asset no OpenAPI mantém nullable e restringe as letras', async () => {
    const doc = (await (await app.request('/openapi.json')).json()) as Record<string, unknown>;
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    const validate = ajv.compile({ ...doc, $ref: '#/components/schemas/Asset' });

    expect(
      validate({ ...baseAsset, alternativeLetter: null }),
      JSON.stringify(validate.errors),
    ).toBe(true);
    expect(
      validate({ ...baseAsset, alternativeLetter: 'A' }),
      JSON.stringify(validate.errors),
    ).toBe(true);
    expect(validate({ ...baseAsset, alternativeLetter: 'F' })).toBe(false);
    expect(validate({ ...baseAsset, alternativeLetter: 'a' })).toBe(false);
  });

  it('migration 0006 cria a coluna e o CHECK de alternative_letter', () => {
    const columns = db.prepare("pragma table_info('assets')").all() as Array<{ name: string }>;
    expect(columns.map((column) => column.name)).toContain('alternative_letter');
    expect(() =>
      db
        .prepare(
          `insert into assets
             (question_id, url, hash, alt_text, alternative_letter, width, height, bytes)
           values (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(2, '/assets/bb/invalida.webp', 'invalida', null, 'F', 100, 100, 100),
    ).toThrow(/CHECK constraint failed/);
  });
});
