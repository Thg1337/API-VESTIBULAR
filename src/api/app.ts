import { createHash } from 'node:crypto';
import type Database from 'better-sqlite3';
import { swaggerUI } from '@hono/swagger-ui';
import { serveStatic } from '@hono/node-server/serve-static';
import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi';
import type { Context } from 'hono';
import {
  ErrorSchema,
  ExamIdParamsSchema,
  ExamListQuerySchema,
  ExamListSchema,
  ExamParamsSchema,
  ExamQuerySchema,
  ExamSchema,
  HealthSchema,
  InstitutionSchema,
  ListQuestionsQuerySchema,
  QuestionListSchema,
  QuestionParamsSchema,
  QuestionSchema,
  RandomQuerySchema,
  SearchQuerySchema,
  SubjectSchema,
} from './schemas.js';
import { getExamInstitutionSlug } from './exam-filters.js';
import {
  getExam,
  getExamById,
  getQuestion,
  getRandomQuestion,
  healthCounts,
  listExams,
  listInstitutions,
  listQuestions,
  listSubjects,
  searchQuestions,
} from './repository.js';

const RATE_LIMIT = 60;
const WINDOW_MS = 60_000;
const buckets = new Map<string, { count: number; resetAt: number }>();

export function clearRateLimitBuckets(): void {
  buckets.clear();
}

type AppContext = Context;

class ApiError extends Error {
  constructor(
    readonly status: 400 | 404,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

interface ExamSelectionFilters {
  examId?: number | undefined;
  source?: string | undefined;
  day?: number | undefined;
  institution?: string | undefined;
}

/**
 * Na rota /v1/exams/id/{id}/questions o id do caminho é a autoridade da prova.
 * Filtros de seleção só são aceitos quando descrevem a mesma prova; qualquer
 * divergência vira 400 conflicting_filters em vez de ser sobrescrita.
 */
function assertCompatibleExamFilters(
  filters: ExamSelectionFilters,
  exam: { id: number; source: string; day: number | null },
  institutionSlug: string | null,
): void {
  const conflicts: string[] = [];
  if (filters.examId !== undefined && filters.examId !== exam.id) {
    conflicts.push(`examId=${filters.examId} (a prova do caminho é ${exam.id})`);
  }
  if (filters.source !== undefined && filters.source !== exam.source) {
    conflicts.push(`source=${filters.source} (a prova usa source=${exam.source})`);
  }
  if (filters.day !== undefined && filters.day !== exam.day) {
    conflicts.push(`day=${filters.day} (a prova usa day=${exam.day ?? 'null'})`);
  }
  if (filters.institution !== undefined && filters.institution !== institutionSlug) {
    conflicts.push(
      `institution=${filters.institution} (a prova usa institution=${institutionSlug ?? 'null'})`,
    );
  }
  if (conflicts.length > 0) {
    throw new ApiError(
      400,
      'conflicting_filters',
      `Filtros incompatíveis com a prova ${exam.id}: ${conflicts.join('; ')}`,
    );
  }
}

function jsonWithCache(c: AppContext, data: unknown, maxAge = 60) {
  const etag = `"${createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 16)}"`;
  c.header('ETag', etag);
  c.header('Cache-Control', `public, max-age=${maxAge}`);
  return c.json(data as Parameters<typeof c.json>[0], 200);
}

function errorResponse(c: AppContext, status: 400 | 404 | 429 | 500, code: string, message: string) {
  return c.json({ error: { code, message } }, status);
}

const responses = {
  400: { description: 'Requisição inválida', content: { 'application/json': { schema: ErrorSchema } } },
  404: { description: 'Não encontrado', content: { 'application/json': { schema: ErrorSchema } } },
  429: { description: 'Limite excedido', content: { 'application/json': { schema: ErrorSchema } } },
  500: { description: 'Erro interno', content: { 'application/json': { schema: ErrorSchema } } },
} as const;

const EXAM_SELECTION_DESCRIPTION =
  'Seleciona uma prova do ano. Sem filtros: usa a prova com day = null (ENEM/INEP), se existir; ' +
  'senão, usa a única prova publicada do ano; se houver várias, responde 404. ' +
  'Com examId, institution, source ou day: usa a primeira prova que satisfaz todos os filtros, ' +
  'ordenada por id; se mais de uma corresponder, vence a de menor id. examId identifica a prova ' +
  'exata e precisa pertencer ao ano informado. Informe day para fixar a edição desejada.';

const EXAM_QUESTIONS_DESCRIPTION =
  'Lista as questões da prova selecionada. A seleção usa a mesma regra da rota /v1/exams/{year}; ' +
  'examId identifica a prova exata sem alterar as rotas por ano. ' +
  'Os filtros area, subject, topic, language e simulado são aplicados dentro da prova escolhida.';

const EXAM_ID_QUESTIONS_DESCRIPTION =
  'Lista as questões de uma prova pelo id exato. O id do caminho é a autoridade da prova: ' +
  'os filtros de seleção examId, source, day e institution são aceitos apenas quando compatíveis ' +
  'com a prova e, em conflito, respondem 400 conflicting_filters. examId precisa ser igual ao id ' +
  'do caminho; source precisa ser igual ao source da prova; day precisa ser igual ao day da prova ' +
  '(provas com day nulo, como o ENEM/INEP, não aceitam day); institution precisa ser igual ao slug ' +
  'da instituição da prova (fuvest, fgv ou ufrn; o ENEM/INEP não tem instituição). ' +
  'Os filtros area, subject, topic, language, phase, questionType e simulado e a paginação ' +
  'continuam valendo dentro da prova.';

const SEARCH_DESCRIPTION =
  'Busca textual no enunciado via FTS5, sem diferenciar maiúsculas nem acentos. ' +
  'Dígitos subscritos e comuns são equivalentes: H₂CO₃ e H2CO3 encontram as mesmas questões. ' +
  'A consulta é sanitizada: COVID-19 vira "covid" AND "19" em vez de erro 400. ' +
  'Cada termo precisa existir como token inteiro no enunciado (não casa "energia" ' +
  'dentro de "energias" ou "bioenergia"). Filtros explícitos (examId, institution, ' +
  'source, year, day, area, subject, topic, language, questionType, answer, status, ' +
  'hasImage, answerVerified e simulado) são comparações exatas, aplicadas em AND com ' +
  'o texto; um filtro nunca amplia nem substitui a busca textual.';

const SIMULADO_DESCRIPTION =
  'Questões de múltipla escolha, não anuladas, com gabarito verificado e todas as alternativas ' +
  'utilizáveis (texto ou imagem vinculada à letra). O acervo completo continua disponível sem o filtro.';

const ok = (schema: z.ZodTypeAny) => ({
  200: {
    description: 'OK',
    headers: { ETag: { schema: { type: 'string' as const } } },
    content: { 'application/json': { schema } },
  },
  304: {
    description: 'Representação vigente conforme If-None-Match. Resposta sem corpo.',
    headers: { ETag: { schema: { type: 'string' as const } } },
  },
});

export function createApp(
  db: Database.Database,
  connectionAddress: (context: Context) => string | undefined = () => undefined,
) {
  const app = new OpenAPIHono({
    defaultHook: (result, c) => {
      if (!result.success) {
        return errorResponse(c, 400, 'bad_request', 'Parâmetros de requisição inválidos');
      }
      return undefined;
    },
  });

  app.use('*', async (c, next) => {
    c.header('Access-Control-Allow-Origin', '*');
    c.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    c.header('Access-Control-Allow-Headers', 'Content-Type, If-None-Match, Cache-Control');
    c.header('Access-Control-Expose-Headers', 'ETag, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset');
    if (c.req.method === 'OPTIONS') return c.body(null, 204);

    const ip = connectionAddress(c) ?? 'local';
    const now = Date.now();
    const bucket = buckets.get(ip);
    if (!bucket || bucket.resetAt <= now) {
      for (const [address, value] of buckets) {
        if (value.resetAt <= now) buckets.delete(address);
      }
      buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    } else if (bucket.count >= RATE_LIMIT) {
      c.header('X-RateLimit-Limit', String(RATE_LIMIT));
      c.header('X-RateLimit-Remaining', '0');
      c.header('X-RateLimit-Reset', String(Math.ceil((bucket.resetAt - now) / 1000)));
      return errorResponse(c, 429, 'rate_limit_exceeded', 'Muitas requisições');
    } else {
      bucket.count += 1;
    }

    const current = buckets.get(ip);
    c.header('X-RateLimit-Limit', String(RATE_LIMIT));
    c.header('X-RateLimit-Remaining', String(Math.max(0, RATE_LIMIT - (current?.count ?? 1))));
    c.header('X-RateLimit-Reset', String(Math.ceil(((current?.resetAt ?? now) - now) / 1000)));
    await next();
  });

  // ETag condicional: o handler já gravou o ETag; aqui transformamos 200 em 304 quando aplicável.
  app.use('*', async (c, next) => {
    await next();
    const etag = c.res.headers.get('ETag');
    const condition = c.req.header('If-None-Match');
    const tags = condition?.match(/(?:W\/)?"[^"]*"/g) ?? [];
    if (['GET', 'HEAD'].includes(c.req.method) && c.res.status === 200 && etag && (
      condition?.trim() === '*' || tags.some((tag) => tag.replace(/^W\//, '') === etag.replace(/^W\//, ''))
    )) {
      const headers = new Headers(c.res.headers);
      headers.delete('Content-Length');
      c.res = new Response(null, { status: 304, headers });
    }
  });

  app.onError((error, c) => {
    if (error instanceof ApiError) {
      return c.json({ error: { code: error.code, message: error.message } }, error.status);
    }
    return c.json({ error: { code: 'internal_server_error', message: 'Erro interno do servidor' } }, 500);
  });

  // Assets locais (imagens de questoes). Em producao, PUBLIC_ASSET_BASE_URL pode
  // apontar para um storage externo; esta rota atende o modo local.
  app.use('/assets/*', serveStatic({ root: './data' }));

  app.notFound((c) => errorResponse(c, 404, 'not_found', 'Recurso não encontrado'));

  app.openapi(
    createRoute({
      method: 'get',
      path: '/v1/exams',
      description:
        'Catálogo de provas publicadas. Aceita filtros de institution (slug), source, year e area ' +
        '(provas que tenham ao menos uma questão na área). A paginação continua igual.',
      request: { query: ExamListQuerySchema },
      responses: { ...ok(ExamListSchema), ...responses },
    }),
    (c) => {
      const { limit, offset, ...filters } = c.req.valid('query');
      return jsonWithCache(c, listExams(db, filters, limit, offset));
    },
  );

  app.openapi(
    createRoute({
      method: 'get',
      path: '/v1/exams/id/{id}',
      description: 'Seleciona uma prova pelo id exato, sem depender do ano na URL.',
      request: { params: ExamIdParamsSchema },
      responses: { ...ok(ExamSchema), ...responses },
    }),
    (c) => {
      const { id } = c.req.valid('param');
      const exam = getExamById(db, id);
      if (!exam) throw new ApiError(404, 'not_found', 'Prova não encontrada');
      return jsonWithCache(c, exam);
    },
  );

  app.openapi(
    createRoute({
      method: 'get',
      path: '/v1/exams/id/{id}/questions',
      description: EXAM_ID_QUESTIONS_DESCRIPTION,
      request: { params: ExamIdParamsSchema, query: ListQuestionsQuerySchema },
      responses: { ...ok(QuestionListSchema), ...responses },
    }),
    (c) => {
      const { id } = c.req.valid('param');
      const query = c.req.valid('query');
      const exam = getExamById(db, id);
      if (!exam) throw new ApiError(404, 'not_found', 'Prova não encontrada');
      const { examId, source, day, institution, ...questionFilters } = query;
      assertCompatibleExamFilters(
        { examId, source, day, institution },
        exam,
        getExamInstitutionSlug(db, exam.id),
      );
      return jsonWithCache(
        c,
        listQuestions(db, { ...questionFilters, examId: exam.id }, query.limit, query.offset),
      );
    },
  );

  app.openapi(
    createRoute({
      method: 'get',
      path: '/v1/exams/{year}',
      description: EXAM_SELECTION_DESCRIPTION,
      request: { params: ExamParamsSchema, query: ExamQuerySchema },
      responses: { ...ok(ExamSchema), ...responses },
    }),
    (c) => {
      const { year } = c.req.valid('param');
      const query = c.req.valid('query');
      const exam = getExam(db, year, query);
      if (!exam) throw new ApiError(404, 'not_found', 'Prova não encontrada');
      return jsonWithCache(c, exam);
    },
  );

  app.openapi(
    createRoute({
      method: 'get',
      path: '/v1/exams/{year}/questions',
      description: EXAM_QUESTIONS_DESCRIPTION,
      request: { params: ExamParamsSchema, query: ListQuestionsQuerySchema },
      responses: { ...ok(QuestionListSchema), ...responses },
    }),
    (c) => {
      const { year } = c.req.valid('param');
      const query = c.req.valid('query');
      const exam = getExam(db, year, {
        examId: query.examId,
        institution: query.institution,
        source: query.source,
        day: query.day,
      });
      if (!exam) {
        throw new ApiError(404, 'not_found', 'Prova não encontrada');
      }
      return jsonWithCache(
        c,
        listQuestions(
          db,
          {
            ...query,
            examId: exam.id,
            year,
            source: exam.source,
            day: exam.day ?? undefined,
          },
          query.limit,
          query.offset,
        ),
      );
    },
  );

  app.openapi(
    createRoute({
      method: 'get',
      path: '/v1/questions/random',
      description: SIMULADO_DESCRIPTION,
      request: { query: RandomQuerySchema },
      responses: { ...ok(QuestionSchema), ...responses },
    }),
    (c) => {
      const filters = c.req.valid('query');
      const question = getRandomQuestion(db, filters);
      if (!question) throw new ApiError(404, 'not_found', 'Nenhuma questão encontrada');
      return jsonWithCache(c, question, 0);
    },
  );

  app.openapi(
    createRoute({
      method: 'get',
      path: '/v1/questions/{id}',
      request: { params: QuestionParamsSchema },
      responses: { ...ok(QuestionSchema), ...responses },
    }),
    (c) => {
      const { id } = c.req.valid('param');
      const question = getQuestion(db, id);
      if (!question) throw new ApiError(404, 'not_found', 'Questão não encontrada');
      return jsonWithCache(c, question);
    },
  );

  app.openapi(
    createRoute({
      method: 'get',
      path: '/v1/subjects',
      description:
        'Agrega area, subject e topic das questões publicadas. Retorna [] quando o banco não tem subject preenchido; a rota não cria categorias genéricas nem copia area para subject.',
      responses: {
        ...ok(z.array(SubjectSchema)),
        ...responses,
      },
    }),
    (c) => jsonWithCache(c, listSubjects(db)),
  );

  app.openapi(
    createRoute({
      method: 'get',
      path: '/v1/search',
      description: SEARCH_DESCRIPTION,
      request: { query: SearchQuerySchema },
      responses: { ...ok(QuestionListSchema), ...responses },
    }),
    (c) => {
      const { q, limit, offset, ...filters } = c.req.valid('query');
      return jsonWithCache(c, searchQuestions(db, q, filters, limit, offset));
    },
  );

  app.openapi(
    createRoute({
      method: 'get',
      path: '/v1/institutions',
      responses: {
        ...ok(z.array(InstitutionSchema)),
        ...responses,
      },
    }),
    (c) => jsonWithCache(c, listInstitutions(db)),
  );

  app.openapi(
    createRoute({
      method: 'get',
      path: '/v1/health',
      responses: { ...ok(HealthSchema), ...responses },
    }),
    (c) => jsonWithCache(c, { status: 'ok' as const, ...healthCounts(db) }, 0),
  );

  app.get('/docs', swaggerUI({ url: '/openapi.json' }));

  app.doc31('/openapi.json', {
    openapi: '3.1.0',
    info: {
      title: 'API-VESTIBULAR aberta',
      version: '1.1.0',
      description:
        'API somente leitura de questões de ENEM, Fuvest, FGV e UFRN. Dados: enem.dev, INEP, ' +
        'Fuvest, FGV e UFRN. A busca é tolerante a acentos e aceita filtros de banca, ano e área.',
    },
    servers: [{ url: '/', description: 'Servidor local' }],
  });

  return app;
}
