import { z } from '@hono/zod-openapi';

export const AREAS = ['linguagens', 'humanas', 'natureza', 'matematica', 'indefinida'] as const;
export const QUESTION_TYPES = ['multipla_escolha', 'discursiva'] as const;

export const ExamSchema = z
  .object({
    id: z.number().int().openapi({ example: 1 }),
    year: z.number().int().openapi({ example: 2023 }),
    day: z.number().int().nullable(),
    source: z.string(),
    sourceUrl: z.string().nullable(),
  })
  .openapi('Exam');

export const AlternativeSchema = z
  .object({
    letter: z.enum(['A', 'B', 'C', 'D', 'E']),
    text: z.string(),
    isCorrect: z.boolean(),
  })
  .openapi('Alternative');

export const AssetSchema = z
  .object({
    url: z.string(),
    altText: z.string().nullable(),
    alternativeLetter: z.enum(['A', 'B', 'C', 'D', 'E']).nullable(),
    width: z.number().int(),
    height: z.number().int(),
    bytes: z.number().int(),
  })
  .openapi('Asset');

export const SharedContextSchema = z
  .object({
    id: z.number().int(),
    kind: z.enum(['texto', 'imagem', 'tabela', 'misto']),
    title: z.string().nullable(),
    statementHtml: z.string(),
    statementText: z.string(),
    questionNumbers: z.array(z.number().int()),
  })
  .openapi('SharedContext');

export const QuestionSchema = z
  .object({
    id: z.number().int(),
    externalId: z.string(),
    examId: z.number().int(),
    number: z.number().int(),
    area: z.enum(AREAS),
    subject: z.string().nullable(),
    topic: z.string().nullable(),
    language: z.string().nullable(),
    statementHtml: z.string(),
    statementText: z.string(),
    answer: z.enum(['A', 'B', 'C', 'D', 'E']).nullable(),
    status: z.enum(['ok', 'anulada']),
    hasImage: z.boolean(),
    answerVerified: z.boolean(),
    questionType: z.enum(QUESTION_TYPES),
    simulado: z
      .boolean()
      .openapi({
        description:
          'true quando a questão é múltipla escolha, não está anulada, tem gabarito verificado ' +
          'e todas as alternativas são utilizáveis (texto ou imagem vinculada à letra).',
      }),
    sharedContext: SharedContextSchema.nullable().openapi({
      description:
        'Material (texto, imagem ou tabela) compartilhado com outras questões da mesma prova. ' +
        'Preenchido nas questões dependentes; a questão que já traz o material no enunciado ' +
        'continua com statementHtml/statementText intactos e este campo null.',
    }),
    alternatives: z.array(AlternativeSchema),
    assets: z.array(AssetSchema),
  })
  .openapi('Question');

export const PaginationSchema = z
  .object({
    total: z.number().int(),
    limit: z.number().int(),
    offset: z.number().int(),
  })
  .openapi('Pagination');

export const PaginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export function pagedSchema(item: z.ZodTypeAny, name: string) {
  return z
    .object({ data: z.array(item), pagination: PaginationSchema })
    .openapi(name);
}

export const ExamListSchema = pagedSchema(ExamSchema, 'ExamList');
export const QuestionListSchema = pagedSchema(QuestionSchema, 'QuestionList');

export const ErrorSchema = z
  .object({
    error: z.object({ code: z.string(), message: z.string() }),
  })
  .openapi('Error');

export const HealthSchema = z
  .object({ status: z.literal('ok'), questions: z.number().int(), exams: z.number().int() })
  .openapi('Health');

export const SubjectSchema = z
  .object({ area: z.enum(AREAS), subject: z.string(), topic: z.string().nullable(), total: z.number().int() })
  .openapi('Subject');

export const InstitutionSchema = z
  .object({
    slug: z.string(),
    name: z.string(),
    licenseStatus: z.string(),
  })
  .openapi('Institution');

export const ExamParamsSchema = z.object({
  year: z.coerce.number().int().min(1900).max(2100),
});

export const ExamIdParamsSchema = z.object({
  id: z.coerce.number().int().min(1),
});

export const ExamListQuerySchema = PaginationQuerySchema.extend({
  institution: z.string().max(50).optional().openapi({
    description: 'Slug da instituição (ex.: fuvest, fgv, ufrn).',
    example: 'fuvest',
  }),
  source: z.string().max(50).optional().openapi({
    description: 'Fonte da prova (enem.dev, inep, fuvest, fgv, ufrn).',
    example: 'fuvest',
  }),
  year: z.coerce
    .number()
    .int()
    .min(1900)
    .max(2100)
    .optional()
    .openapi({ description: 'Ano da prova.', example: 2026 }),
  area: z.enum(AREAS).optional().openapi({
    description: 'Mantém provas que tenham ao menos uma questão nesta área.',
  }),
});

export const ExamQuerySchema = z.object({
  examId: z.coerce.number().int().min(1).optional().openapi({
    description: 'Id exato da prova; precisa pertencer ao ano da rota.',
    example: 181,
  }),
  institution: z.string().max(50).optional(),
  source: z.string().max(50).optional(),
  day: z.coerce.number().int().min(1).optional(),
});

export const QuestionParamsSchema = z.object({
  id: z.coerce.number().int().min(1),
});

export const ListQuestionsQuerySchema = z.object({
  examId: z.coerce.number().int().min(1).optional().openapi({
    description:
      'Id exato da prova. Na rota por ano, precisa pertencer ao ano informado. ' +
      'Em /v1/exams/id/{id}/questions, precisa ser igual ao id do caminho.',
    example: 181,
  }),
  area: z.enum(AREAS).optional(),
  subject: z.string().max(200).optional(),
  topic: z.string().max(200).optional(),
  language: z.string().max(50).optional(),
  institution: z.string().max(50).optional().openapi({
    description:
      'Slug da instituição (fuvest, fgv ou ufrn). Na rota por ano, filtra a prova. ' +
      'Em /v1/exams/id/{id}/questions, precisa ser igual ao slug da prova do caminho; ' +
      'provas sem instituição (ENEM/INEP) não aceitam institution.',
    example: 'fgv',
  }),
  source: z.string().max(50).optional().openapi({
    description:
      'Fonte da prova (enem.dev, inep, fuvest, fgv ou ufrn). Na rota por ano, filtra a prova. ' +
      'Em /v1/exams/id/{id}/questions, precisa ser igual ao source da prova do caminho.',
    example: 'fgv',
  }),
  day: z.coerce.number().int().min(1).optional().openapi({
    description:
      'Dia/edição da prova. Na rota por ano, filtra a prova. ' +
      'Em /v1/exams/id/{id}/questions, precisa ser igual ao day da prova do caminho; ' +
      'provas com day nulo (ENEM/INEP) não aceitam day.',
    example: 2,
  }),
  phase: z.string().max(50).optional(),
  questionType: z.enum(QUESTION_TYPES).optional(),
  simulado: z.stringbool().optional().openapi({
    type: 'boolean',
    description:
      'Com true, retorna apenas questões de múltipla escolha com gabarito verificado e ' +
      'alternativas utilizáveis; anuladas e alternativas vazias sem imagem ficam de fora.',
    example: true,
  }),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const RandomQuerySchema = z.object({
  examId: z.coerce.number().int().min(1).optional(),
  area: z.enum(AREAS).optional(),
  subject: z.string().max(200).optional(),
  topic: z.string().max(200).optional(),
  language: z.string().max(50).optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  institution: z.string().max(50).optional(),
  source: z.string().max(50).optional(),
  day: z.coerce.number().int().min(1).optional(),
  phase: z.string().max(50).optional(),
  questionType: z.enum(QUESTION_TYPES).optional(),
  simulado: z.stringbool().optional().openapi({ type: 'boolean' }),
});

export const SearchQuerySchema = PaginationQuerySchema.extend({
  q: z.string().min(1).max(200).openapi({
    description:
      'Texto livre. Acentos, caixa e hífens são normalizados antes do FTS5. ' +
      'Cada termo precisa existir como token inteiro no enunciado; filtros explícitos não entram no texto.',
    example: 'COVID-19',
  }),
  examId: z.coerce.number().int().min(1).optional().openapi({
    description: 'Id exato da prova.',
    example: 181,
  }),
  institution: z.string().max(50).optional().openapi({
    description: 'Slug da instituição.',
    example: 'fuvest',
  }),
  year: z.coerce
    .number()
    .int()
    .min(1900)
    .max(2100)
    .optional()
    .openapi({ description: 'Ano da prova.', example: 2021 }),
  area: z.enum(AREAS).optional().openapi({
    description: 'Área da questão.',
    example: 'natureza',
  }),
  source: z.string().max(50).optional().openapi({ example: 'fuvest' }),
  day: z.coerce.number().int().min(1).optional(),
  subject: z.string().max(200).optional(),
  topic: z.string().max(200).optional(),
  language: z.string().max(50).optional(),
  questionType: z.enum(QUESTION_TYPES).optional(),
  answer: z.enum(['A', 'B', 'C', 'D', 'E']).optional(),
  status: z.enum(['ok', 'anulada']).optional(),
  hasImage: z.stringbool().optional().openapi({ type: 'boolean' }),
  answerVerified: z.stringbool().optional().openapi({ type: 'boolean' }),
  simulado: z.stringbool().optional().openapi({ type: 'boolean' }),
});
