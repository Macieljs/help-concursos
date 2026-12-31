export type TopicStatus =
  | "A Estudar"
  | "Em Andamento"
  | "Em Revisão"
  | "Dominada"
  | "Descartada";

export type SessionType = "teoria" | "revisao" | "questoes" | "simulado";

export type ErrorCause =
  | "pegadinha_banca"
  | "lacuna_teorica"
  | "esquecimento"
  | "falta_atencao";

export const ERROR_CAUSE_LABELS: Record<ErrorCause, string> = {
  pegadinha_banca: "Pegadinha da banca",
  lacuna_teorica: "Lacuna teórica",
  esquecimento: "Esquecimento",
  falta_atencao: "Falta de atenção",
};

export interface Exam {
  id: string;
  name: string;
  board: string;
  examDate: string | null;
  createdAt: string;
}

export interface CreateExamInput {
  name: string;
  board?: string;
  examDate?: string | null;
  csvText?: string;
}

export interface ErrorNote {
  id: string;
  examId: string;
  topicId: string;
  questionSummary: string;
  correction: string;
  cause: ErrorCause;
  questionUrl: string;
  imageData: string | null;
  resolved: boolean;
  reviewedCount: number;
  createdAt: string;
}

export interface ErrorNoteWithContext extends ErrorNote {
  examName: string;
  examBoard: string;
  topicCode: string;
  topicTitle: string;
  topicDiscipline: string;
}

export interface CreateErrorNoteInput {
  examId?: string;
  topicId: string;
  questionSummary: string;
  correction: string;
  cause: ErrorCause;
  questionUrl?: string;
  imageData?: string | null;
}

export type ReviewStage = 0 | 1 | 2 | 3 | 4 | 5;
// 0 = Não agendada, 1 = 24h, 2 = 7d, 3 = 15d, 4 = 30d, 5 = Manutenção contínua (45d/60d)

export interface Topic {
  id: string;
  examId: string;
  code: string;
  title: string;
  block: string;
  discipline: string;
  professor: string;
  pages: number;
  pagesRead: number;
  wave: string;
  targetWeek: string;
  priority: number; // 1 = Crítica, 2 = Alta, 3 = Média, 4 = Baixa, 0 = Ignorar
  priorityLabel: string;
  triage: string;
  estimatedHours: number;
  studiedHours: number;
  status: TopicStatus;
  questionsDone: number;
  questionsCorrect: number;
  reviewStage: ReviewStage;
  nextReviewAt: string | null; // YYYY-MM-DD
  strategyNotes: string;
  progressBookmark: string;
  cycleOrder: number;
  lastStudiedAt: string | null; // ISO string
}

export interface StudySession {
  id: string;
  examId: string;
  topicId: string;
  studiedAt: string; // ISO string (e.g. 2026-12-24T14:30:00.000Z)
  studyDate: string; // YYYY-MM-DD local calendar day
  durationMinutes: number;
  sessionType: SessionType;
  questionsDone: number;
  questionsCorrect: number;
  pagesRead: number;
  notes: string;
}

export interface StudySettings {
  id: string;
  examId: string;
  weeklyGoalHours: number;
  defaultBlockMinutes: number;
  activeWave: string;
  includeFixedSubjects: boolean;
  accuracyTarget: number;
}

export interface BootstrapData {
  exams: Exam[];
  activeExamId: string;
  topics: Topic[];
  sessions: StudySession[];
  settings: StudySettings;
  errorNotes: ErrorNote[];
  storageMode: "neon" | "local-json";
}

export interface CreateSessionInput {
  examId?: string;
  topicId: string;
  studyDate: string; // YYYY-MM-DD
  durationMinutes: number;
  sessionType: SessionType;
  questionsDone: number;
  questionsCorrect: number;
  pagesRead: number;
  notes: string;
  progressBookmark?: string;
  markTheoryCompleted?: boolean;
  advanceReview?: boolean;
  rotateInCycle?: boolean;
}

export interface UpdateSessionInput {
  topicId?: string;
  studyDate?: string; // YYYY-MM-DD
  durationMinutes?: number;
  sessionType?: SessionType;
  questionsDone?: number;
  questionsCorrect?: number;
  pagesRead?: number;
  notes?: string;
  progressBookmark?: string;
}

export interface CreateTopicInput {
  examId?: string;
  code: string;
  title: string;
  block: string;
  discipline: string;
  professor?: string;
  pages?: number;
  wave: string;
  targetWeek?: string;
  priority: number;
  triage?: string;
  estimatedHours: number;
  strategyNotes?: string;
}

export const REVIEW_STAGE_META: Record<
  ReviewStage,
  { label: string; short: string; days: number | null }
> = {
  0: { label: "Sem revisão", short: "—", days: null },
  1: { label: "Revisão 24h", short: "24h", days: 1 },
  2: { label: "Revisão 7 dias", short: "7d", days: 7 },
  3: { label: "Revisão 15 dias", short: "15d", days: 15 },
  4: { label: "Revisão 30 dias", short: "30d", days: 30 },
  5: { label: "Manutenção (45d+)", short: "45d+", days: 45 },
};

export const PRIORITY_LABELS: Record<number, string> = {
  1: "1 - Crítica",
  2: "2 - Alta",
  3: "3 - Média",
  4: "4 - Baixa",
  0: "0 - Ignorar",
};
