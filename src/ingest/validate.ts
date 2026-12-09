import { statementMarkdown } from './normalize.js';
import type { Letter, SourceQuestion } from './types.js';

const LETTERS: readonly Letter[] = ['A', 'B', 'C', 'D', 'E'];
const SOURCE_AREAS: Record<string, string> = {
  linguagens: 'linguagens',
  'ciencias-humanas': 'humanas',
  'ciencias-natureza': 'natureza',
  matematica: 'matematica',
  // A Fuvest usa 'indefinida' para questões cuja área não pode ser classificada.
  // É um valor legítimo do domínio (CHECK em questions), não área desconhecida.
  indefinida: 'indefinida',
};

export interface ValidationResult {
  ok: boolean;
  reasons: string[];
}

export interface ValidationOptions {
  /** Questão anulada oficialmente: não tem gabarito e nenhuma alternativa correta. */
  annulled?: boolean;
}

export function validateQuestion(
  question: SourceQuestion,
  options: ValidationOptions = {},
): ValidationResult {
  const reasons: string[] = [];

  if (statementMarkdown(question).trim() === '') {
    reasons.push('enunciado vazio');
  }
  if (!question.discipline || !SOURCE_AREAS[question.discipline]) {
    reasons.push(`área da fonte desconhecida: ${String(question.discipline)}`);
  }

  const letters = question.alternatives.map((alternative) => alternative.letter);
  if (question.alternatives.length !== 5) {
    reasons.push(`esperadas 5 alternativas, encontradas ${question.alternatives.length}`);
  }
  for (const letter of LETTERS) {
    const count = letters.filter((value) => value === letter).length;
    if (count !== 1) {
      reasons.push(`alternativa ${letter} presente ${count} vez(es)`);
    }
  }

  const correct = question.alternatives.filter((alternative) => alternative.isCorrect);
  if (options.annulled) {
    if (correct.length !== 0) {
      reasons.push(`questão anulada não deve ter alternativa correta, encontradas ${correct.length}`);
    }
    if (question.correctAlternative !== null) {
      reasons.push('questão anulada não deve ter gabarito');
    }
  } else {
    if (correct.length !== 1) {
      reasons.push(`esperada 1 alternativa correta, encontradas ${correct.length}`);
    }

    const answer = question.correctAlternative;
    if (answer === null || !LETTERS.includes(answer)) {
      reasons.push('gabarito da fonte ausente ou inválido');
    } else if (correct.length === 1 && correct[0]?.letter !== answer) {
      reasons.push(`gabarito ${answer} diverge da alternativa marcada ${correct[0]?.letter ?? '?'}`);
    }
  }

  for (const alternative of question.alternatives) {
    // A Fonte A usa `text = null` + `file` para alternativas que são imagens.
    const hasText = Boolean(alternative.text && alternative.text.trim() !== '');
    if (!hasText && !alternative.file) {
      reasons.push(`alternativa ${alternative.letter} sem texto e sem arquivo`);
    }
  }

  return { ok: reasons.length === 0, reasons };
}
