import type Database from 'better-sqlite3';

/**
 * Slug da instituição vinculada à prova, ou null quando a prova não tem
 * instituição (caso do ENEM/INEP). A consulta não altera a resposta pública:
 * serve apenas para validar o filtro `institution` da rota por id.
 */
export function getExamInstitutionSlug(db: Database.Database, examId: number): string | null {
  const row = db
    .prepare(
      'select i.slug as slug from exams e ' +
        'left join institutions i on i.id = e.institution_id where e.id = ?',
    )
    .get(examId) as { slug: string | null } | undefined;
  return row?.slug ?? null;
}
