export type Letter = 'A' | 'B' | 'C' | 'D' | 'E';

export interface SourceAlternative {
  letter: Letter;
  text: string | null;
  file: string | null;
  isCorrect: boolean;
}

export interface SourceQuestion {
  title: string;
  index: number;
  discipline: string | null;
  language: string | null;
  year: number;
  context: string | null;
  files: string[];
  correctAlternative: Letter | null;
  alternativesIntroduction: string | null;
  alternatives: SourceAlternative[];
}

export interface SourceExamSummary {
  title: string;
  year: number;
  disciplines: Array<{ label: string; value: string }>;
  languages: Array<{ label: string; value: string }>;
  questions?: Array<{
    title: string;
    index: number;
    discipline: string | null;
    language: string | null;
  }>;
}

export interface ExamBundle {
  year: number;
  exam: SourceExamSummary;
  questions: SourceQuestion[];
}

export interface OfficialAnswers {
  byNumber: Map<number, Letter>;
  anuladas: Set<number>;
  byLanguage: {
    ingles: Map<number, Letter>;
    espanhol: Map<number, Letter>;
  };
  sourceUrl: string;
}
