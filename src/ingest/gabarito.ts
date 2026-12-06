import type { Letter, OfficialAnswers } from './types.js';

const ANSWER = /^[A-E]$/;
const NUMBER = /^\d{1,3}$/;

export function parseGabaritoText(text: string, sourceUrl: string): OfficialAnswers {
  const tokens = text.split(/\s+/).filter(Boolean);
  const byNumber = new Map<number, Letter>();
  const anuladas = new Set<number>();
  const byLanguage = {
    ingles: new Map<number, Letter>(),
    espanhol: new Map<number, Letter>(),
  };

  for (let index = 0; index < tokens.length; index += 1) {
    let token = tokens[index];
    // O PDF do INEP quebra números como "121" em "12 1" antes da letra do gabarito.
    if (
      /^\d{2}$/.test(token ?? '') &&
      /^[1-9]$/.test(tokens[index + 1] ?? '') &&
      ANSWER.test(tokens[index + 2] ?? '')
    ) {
      token = `${token}${tokens[index + 1]}`;
      index += 1;
    }
    if (!token || !NUMBER.test(token)) continue;
    const number = Number(token);
    if (number < 1 || number > 180) continue;

    const first = tokens[index + 1];
    if (/^anulado$/i.test(first ?? '')) {
      anuladas.add(number);
      index += 1;
      continue;
    }
    if (!first || !ANSWER.test(first)) continue;

    const second = tokens[index + 2];
    if (number <= 5 && second && ANSWER.test(second)) {
      byLanguage.ingles.set(number, first as Letter);
      byLanguage.espanhol.set(number, second as Letter);
      index += 2;
      continue;
    }

    byNumber.set(number, first as Letter);
    index += 1;
  }

  return { byNumber, anuladas, byLanguage, sourceUrl };
}
