import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  text,
} from "drizzle-orm/pg-core";

export const examsTable = pgTable("exams", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  board: text("board").notNull().default("Banca"),
  examDate: text("exam_date"),
  createdAt: text("created_at").notNull(),
});

export const topicsTable = pgTable("topics", {
  id: text("id").primaryKey(),
  examId: text("exam_id")
    .notNull()
    .default("exam-bnb")
    .references(() => examsTable.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  title: text("title").notNull(),
  block: text("block").notNull(),
  discipline: text("discipline").notNull(),
  professor: text("professor").notNull().default("A definir"),
  pages: integer("pages").notNull().default(0),
  pagesRead: integer("pages_read").notNull().default(0),
  wave: text("wave").notNull(),
  targetWeek: text("target_week").notNull().default("N/A"),
  priority: integer("priority").notNull().default(2),
  priorityLabel: text("priority_label").notNull().default("2 - Alta"),
  triage: text("triage").notNull().default("🔴 Estudo Completo"),
  estimatedHours: doublePrecision("estimated_hours").notNull().default(0),
  studiedHours: doublePrecision("studied_hours").notNull().default(0),
  status: text("status").notNull().default("A Estudar"),
  questionsDone: integer("questions_done").notNull().default(0),
  questionsCorrect: integer("questions_correct").notNull().default(0),
  reviewStage: integer("review_stage").notNull().default(0),
  nextReviewAt: text("next_review_at"),
  strategyNotes: text("strategy_notes").notNull().default(""),
  progressBookmark: text("progress_bookmark").notNull().default(""),
  cycleOrder: integer("cycle_order").notNull().default(0),
  lastStudiedAt: text("last_studied_at"),
});

export const studySessionsTable = pgTable("study_sessions", {
  id: text("id").primaryKey(),
  examId: text("exam_id")
    .notNull()
    .default("exam-bnb")
    .references(() => examsTable.id, { onDelete: "cascade" }),
  topicId: text("topic_id")
    .notNull()
    .references(() => topicsTable.id, { onDelete: "cascade" }),
  studiedAt: text("studied_at").notNull(),
  studyDate: text("study_date").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  sessionType: text("session_type").notNull(),
  questionsDone: integer("questions_done").notNull().default(0),
  questionsCorrect: integer("questions_correct").notNull().default(0),
  pagesRead: integer("pages_read").notNull().default(0),
  notes: text("notes").notNull().default(""),
});

export const studySettingsTable = pgTable("study_settings", {
  id: text("id").primaryKey(),
  examId: text("exam_id")
    .notNull()
    .default("exam-bnb")
    .references(() => examsTable.id, { onDelete: "cascade" }),
  weeklyGoalHours: doublePrecision("weekly_goal_hours").notNull().default(20),
  defaultBlockMinutes: integer("default_block_minutes").notNull().default(90),
  activeWave: text("active_wave").notNull().default("Todas as Ondas"),
  includeFixedSubjects: boolean("include_fixed_subjects").notNull().default(true),
  accuracyTarget: integer("accuracy_target").notNull().default(75),
});

export const errorNotesTable = pgTable("error_notes", {
  id: text("id").primaryKey(),
  examId: text("exam_id")
    .notNull()
    .default("exam-bnb")
    .references(() => examsTable.id, { onDelete: "cascade" }),
  topicId: text("topic_id")
    .notNull()
    .references(() => topicsTable.id, { onDelete: "cascade" }),
  questionSummary: text("question_summary").notNull(),
  correction: text("correction").notNull(),
  cause: text("cause").notNull().default("pegadinha_banca"),
  questionUrl: text("question_url").notNull().default(""),
  imageData: text("image_data"),
  resolved: boolean("resolved").notNull().default(false),
  reviewedCount: integer("reviewed_count").notNull().default(0),
  createdAt: text("created_at").notNull(),
});
