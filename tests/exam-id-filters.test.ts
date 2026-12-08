import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearRateLimitBuckets, createApp } from '../src/api/app.js';

interface InsertQuestion {
  externalId: string;
  examId: number;
  number: number;
  area: string;
  answer: string;
  verified?: number;
}

function fixtureDatabase(): Database.Database {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });

  const insertInstitution = sqlite.prepare(
    "insert into institutions (slug, name, publish, license_status) values (?, ?, 1, 'incerto')",
  );
  insertInstitution.run('fgv', 'FGV');
  insertInstitution.run('ufrn', 'UFRN');
  insertInstitution.run('fuvest', 'Fuvest');

  const insertExam = sqlite.prepare(
    'insert into exams (id, year, day, source, source_url, institution_id) values (?, ?, ?, ?, ?, ?)',
  );
  // ENEM/INEP: sem instituição e sem day.
  insertExam.run(20, 2026, null, 'inep', 'https://www.gov.br/inep/exemplo.pdf', null);
  // FGV 2026.2: institution_id aponta para fgv (id 1).
  insertExam.run(181, 2026, 2, 'fgv', 'https://fgv.br/exemplo.pdf', 1);
  // Fuvest 2026.1: institution_id aponta para fuvest (id 3).
  insertExam.run(300, 2026, 1, 'fuvest', 'https://fuvest.br/exemplo.pdf', 3);
  // UFRN 2011.1: institution_id aponta para ufrn (id 2).
  insertExam.run(121, 2011, 1, 'ufrn', 'https://ufrn.br/exemplo.pdf', 2);

  const insertQuestion = sqlite.prepare(
    `insert into questions
      (external_id, source, exam_id, number, area, language_key, statement_html,
       statement_text, answer, status, has_image, answer_verified, question_type)
     values (?, ?, ?, ?, ?, '', ?, ?, ?, 'ok', 0, ?, 'multipla_escolha')`,
  );
  const insertAlternative = sqlite.prepare(
    'insert into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)',
  );

  const questions: InsertQuestion[] = [
    {
      externalId: 'fgv:2026:2:1',
      examId: 181,
      number: 1,
      area: 'natureza',
      answer: 'A',
    },
    {
      externalId: 'fgv:2026:2:2',
      examId: 181,
      number: 2,
      area: 'natureza',
      answer: 'B',
    },
    {
      externalId: 'fgv:2026:2:3',
      examId: 181,
      number: 3,
      area: 'humanas',
      answer: 'C',
      verified: 0,
    },
    {
      externalId: 'inep:2026:1:1',
      examId: 20,
      number: 1,
      area: 'linguagens',
      answer: 'A',
    },
    {
      externalId: 'fuvest:2026:1:1',
      examId: 300,
      number: 1,
      area: 'matematica',
      answer: 'A',
    },
    {
      externalId: 'ufrn:2011:1:1',
      examId: 121,
      number: 1,
      area: 'humanas',
      answer: 'A',
    },
  ];

  for (const question of questions) {
    const statement = `Questão ${question.number} da prova ${question.examId}.`;
    const result = insertQuestion.run(
      question.externalId,
      question.externalId.split(':')[0],
      question.examId,
      question.number,
      question.area,
      `<p>${statement}</p>`,
      statement,
      question.answer,
      question.verified ?? 1,
    );
    const questionId = Number(result.lastInsertRowid);
    for (const letter of ['A', 'B', 'C', 'D', 'E']) {
      insertAlternative.run(
        questionId,
        letter,
        `Alternativa ${letter}`,
        letter === question.answer ? 1 : 0,
      );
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

function total(body: JsonBody): number {
  return (body.pagination as { total: number }).total;
}

function ids(body: JsonBody): number[] {
  return (body.data as Array<{ id: number }>).map((item) => item.id);
}

function errorCode(body: JsonBody): string {
  return (body.error as { code: string }).code;
}

describe('filtros de GET /v1/exams/id/{id}/questions', () => {
  it('rejeita source incompatível com 400 conflicting_filters', async () => {
    const { status, body } = await getJson('/v1/exams/id/181/questions?source=inep');
    expect(status).toBe(400);
    expect(errorCode(body)).toBe('conflicting_filters');
    expect(typeof (body.error as { message: string }).message).toBe('string');
  });

  it('aceita source compatível e mantém os filtros de questão', async () => {
    const { status, body } = await getJson('/v1/exams/id/181/questions?source=fgv');
    expect(status).toBe(200);
    expect(total(body)).toBe(3);
    expect((body.data as Array<{ examId: number }>).every((item) => item.examId === 181)).toBe(true);

    const porArea = await getJson('/v1/exams/id/181/questions?source=fgv&area=natureza');
    expect(porArea.status).toBe(200);
    expect(total(porArea.body)).toBe(2);
  });

  it('rejeita day incompatível, inclusive em prova sem day', async () => {
    expect((await getJson('/v1/exams/id/181/questions?day=1')).status).toBe(400);
    expect((await getJson('/v1/exams/id/181/questions?day=1')).body).toMatchObject({
      error: { code: 'conflicting_filters' },
    });

    const compativel = await getJson('/v1/exams/id/181/questions?day=2');
    expect(compativel.status).toBe(200);
    expect(total(compativel.body)).toBe(3);

    const semDay = await getJson('/v1/exams/id/20/questions?day=1');
    expect(semDay.status).toBe(400);
    expect(errorCode(semDay.body)).toBe('conflicting_filters');
  });

  it('rejeita examId diferente do id do caminho', async () => {
    const conflito = await getJson('/v1/exams/id/181/questions?examId=20');
    expect(conflito.status).toBe(400);
    expect(errorCode(conflito.body)).toBe('conflicting_filters');

    const compativel = await getJson('/v1/exams/id/181/questions?examId=181');
    expect(compativel.status).toBe(200);
    expect(total(compativel.body)).toBe(3);
  });

  it('aceita institution compatível e rejeita inep/ufrn na prova FGV', async () => {
    const fgv = await getJson('/v1/exams/id/181/questions?institution=fgv');
    expect(fgv.status).toBe(200);
    expect(total(fgv.body)).toBe(3);

    for (const institution of ['inep', 'ufrn']) {
      const { status, body } = await getJson(
        `/v1/exams/id/181/questions?institution=${institution}`,
      );
      expect(status).toBe(400);
      expect(errorCode(body)).toBe('conflicting_filters');
    }

    const ufrn = await getJson('/v1/exams/id/121/questions?institution=ufrn');
    expect(ufrn.status).toBe(200);
    expect(total(ufrn.body)).toBe(1);
  });

  it('rejeita institution em prova sem instituição (ENEM/INEP)', async () => {
    const { status, body } = await getJson('/v1/exams/id/20/questions?institution=inep');
    expect(status).toBe(400);
    expect(errorCode(body)).toBe('conflicting_filters');
  });

  it('aceita todos os filtros de seleção quando compatíveis', async () => {
    const { status, body } = await getJson(
      '/v1/exams/id/181/questions?examId=181&source=fgv&day=2&institution=fgv&limit=1&offset=1',
    );
    expect(status).toBe(200);
    expect(body.pagination).toEqual({ total: 3, limit: 1, offset: 1 });
    expect(ids(body)).toHaveLength(1);
  });

  it('mantém simulado e paginação dentro da prova', async () => {
    const { status, body } = await getJson('/v1/exams/id/181/questions?simulado=true');
    expect(status).toBe(200);
    expect(total(body)).toBe(2);
    expect(ids(body)).toEqual([1, 2]);
    expect((body.data as Array<{ simulado: boolean }>).every((item) => item.simulado)).toBe(true);

    const pagina = await getJson('/v1/exams/id/181/questions?source=fgv&limit=1&offset=2');
    expect(pagina.status).toBe(200);
    expect(pagina.body.pagination).toEqual({ total: 3, limit: 1, offset: 2 });
  });

  it('retorna 404 para prova inexistente', async () => {
    const { status, body } = await getJson('/v1/exams/id/999/questions');
    expect(status).toBe(404);
    expect(errorCode(body)).toBe('not_found');
  });
});

describe('rota por ano continua com o comportamento atual', () => {
  it('sem filtro seleciona a prova com day nulo', async () => {
    const { status, body } = await getJson('/v1/exams/2026/questions');
    expect(status).toBe(200);
    expect(total(body)).toBe(1);
    expect((body.data as Array<{ examId: number }>)[0]?.examId).toBe(20);
  });

  it('seleciona a prova do ano por examId, source ou institution', async () => {
    const porExamId = await getJson('/v1/exams/2026/questions?examId=181');
    expect(porExamId.status).toBe(200);
    expect(total(porExamId.body)).toBe(3);

    const porSource = await getJson('/v1/exams/2026/questions?source=fgv');
    expect(porSource.status).toBe(200);
    expect(total(porSource.body)).toBe(3);

    const porInstitution = await getJson('/v1/exams/2026/questions?institution=fgv');
    expect(porInstitution.status).toBe(200);
    expect(total(porInstitution.body)).toBe(3);
  });

  it('mantém o 404 quando examId não pertence ao ano', async () => {
    const { status, body } = await getJson('/v1/exams/2011/questions?examId=181');
    expect(status).toBe(404);
    expect(errorCode(body)).toBe('not_found');
  });
});
