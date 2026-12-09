import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearRateLimitBuckets, createApp } from '../src/api/app.js';
import { toFtsQuery } from '../src/api/repository.js';

interface InsertQuestion {
  externalId: string;
  examId: number;
  number: number;
  area: string;
  statement: string;
  answer: string;
  verified?: number;
  status?: string;
}

function fixtureDatabase(): Database.Database {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  migrate(drizzle(sqlite), { migrationsFolder: resolve(process.cwd(), 'drizzle') });

  sqlite
    .prepare("insert into institutions (slug, name, publish, license_status) values ('fuvest', 'Fuvest', 1, 'incerto')")
    .run();
  sqlite
    .prepare("insert into institutions (slug, name, publish, license_status) values ('inep', 'INEP', 1, 'incerto')")
    .run();

  const insertExam = sqlite.prepare(
    'insert into exams (year, day, source, source_url, institution_id) values (?, ?, ?, ?, ?)',
  );
  insertExam.run(2021, 1, 'fuvest', 'https://www.fuvest.br/exemplo.pdf', 1);
  insertExam.run(2021, null, 'enem.dev', 'https://api.enem.dev/v1/exams/2021', 2);

  const insertQuestion = sqlite.prepare(
    `insert into questions
      (external_id, source, exam_id, number, area, language_key, statement_html,
       statement_text, answer, status, has_image, answer_verified, question_type)
     values (?, ?, ?, ?, ?, '', ?, ?, ?, ?, 0, ?, 'multipla_escolha')`,
  );
  const insertAlternative = sqlite.prepare(
    'insert into alternatives (question_id, letter, text, is_correct) values (?, ?, ?, ?)',
  );
  const insertAsset = sqlite.prepare(
    `insert into assets
      (question_id, url, hash, alt_text, alternative_letter, width, height, bytes)
     values (?, ?, ?, ?, ?, 100, 100, 100)`,
  );

  const questions: InsertQuestion[] = [
    {
      externalId: 'fuvest:2021:1:1',
      examId: 1,
      number: 1,
      area: 'natureza',
      statement: 'A fotossíntese converte energia luminosa em energia química.',
      answer: 'A',
    },
    {
      externalId: 'fuvest:2021:1:2',
      examId: 1,
      number: 2,
      area: 'natureza',
      statement: `${'Texto inicial sem o termo procurado. '.repeat(8)}A criptografia quântica protege a mensagem.`,
      answer: 'B',
    },
    {
      externalId: 'fuvest:2021:1:3',
      examId: 1,
      number: 3,
      area: 'natureza',
      statement: 'A pandemia de COVID-19 mudou a rotina das escolas.',
      answer: 'C',
    },
    {
      externalId: 'fuvest:2021:1:4',
      examId: 1,
      number: 4,
      area: 'natureza',
      statement: 'Questão com alternativa em imagem sobre circuito elétrico.',
      answer: 'D',
    },
    {
      externalId: 'fuvest:2021:1:5',
      examId: 1,
      number: 5,
      area: 'natureza',
      statement: 'Questão com alternativa vazia e sem imagem.',
      answer: 'E',
    },
    {
      externalId: 'fuvest:2021:1:6',
      examId: 1,
      number: 6,
      area: 'natureza',
      statement: 'Questão anulada sobre gráficos.',
      answer: 'A',
      status: 'anulada',
    },
    {
      externalId: 'fuvest:2021:1:7',
      examId: 1,
      number: 7,
      area: 'natureza',
      statement: 'Questão com gabarito ainda não verificado.',
      answer: 'A',
      verified: 0,
    },
    {
      externalId: 'enem:2021:1:8',
      examId: 2,
      number: 8,
      area: 'humanas',
      statement: 'A fotossíntese e as energias renováveis aparecem no enunciado do ENEM.',
      answer: 'A',
    },
  ];

  for (const question of questions) {
    const result = insertQuestion.run(
      question.externalId,
      question.externalId.startsWith('fuvest') ? 'fuvest' : 'enem.dev',
      question.examId,
      question.number,
      question.area,
      `<p>${question.statement}</p>`,
      question.statement,
      question.answer,
      question.status ?? 'ok',
      question.verified ?? 1,
    );
    const questionId = Number(result.lastInsertRowid);
    for (const letter of ['A', 'B', 'C', 'D', 'E']) {
      const empty = (question.number === 4 && letter === 'D') || (question.number === 5 && letter === 'E');
      insertAlternative.run(questionId, letter, empty ? '' : `Alternativa ${letter}`, letter === question.answer ? 1 : 0);
    }
    if (question.number === 4) {
      insertAsset.run(
        questionId,
        '/assets/cc/alternativa-d.webp',
        'hash-alternativa-d',
        'Gráfico da alternativa D',
        'D',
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

describe('busca textual', () => {
  it('sanitiza a consulta FTS5', () => {
    expect(toFtsQuery('COVID-19')).toBe('"covid" AND "19"');
    expect(toFtsQuery('fotossíntese')).toBe('"fotossintese"');
    expect(toFtsQuery('\uF7BFpor')).toBe('"\uF7BFpor"');
    expect(toFtsQuery('µm')).toBe('"μm"');
    expect(toFtsQuery('  ')).toBeNull();
    expect(toFtsQuery('!!!')).toBeNull();
  });

  it('trata COVID-19 como texto comum, sem 400', async () => {
    const { status, body } = await getJson('/v1/search?q=COVID-19');
    expect(status).toBe(200);
    expect(total(body)).toBe(1);
    expect((body.data as Array<{ id: number }>)[0]?.id).toBe(3);
  });

  it('retorna os mesmos resultados com e sem acento', async () => {
    const comAcento = await getJson('/v1/search?q=fotoss%C3%ADntese');
    const semAcento = await getJson('/v1/search?q=fotossintese');
    expect(comAcento.status).toBe(200);
    expect(semAcento.status).toBe(200);
    expect(total(comAcento.body)).toBe(2);
    expect(total(semAcento.body)).toBe(2);
    expect((comAcento.body.data as Array<{ id: number }>).map((item) => item.id).sort()).toEqual(
      (semAcento.body.data as Array<{ id: number }>).map((item) => item.id).sort(),
    );
  });

  it('encontra termos depois dos primeiros 180 caracteres', async () => {
    const { status, body } = await getJson('/v1/search?q=criptografia');
    expect(status).toBe(200);
    expect(total(body)).toBe(1);
    expect((body.data as Array<{ id: number }>)[0]?.id).toBe(2);
  });

  it('combina busca com institution, year e area', async () => {
    const { status, body } = await getJson(
      '/v1/search?q=fotossintese&institution=fuvest&year=2021&area=natureza',
    );
    expect(status).toBe(200);
    expect(total(body)).toBe(1);
    expect((body.data as Array<{ id: number }>)[0]?.id).toBe(1);

    const outraArea = await getJson('/v1/search?q=fotossintese&area=humanas');
    expect(total(outraArea.body)).toBe(1);
    expect((outraArea.body.data as Array<{ id: number }>)[0]?.id).toBe(8);
  });

  it('retorna vazio (sem erro) quando a consulta não tem letras nem números', async () => {
    const { status, body } = await getJson('/v1/search?q=%21%21%21');
    expect(status).toBe(200);
    expect(total(body)).toBe(0);
  });

  it('exige token inteiro: energia não casa com energias', async () => {
    const exata = await getJson('/v1/search?q=energia');
    expect(total(exata.body)).toBe(1);
    expect((exata.body.data as Array<{ id: number }>)[0]?.id).toBe(1);

    const plural = await getJson('/v1/search?q=energias');
    expect(total(plural.body)).toBe(1);
    expect((plural.body.data as Array<{ id: number }>)[0]?.id).toBe(8);
  });

  it('aplica filtros explícitos em AND com o texto, inclusive simulado=false', async () => {
    const porInstituicao = await getJson('/v1/search?q=fotossintese&institution=inep');
    expect(total(porInstituicao.body)).toBe(1);
    expect((porInstituicao.body.data as Array<{ id: number }>)[0]?.id).toBe(8);

    const porExamId = await getJson('/v1/search?q=fotossintese&examId=2');
    expect(total(porExamId.body)).toBe(1);
    expect((porExamId.body.data as Array<{ id: number }>)[0]?.id).toBe(8);

    const naoVerificada = await getJson('/v1/search?q=gabarito&answerVerified=false');
    expect(total(naoVerificada.body)).toBe(1);
    expect((naoVerificada.body.data as Array<{ id: number }>)[0]?.id).toBe(7);

    const semSimulado = await getJson('/v1/search?q=anulada&simulado=false');
    expect(total(semSimulado.body)).toBe(1);
    expect((semSimulado.body.data as Array<{ id: number }>)[0]?.id).toBe(6);
    expect(total((await getJson('/v1/search?q=anulada&simulado=true')).body)).toBe(0);
  });
});

describe('catálogo de provas', () => {
  it('filtra por institution', async () => {
    const { status, body } = await getJson('/v1/exams?institution=fuvest');
    expect(status).toBe(200);
    expect(total(body)).toBe(1);
    expect((body.data as Array<{ source: string }>)[0]?.source).toBe('fuvest');
  });

  it('filtra por year, source e area', async () => {
    expect(total((await getJson('/v1/exams?year=2021')).body)).toBe(2);
    expect(total((await getJson('/v1/exams?source=enem.dev')).body)).toBe(1);
    const humanas = await getJson('/v1/exams?area=humanas');
    expect(total(humanas.body)).toBe(1);
    expect((humanas.body.data as Array<{ id: number }>)[0]?.id).toBe(2);
  });

  it('seleciona a prova por examId sem quebrar a rota por ano', async () => {
    const byYear = await getJson('/v1/exams/2021?examId=2');
    expect(byYear.status).toBe(200);
    expect(byYear.body).toMatchObject({ id: 2, year: 2021, source: 'enem.dev' });

    const mismatch = await getJson('/v1/exams/2020?examId=2');
    expect(mismatch.status).toBe(404);

    const byId = await getJson('/v1/exams/id/1');
    expect(byId.status).toBe(200);
    expect(byId.body).toMatchObject({ id: 1, year: 2021, day: 1, source: 'fuvest' });

    const questionsByYear = await getJson('/v1/exams/2021/questions?examId=2');
    expect(questionsByYear.status).toBe(200);
    expect(total(questionsByYear.body)).toBe(1);
    expect((questionsByYear.body.data as Array<{ id: number }>)[0]?.id).toBe(8);

    const questionsById = await getJson('/v1/exams/id/1/questions');
    expect(questionsById.status).toBe(200);
    expect(total(questionsById.body)).toBe(7);

    expect((await getJson('/v1/exams/id/999')).status).toBe(404);
  });
});

describe('filtro para simulados', () => {
  it('inclui múltipla escolha verificada com alternativa em imagem', async () => {
    const { status, body } = await getJson('/v1/exams/id/1/questions?simulado=true');
    expect(status).toBe(200);
    expect(total(body)).toBe(4);
    expect((body.data as Array<{ id: number }>).map((item) => item.id)).toEqual([1, 2, 3, 4]);
    expect((body.data as Array<{ simulado: boolean }>).every((item) => item.simulado)).toBe(true);
  });

  it('preserva o acervo completo sem o filtro', async () => {
    const { status, body } = await getJson('/v1/exams/id/1/questions');
    expect(status).toBe(200);
    expect(total(body)).toBe(7);
    const byId = (body.data as Array<{ id: number; simulado: boolean }>).find((item) => item.id === 5);
    expect(byId).toMatchObject({ id: 5, simulado: false });
  });

  it('aplica o filtro na busca e na questão aleatória', async () => {
    const search = await getJson('/v1/search?q=alternativa&simulado=true');
    expect(search.status).toBe(200);
    expect(total(search.body)).toBe(1);
    expect((search.body.data as Array<{ id: number }>)[0]?.id).toBe(4);

    const random = await getJson('/v1/questions/random?simulado=true');
    expect(random.status).toBe(200);
    expect(random.body).toMatchObject({ simulado: true });
  });

  it('documenta os filtros no OpenAPI', async () => {
    const doc = (await (await app.request('/openapi.json')).json()) as {
      paths: Record<
        string,
        { get?: { parameters?: Array<{ name: string; schema?: { type?: string } }> } }
      >;
    };
    const searchParameters = doc.paths['/v1/search']?.get?.parameters ?? [];
    expect(searchParameters.map((parameter) => parameter.name)).toEqual(
      expect.arrayContaining([
        'q',
        'examId',
        'institution',
        'year',
        'area',
        'source',
        'day',
        'subject',
        'topic',
        'language',
        'questionType',
        'answer',
        'status',
        'hasImage',
        'answerVerified',
        'simulado',
      ]),
    );
    expect(searchParameters.find((parameter) => parameter.name === 'simulado')?.schema?.type).toBe(
      'boolean',
    );
    const examParams =
      doc.paths['/v1/exams']?.get?.parameters?.map((parameter) => parameter.name) ?? [];
    expect(examParams).toEqual(expect.arrayContaining(['institution', 'source', 'year', 'area']));
    expect(doc.paths['/v1/exams/id/{id}']?.get).toBeTruthy();
  });
});
