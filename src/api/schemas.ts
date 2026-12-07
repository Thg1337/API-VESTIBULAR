import { z } from '@hono/zod-openapi';

export const AREAS = ['linguagens', 'humanas', 'natureza', 'matematica', 'indefinida'] as const;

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

export const ExamQuerySchema = z.object({
  institution: z.string().max(50).optional(),
  source: z.string().max(50).optional(),
  day: z.coerce.number().int().min(1).optional(),
});

export const QuestionParamsSchema = z.object({
  id: z.coerce.number().int().min(1),
});

export const ListQuestionsQuerySchema = z.object({
  area: z.enum(AREAS).optional(),
  subject: z.string().max(200).optional(),
  topic: z.string().max(200).optional(),
  language: z.string().max(50).optional(),
  institution: z.string().max(50).optional(),
  source: z.string().max(50).optional(),
  day: z.coerce.number().int().min(1).optional(),
  phase: z.string().max(50).optional(),
  questionType: z.enum(['multipla_escolha', 'discursiva']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const RandomQuerySchema = z.object({
  area: z.enum(AREAS).optional(),
  subject: z.string().max(200).optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  institution: z.string().max(50).optional(),
  phase: z.string().max(50).optional(),
  questionType: z.enum(['multipla_escolha', 'discursiva']).optional(),
});

export const SearchQuerySchema = z.object({
  q: z.string().min(1).max(200),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const PaginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
