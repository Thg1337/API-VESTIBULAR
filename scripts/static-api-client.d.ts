export interface StaticExam {
  id: number;
  year: number;
  day: number | null;
  source: string;
  questions: number;
  json: string;
  gz?: string;
}

export interface StaticQuestion {
  id: number;
  examId: number;
  year?: number;
  day?: number | null;
  source?: string | null;
  institution?: string | null;
  number?: number;
  area?: string | null;
  subject?: string | null;
  topic?: string | null;
  language?: string | null;
  answer?: string | null;
  status?: string | null;
  questionType?: string | null;
  hasImage?: boolean;
  answerVerified?: boolean;
  simulado?: boolean;
  preview?: string;
}

export interface StaticSearchFilters {
  examId?: number;
  year?: number;
  source?: string;
  institution?: string;
  day?: number;
  area?: string;
  subject?: string;
  topic?: string;
  language?: string;
  answer?: string;
  status?: string;
  hasImage?: boolean;
  answerVerified?: boolean;
  questionType?: string;
  simulado?: boolean;
  limit?: number;
  offset?: number;
}

export interface StaticSearchResult {
  data: StaticQuestion[];
  total: number;
  limit: number;
  offset: number;
}

export interface StaticClient {
  baseUrl: string;
  getIndex(): Promise<{ exams: StaticExam[]; searchIndex?: string; questionMap?: string }>;
  refresh(): Promise<unknown>;
  listExams(): Promise<StaticExam[]>;
  findExam(selector: number | string | (Omit<Partial<StaticExam>, 'id'> & { id?: number | string })): Promise<StaticExam | null>;
  getExam(selector: number | string | (Omit<Partial<StaticExam>, 'id'> & { id?: number | string })): Promise<{ data: StaticQuestion[] }>;
  getQuestions(selector: number | string | (Omit<Partial<StaticExam>, 'id'> & { id?: number | string })): Promise<StaticQuestion[]>;
  getSearchIndex(): Promise<unknown>;
  getQuestion(id: number | string): Promise<StaticQuestion>;
  search(query?: string, filters?: StaticSearchFilters): Promise<StaticSearchResult>;
  imageUrl(url: string): string;
  resolveHtml(html: string): string;
}

export function createClient(options?: { baseUrl?: string | URL }): StaticClient;

export default createClient;
