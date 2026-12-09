import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearRateLimitBuckets, createApp } from '../src/api/app.js';
import { getQuestion, getRandomQuestion, listQuestions } from '../src/api/repository.js';
import { mapQuestionForStaticExport } from '../src/api/static-export.js';
import {
  applyFuvest2021SharedContexts,
  extractSharedContext,
  FUVEST_2021_GROUPS,
} from '../scripts/fuvest-2021-shared-context.js';

function freshDatabase(): Database.Database {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
  return sqlite;
}

function insertExam(
  sqlite: Database.Database,
  year: number,
  day: number,
  source: string,
): number {
  sqlite
    .prepare('insert into exams (year, day, source) values (?, ?, ?)')
    .run(year, day, source);
  const row = sqlite
    .prepare('select id from exams where year = ? and day = ? and source = ?')
    .get(year, day, source) as { id: number };
  return row.id;
}

function insertQuestion(
  sqlite: Database.Database,
  examId: number,
  number: number,
  statementText: string,
  statementHtml: string,
): number {
  sqlite
    .prepare(
      `insert into questions
        (external_id, source, exam_id, number, area, language_key, statement_html,
         statement_text, answer, status, answer_verified, review_status)
       values (?, 'fuvest', ?, ?, 'linguagens', '', ?, ?, 'A', 'ok', 1, 'ok')`,
    )
    .run(`fuvest:${examId}:${number}`, examId, number, statementHtml, statementText);
  const row = sqlite
    .prepare('select id from questions where exam_id = ? and number = ?')
    .get(examId, number) as { id: number };
  return row.id;
}

function insertContext(
  sqlite: Database.Database,
  examId: number,
  slug: string,
  kind: string,
  title: string,
  start: number,
  end: number,
  statementText: string,
  statementHtml: string,
): number {
  sqlite
    .prepare(
      `insert into shared_contexts
        (exam_id, slug, kind, title, statement_html, statement_text, number_start, number_end)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(examId, slug, kind, title, statementHtml, statementText, start, end);
  const row = sqlite
    .prepare('select id from shared_contexts where exam_id = ? and slug = ?')
    .get(examId, slug) as { id: number };
  return row.id;
}

function linkContext(
  sqlite: Database.Database,
  questionId: number,
  contextId: number,
  role: string,
): void {
  sqlite
    .prepare('insert into question_shared_contexts (question_id, context_id, role) values (?, ?, ?)')
    .run(questionId, contextId, role);
}

interface ContextFixture {
  sqlite: Database.Database;
  app: ReturnType<typeof createApp>;
  exam2021Id: number;
  exam2022Id: number;
  holderId: number;
  dependentId: number;
  randomDependentId: number;
  contextId: number;
  randomContextId: number;
}

function contextFixture(): ContextFixture {
  const sqlite = freshDatabase();
  const exam2021Id = insertExam(sqlite, 2021, 1, 'fuvest');
  const exam2022Id = insertExam(sqlite, 2022, 1, 'fuvest');

  const holderId = insertQuestion(
    sqlite,
    exam2021Id,
    59,
    'TEXTO PARA AS QUESTÕES 59 E 60\n\nShared TikTok text.\n\nPrompt 59',
    '<p><strong>TEXTO PARA AS QUESTÕES 59 E 60</strong></p><p>Shared TikTok text.</p><p>Prompt 59</p>',
  );
  const dependentId = insertQuestion(
    sqlite,
    exam2021Id,
    60,
    'Prompt 60',
    '<p>Prompt 60</p>',
  );
  const randomDependentId = insertQuestion(
    sqlite,
    exam2022Id,
    74,
    'Prompt 74',
    '<p>Prompt 74</p>',
  );

  const contextId = insertContext(
    sqlite,
    exam2021Id,
    'fuvest-2021-q59-60',
    'texto',
    'TEXTO PARA AS QUESTÕES 59 E 60',
    59,
    60,
    'Shared TikTok text.',
    '<p>Shared TikTok text with <img src="/assets/test/context.webp"></p>',
  );
  linkContext(sqlite, holderId, contextId, 'holder');
  linkContext(sqlite, dependentId, contextId, 'dependent');

  const randomContextId = insertContext(
    sqlite,
    exam2022Id,
    'fuvest-2021-q72-74',
    'texto',
    'TEXTO PARA AS QUESTÕES 72 A 74',
    72,
    74,
    'Shared 72-74 text.',
    '<p>Shared 72-74 text.</p>',
  );
  linkContext(sqlite, randomDependentId, randomContextId, 'dependent');

  return {
    sqlite,
    app: createApp(sqlite),
    exam2021Id,
    exam2022Id,
    holderId,
    dependentId,
    randomDependentId,
    contextId,
    randomContextId,
  };
}

const fixture = contextFixture();
const app = createApp(fixture.sqlite);

beforeEach(() => clearRateLimitBuckets());

type JsonBody = Record<string, unknown>;

async function getJson(path: string): Promise<{ status: number; body: JsonBody }> {
  const response = await app.request(path);
  const body = (await response.json()) as JsonBody;
  return { status: response.status, body };
}

describe('contexto compartilhado da Fuvest 2021', () => {
  it('cria as tabelas e aplica a migration 0007 de forma idempotente', () => {
    const tables = fixture.sqlite
      .prepare("select name from sqlite_master where type = 'table'")
      .all() as Array<{ name: string }>;
    const names = tables.map((table) => table.name);
    expect(names).toEqual(expect.arrayContaining(['shared_contexts', 'question_shared_contexts']));

    const sql = readFileSync(
      resolve(process.cwd(), 'drizzle', '0007_fuvest_2021_shared_context.sql'),
      'utf8',
    );
    const statements = sql
      .split('--> statement-breakpoint')
      .map((statement) => statement.trim())
      .filter(Boolean);
    const sqlite = freshDatabase();
    for (let pass = 0; pass < 2; pass += 1) {
      for (const statement of statements) sqlite.exec(statement);
    }
    sqlite.close();
  });

  it('rejeita kind/role inválidos e faixa de números invertida', () => {
    expect(() =>
      fixture.sqlite
        .prepare(
          `insert into shared_contexts
            (exam_id, slug, kind, statement_html, statement_text, number_start, number_end)
           values (?, 'invalido', 'audio', '<p>x</p>', 'x', 1, 2)`,
        )
        .run(fixture.exam2021Id),
    ).toThrow(/CHECK constraint failed/);

    expect(() =>
      fixture.sqlite
        .prepare(
          `insert into shared_contexts
            (exam_id, slug, kind, statement_html, statement_text, number_start, number_end)
           values (?, 'invertido', 'texto', '<p>x</p>', 'x', 5, 4)`,
        )
        .run(fixture.exam2021Id),
    ).toThrow(/CHECK constraint failed/);

    expect(() =>
      fixture.sqlite
        .prepare(
          'insert into question_shared_contexts (question_id, context_id, role) values (?, ?, ?)',
        )
        .run(fixture.randomDependentId, fixture.contextId, 'outro'),
    ).toThrow(/CHECK constraint failed/);
  });

  it('entrega sharedContext só nas dependentes e preserva o enunciado da base', () => {
    const holder = getQuestion(fixture.sqlite, fixture.holderId);
    expect(holder?.sharedContext).toBeNull();
    expect(holder?.statementText).toContain('Shared TikTok text.');

    const dependent = getQuestion(fixture.sqlite, fixture.dependentId);
    expect(dependent?.statementText).toBe('Prompt 60');
    expect(dependent?.sharedContext).toMatchObject({
      id: fixture.contextId,
      kind: 'texto',
      title: 'TEXTO PARA AS QUESTÕES 59 E 60',
      statementText: 'Shared TikTok text.',
      questionNumbers: [59, 60],
    });

    const list = listQuestions(fixture.sqlite, { examId: fixture.exam2021Id }, 10, 0);
    const listed = list.data.find((question) => question.id === fixture.dependentId);
    expect(listed?.sharedContext?.statementText).toBe('Shared TikTok text.');
  });

  it('inclui o contexto na questão aleatória', () => {
    const random = getRandomQuestion(fixture.sqlite, { examId: fixture.exam2022Id });
    expect(random?.id).toBe(fixture.randomDependentId);
    expect(random?.sharedContext?.statementText).toBe('Shared 72-74 text.');
    expect(random?.sharedContext?.questionNumbers).toEqual([72, 73, 74]);
  });

  it('expõe o contexto em GET /v1/questions/:id, na lista e na aleatória', async () => {
    const byId = await getJson(`/v1/questions/${fixture.dependentId}`);
    expect(byId.status).toBe(200);
    expect(byId.body.sharedContext).toMatchObject({
      statementText: 'Shared TikTok text.',
      questionNumbers: [59, 60],
    });
    expect(byId.body.statementText).toBe('Prompt 60');

    const list = await getJson(`/v1/exams/2021/questions?examId=${fixture.exam2021Id}`);
    expect(list.status).toBe(200);
    const data = list.body.data as Array<Record<string, unknown>>;
    const listed = data.find((question) => question.id === fixture.dependentId);
    expect(listed).toBeDefined();
    expect((listed?.sharedContext as { statementText: string }).statementText).toBe(
      'Shared TikTok text.',
    );

    const random = await getJson(`/v1/questions/random?examId=${fixture.exam2022Id}`);
    expect(random.status).toBe(200);
    expect((random.body.sharedContext as { statementText: string }).statementText).toBe(
      'Shared 72-74 text.',
    );
  });

  it('valida a resposta da dependente contra o schema OpenAPI', async () => {
    const doc = (await (await app.request('/openapi.json')).json()) as Record<string, unknown>;
    const pointer = '/v1/questions/{id}'.replace(/\//g, '~1');
    const schema = {
      ...doc,
      $ref: `#/paths/${pointer}/get/responses/200/content/application~1json/schema`,
    };
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    const validate = ajv.compile(schema);
    const { body } = await getJson(`/v1/questions/${fixture.dependentId}`);
    expect(validate(body), JSON.stringify(validate.errors)).toBe(true);
  });

  it('preserva sharedContext no export e aplica a base de assets no HTML do contexto', () => {
    const question = getQuestion(fixture.sqlite, fixture.dependentId);
    expect(question).not.toBeNull();
    const exported = mapQuestionForStaticExport(question!, './assets');
    expect(exported.sharedContext?.statementText).toBe('Shared TikTok text.');
    expect(exported.sharedContext?.statementHtml).toBe(
      '<p>Shared TikTok text with <img src="./assets/test/context.webp"></p>',
    );
  });

  it('separa o material compartilhado do enunciado da base', () => {
    const spec = FUVEST_2021_GROUPS.find((group) => group.slug === 'fuvest-2021-q56-58');
    expect(spec).toBeDefined();
    const extracted = extractSharedContext(
      `${spec!.title}\n\nShared body.\n\nConforme o texto, um critério`,
      `<p><strong>${spec!.title}</strong></p><p>Shared body.</p>` +
        '<p>Conforme o texto, um critério</p>',
      spec!,
    );
    expect(extracted.statementText).toBe('Shared body.');
    expect(extracted.statementHtml).toBe('<p>Shared body.</p>');

    const semTitulo = FUVEST_2021_GROUPS.find((group) => group.slug === 'fuvest-2021-q59-60');
    const extractedSemTitulo = extractSharedContext(
      'Shared body.\n\nConforme o texto, um aspecto',
      '<p>Shared body.</p><p>Conforme o texto, um aspecto</p>',
      semTitulo!,
    );
    expect(extractedSemTitulo.statementText).toBe('Shared body.');
    expect(extractedSemTitulo.statementHtml).toBe('<p>Shared body.</p>');
  });

  it('script de dados é idempotente e liga holder/dependente', () => {
    const sqlite = freshDatabase();
    const examId = insertExam(sqlite, 2021, 1, 'fuvest');
    insertQuestion(
      sqlite,
      examId,
      59,
      'Shared TikTok text.\n\nFinancial Times. 5 February 2020. Adaptado.\n\n' +
        'Conforme o texto, um aspecto',
      '<p>Shared TikTok text.</p><p>Financial Times. 5 February 2020. Adaptado.</p>' +
        '<p>Conforme o texto, um aspecto</p>',
    );
    insertQuestion(sqlite, examId, 60, 'Prompt 60', '<p>Prompt 60</p>');

    const first = applyFuvest2021SharedContexts(sqlite, examId);
    const group = first.groups.find((item) => item.slug === 'fuvest-2021-q59-60');
    expect(group).toMatchObject({
      holderNumber: 59,
      dependentNumbers: [60],
      missingNumbers: [],
    });
    const context = sqlite
      .prepare("select id, statement_text from shared_contexts where slug = 'fuvest-2021-q59-60'")
      .get() as { id: number; statement_text: string };
    expect(context.statement_text).toBe(
      'Shared TikTok text.\n\nFinancial Times. 5 February 2020. Adaptado.',
    );

    const second = applyFuvest2021SharedContexts(sqlite, examId);
    const secondGroup = second.groups.find((item) => item.slug === 'fuvest-2021-q59-60');
    expect(secondGroup?.contextId).toBe(context.id);
    const links = sqlite
      .prepare('select count(*) as n from question_shared_contexts where context_id = ?')
      .get(context.id) as { n: number };
    expect(links.n).toBe(2);
    sqlite.close();
  });
});
