import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearRateLimitBuckets, createApp } from '../src/api/app.js';
import { listQuestions } from '../src/api/repository.js';

function fixtureDatabase(): Database.Database {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });

  const insertInstitution = sqlite.prepare(
    'insert into institutions (slug, name, publish, license_status) values (?, ?, 1, ?)',
  );
  insertInstitution.run('fgv', 'FGV', 'incerto');
  insertInstitution.run('ufrn', 'UFRN', 'incerto');

  const insertExam = sqlite.prepare(
    'insert into exams (year, day, source, source_url, institution_id) values (?, ?, ?, ?, ?)',
  );
  insertExam.run(2027, 1, 'fgv', 'https://vestibular.fgv.br/exemplo.zip', 1);
  insertExam.run(2011, 1, 'ufrn', 'https://www.comperve.ufrn.br/exemplo-dia1.pdf', 2);
  insertExam.run(2011, 2, 'ufrn', 'https://www.comperve.ufrn.br/exemplo-dia2.pdf', 2);
  insertExam.run(2012, null, 'enem.dev', 'https://api.enem.dev/v1/exams/2012', null);
  insertExam.run(2012, 1, 'ufrn', 'https://www.comperve.ufrn.br/exemplo-2012.pdf', 2);

  const insertQuestion = sqlite.prepare(
    `insert into questions
      (external_id, source, exam_id, number, area, language_key, statement_html,
       statement_text, answer, status, has_image, answer_verified)
     values (?, ?, ?, 1, ?, '', ?, ?, 'A', 'ok', 0, 1)`,
  );
  insertQuestion.run(
    'fgv:2027:1:1',
    'fgv',
    1,
    'matematica',
    '<p>Questao FGV sintetica</p>',
    'Questao FGV sintetica',
  );
  insertQuestion.run(
    'enem:2012:1:1',
    'enem.dev',
    4,
    'linguagens',
    '<p>Questao ENEM sintetica</p>',
    'Questao ENEM sintetica',
  );
  insertQuestion.run(
    'ufrn:2012:1:1',
    'ufrn',
    5,
    'humanas',
    '<p>Questao UFRN sintetica</p>',
    'Questao UFRN sintetica',
  );
  insertQuestion.run(
    'ufrn:2011:1:1',
    'ufrn',
    2,
    'linguagens',
    '<p>Questao UFRN 2011 dia 1</p>',
    'Questao UFRN 2011 dia 1',
  );
  insertQuestion.run(
    'ufrn:2011:2:1',
    'ufrn',
    3,
    'humanas',
    '<p>Questao UFRN 2011 dia 2</p>',
    'Questao UFRN 2011 dia 2',
  );

  const insertAlternative = sqlite.prepare(
    'insert into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)',
  );
  for (const questionId of [1, 2, 3, 4, 5]) {
    for (const letter of ['A', 'B', 'C', 'D', 'E']) {
      insertAlternative.run(questionId, letter, `Alternativa ${letter}`, letter === 'A' ? 1 : 0);
    }
  }

  return sqlite;
}

const db = fixtureDatabase();
const app = createApp(db);

beforeEach(() => clearRateLimitBuckets());

type JsonBody = Record<string, unknown>;

async function getJson(path: string): Promise<{ status: number; body: JsonBody }> {
  const response = await app.request(path);
  const body = (await response.json()) as JsonBody;
  return { status: response.status, body };
}

describe('consultas por ano com mais de uma banca', () => {
  it('retorna a unica prova do ano sem filtro', async () => {
    const { status, body } = await getJson('/v1/exams/2027');
    expect(status).toBe(200);
    expect(body).toMatchObject({ year: 2027, day: 1, source: 'fgv' });
  });

  it('filtra a prova por instituicao', async () => {
    const { status, body } = await getJson('/v1/exams/2027?institution=fgv');
    expect(status).toBe(200);
    expect(body).toMatchObject({ year: 2027, source: 'fgv' });
  });

  it('lista as questoes da prova filtrada por instituicao', async () => {
    const { status, body } = await getJson('/v1/exams/2027/questions?institution=fgv');
    expect(status).toBe(200);
    expect((body.pagination as { total: number }).total).toBe(1);
    expect((body.data as Array<{ area: string }>)[0]?.area).toBe('matematica');
  });

  it('nao escolhe arbitrariamente quando o ano tem varias provas', async () => {
    expect((await getJson('/v1/exams/2011')).status).toBe(404);
  });

  it('aceita filtro de dia quando o ano tem varias provas da mesma banca', async () => {
    const { status, body } = await getJson('/v1/exams/2011?institution=ufrn&day=2');
    expect(status).toBe(200);
    expect(body).toMatchObject({ year: 2011, day: 2, source: 'ufrn' });
  });

  it('lista somente as questoes do dia escolhido quando a banca tem duas provas', async () => {
    const day1 = await getJson('/v1/exams/2011/questions?institution=ufrn');
    expect(day1.status).toBe(200);
    expect((day1.body.pagination as { total: number }).total).toBe(1);
    expect((day1.body.data as Array<{ statementText: string }>)[0]?.statementText).toBe(
      'Questao UFRN 2011 dia 1',
    );

    const day2 = await getJson('/v1/exams/2011/questions?institution=ufrn&day=2');
    expect(day2.status).toBe(200);
    expect((day2.body.pagination as { total: number }).total).toBe(1);
    expect((day2.body.data as Array<{ statementText: string }>)[0]?.statementText).toBe(
      'Questao UFRN 2011 dia 2',
    );
  });

  it('nao mistura bancas ao listar questoes de um ano com ENEM e UFRN', async () => {
    const { status, body } = await getJson('/v1/exams/2012/questions');
    expect(status).toBe(200);
    expect((body.pagination as { total: number }).total).toBe(1);
    expect((body.data as Array<{ area: string }>)[0]?.area).toBe('linguagens');
  });

  it('filtra por examId exato para o export estatico', () => {
    const day2 = listQuestions(db, { examId: 3 }, 10, 0);
    expect(day2.pagination.total).toBe(1);
    expect(day2.data[0]?.examId).toBe(3);
    expect(day2.data[0]?.statementText).toBe('Questao UFRN 2011 dia 2');
  });
});
