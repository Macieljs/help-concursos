import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { asc, desc, eq } from "drizzle-orm";
import { getDb, hasDatabaseUrl } from "./index";
import {
  errorNotesTable,
  examsTable,
  studySessionsTable,
  studySettingsTable,
  topicsTable,
} from "./schema";
import {
  createDefaultSettingsForExam,
  DEFAULT_EXAM,
  DEFAULT_EXAM_ID,
  DEFAULT_SETTINGS,
  getSeedTopics,
} from "@/lib/seed-data";
import { parseTopicsFromCSV } from "@/lib/csv";
import { computeNextReview, getExamWaves, toDateKey } from "@/lib/study-engine";
import {
  BootstrapData,
  CreateErrorNoteInput,
  CreateExamInput,
  CreateSessionInput,
  CreateTopicInput,
  ErrorCause,
  ErrorNote,
  ErrorNoteWithContext,
  Exam,
  PRIORITY_LABELS,
  ReviewStage,
  SessionType,
  StudySession,
  StudySettings,
  Topic,
  TopicStatus,
  UpdateSessionInput,
} from "@/lib/types";

interface LocalStore {
  exams: Exam[];
  topics: Topic[];
  sessions: StudySession[];
  settingsByExam: Record<string, StudySettings>;
  errorNotes: ErrorNote[];
}

const LOCAL_DB_DIR = path.join(process.cwd(), ".data");
const LOCAL_DB_PATH = path.join(LOCAL_DB_DIR, "study-db.json");

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString("hex")}`;
}

async function readLocalStore(): Promise<LocalStore> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalStore> & {
      settings?: StudySettings;
    };

    const exams: Exam[] =
      Array.isArray(parsed.exams) && parsed.exams.length > 0
        ? parsed.exams
        : [DEFAULT_EXAM];

    const fallbackExamId = exams[0].id;

    // Gracefully migrate legacy single-exam local JSON without losing any data
    const topics: Topic[] = Array.isArray(parsed.topics)
      ? parsed.topics.map((t) => ({
          ...t,
          examId: t.examId || fallbackExamId,
          progressBookmark: t.progressBookmark ?? "",
        }))
      : [];

    const sessions: StudySession[] = Array.isArray(parsed.sessions)
      ? parsed.sessions.map((s) => ({
          ...s,
          examId: s.examId || fallbackExamId,
        }))
      : [];

    const errorNotes: ErrorNote[] = Array.isArray(parsed.errorNotes)
      ? parsed.errorNotes.map((e) => ({
          ...e,
          examId: e.examId || fallbackExamId,
          questionUrl: e.questionUrl ?? "",
          imageData: e.imageData ?? null,
        }))
      : [];

    const settingsByExam: Record<string, StudySettings> =
      parsed.settingsByExam && typeof parsed.settingsByExam === "object"
        ? parsed.settingsByExam
        : {};

    if (!settingsByExam[fallbackExamId]) {
      settingsByExam[fallbackExamId] = {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        id: `settings-${fallbackExamId}`,
        examId: fallbackExamId,
      };
    }

    if (topics.length > 0 || exams.length > 1) {
      return { exams, topics, sessions, settingsByExam, errorNotes };
    }
  } catch {
    // First run or missing file — create seeded store below
  }

  const seeded: LocalStore = {
    exams: [DEFAULT_EXAM],
    topics: getSeedTopics(),
    sessions: [],
    settingsByExam: { [DEFAULT_EXAM_ID]: { ...DEFAULT_SETTINGS } },
    errorNotes: [],
  };
  await writeLocalStore(seeded);
  return seeded;
}

async function writeLocalStore(store: LocalStore): Promise<void> {
  await fs.mkdir(LOCAL_DB_DIR, { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(store, null, 2), "utf-8");
}

function mapExamRow(row: typeof examsTable.$inferSelect): Exam {
  return {
    id: row.id,
    name: row.name,
    board: row.board,
    examDate: row.examDate ?? null,
    createdAt: row.createdAt,
  };
}

function mapTopicRow(row: typeof topicsTable.$inferSelect): Topic {
  return {
    id: row.id,
    examId: row.examId,
    code: row.code,
    title: row.title,
    block: row.block,
    discipline: row.discipline,
    professor: row.professor,
    pages: row.pages,
    pagesRead: row.pagesRead,
    wave: row.wave,
    targetWeek: row.targetWeek,
    priority: row.priority,
    priorityLabel: row.priorityLabel,
    triage: row.triage,
    estimatedHours: row.estimatedHours,
    studiedHours: row.studiedHours,
    status: row.status as TopicStatus,
    questionsDone: row.questionsDone,
    questionsCorrect: row.questionsCorrect,
    reviewStage: row.reviewStage as ReviewStage,
    nextReviewAt: row.nextReviewAt ?? null,
    strategyNotes: row.strategyNotes,
    progressBookmark: row.progressBookmark ?? "",
    cycleOrder: row.cycleOrder,
    lastStudiedAt: row.lastStudiedAt ?? null,
  };
}

function mapSessionRow(row: typeof studySessionsTable.$inferSelect): StudySession {
  return {
    id: row.id,
    examId: row.examId,
    topicId: row.topicId,
    studiedAt: row.studiedAt,
    studyDate: row.studyDate,
    durationMinutes: row.durationMinutes,
    sessionType: row.sessionType as SessionType,
    questionsDone: row.questionsDone,
    questionsCorrect: row.questionsCorrect,
    pagesRead: row.pagesRead,
    notes: row.notes,
  };
}

function mapErrorNoteRow(row: typeof errorNotesTable.$inferSelect): ErrorNote {
  return {
    id: row.id,
    examId: row.examId,
    topicId: row.topicId,
    questionSummary: row.questionSummary,
    correction: row.correction,
    cause: row.cause as ErrorCause,
    questionUrl: row.questionUrl ?? "",
    imageData: row.imageData ?? null,
    resolved: row.resolved,
    reviewedCount: row.reviewedCount,
    createdAt: row.createdAt,
  };
}

async function ensureNeonSeeded(): Promise<void> {
  const db = getDb();
  const existingExams = await db.select({ id: examsTable.id }).from(examsTable).limit(1);
  if (existingExams.length === 0) {
    await db.insert(examsTable).values(DEFAULT_EXAM).onConflictDoNothing();
    const seedTopics = getSeedTopics();
    await db.insert(topicsTable).values(seedTopics).onConflictDoNothing();
    await db.insert(studySettingsTable).values(DEFAULT_SETTINGS).onConflictDoNothing();
  }
}

export async function getBootstrapData(
  requestedExamId?: string | null
): Promise<BootstrapData> {
  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const activeExam =
      (requestedExamId
        ? store.exams.find((e) => e.id === requestedExamId)
        : null) ?? store.exams[0];
    const activeExamId = activeExam.id;
    const examTopics = store.topics.filter((t) => t.examId === activeExamId);
    const settings =
      store.settingsByExam[activeExamId] ??
      createDefaultSettingsForExam(activeExamId);

    return {
      exams: store.exams,
      activeExamId,
      topics: examTopics,
      sessions: store.sessions.filter((s) => s.examId === activeExamId),
      settings,
      errorNotes: store.errorNotes.filter((e) => e.examId === activeExamId),
      storageMode: "local-json",
    };
  }

  await ensureNeonSeeded();
  const db = getDb();
  const examRows = await db
    .select()
    .from(examsTable)
    .orderBy(asc(examsTable.createdAt));
  const exams = examRows.map(mapExamRow);
  const activeExam =
    (requestedExamId ? exams.find((e) => e.id === requestedExamId) : null) ??
    exams[0];
  const activeExamId = activeExam.id;

  const [topicRows, sessionRows, settingsRows, errorRows] = await Promise.all([
    db
      .select()
      .from(topicsTable)
      .where(eq(topicsTable.examId, activeExamId))
      .orderBy(asc(topicsTable.cycleOrder)),
    db
      .select()
      .from(studySessionsTable)
      .where(eq(studySessionsTable.examId, activeExamId))
      .orderBy(desc(studySessionsTable.studiedAt)),
    db
      .select()
      .from(studySettingsTable)
      .where(eq(studySettingsTable.examId, activeExamId))
      .limit(1),
    db
      .select()
      .from(errorNotesTable)
      .where(eq(errorNotesTable.examId, activeExamId))
      .orderBy(desc(errorNotesTable.createdAt)),
  ]);

  return {
    exams,
    activeExamId,
    topics: topicRows.map(mapTopicRow),
    sessions: sessionRows.map(mapSessionRow),
    settings: settingsRows[0] ?? createDefaultSettingsForExam(activeExamId),
    errorNotes: errorRows.map(mapErrorNoteRow),
    storageMode: "neon",
  };
}

export async function createExam(input: CreateExamInput): Promise<{
  exam: Exam;
  importedCount: number;
}> {
  const examId = makeId("exam");
  const exam: Exam = {
    id: examId,
    name: input.name.trim(),
    board: input.board?.trim() || "Banca",
    examDate: input.examDate || null,
    createdAt: new Date().toISOString(),
  };

  const parsedTopics = input.csvText
    ? parseTopicsFromCSV(input.csvText, examId)
    : [];
  const { nonFixedWaves } = getExamWaves(parsedTopics);
  const initialWave = nonFixedWaves[0] ?? "Todas as Ondas";
  const settings = createDefaultSettingsForExam(examId, initialWave);

  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    store.exams.push(exam);
    store.settingsByExam[examId] = settings;
    if (parsedTopics.length > 0) {
      store.topics.push(...parsedTopics);
    }
    await writeLocalStore(store);
    return { exam, importedCount: parsedTopics.length };
  }

  await ensureNeonSeeded();
  const db = getDb();
  await db.insert(examsTable).values(exam);
  await db.insert(studySettingsTable).values(settings);
  if (parsedTopics.length > 0) {
    await db.insert(topicsTable).values(parsedTopics);
  }
  return { exam, importedCount: parsedTopics.length };
}

function applyExamPatch(
  cur: Exam,
  patch: { name?: string; board?: string; examDate?: string | null }
): Exam {
  return {
    ...cur,
    name: patch.name !== undefined ? patch.name.trim() : cur.name,
    board: patch.board !== undefined ? patch.board.trim() : cur.board,
    examDate: patch.examDate !== undefined ? patch.examDate : cur.examDate,
  };
}

export async function updateExam(
  id: string,
  patch: { name?: string; board?: string; examDate?: string | null }
): Promise<Exam | null> {
  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const idx = store.exams.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    const updated = applyExamPatch(store.exams[idx], patch);
    store.exams[idx] = updated;
    await writeLocalStore(store);
    return updated;
  }

  await ensureNeonSeeded();
  const db = getDb();
  const rows = await db
    .select()
    .from(examsTable)
    .where(eq(examsTable.id, id))
    .limit(1);
  if (!rows[0]) return null;
  const updated = applyExamPatch(mapExamRow(rows[0]), patch);
  await db.update(examsTable).set(updated).where(eq(examsTable.id, id));
  return updated;
}

export async function deleteExam(id: string): Promise<boolean> {
  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    if (store.exams.length <= 1) {
      throw new Error("Você precisa manter pelo menos 1 concurso ativo.");
    }
    const before = store.exams.length;
    store.exams = store.exams.filter((e) => e.id !== id);
    store.topics = store.topics.filter((t) => t.examId !== id);
    store.sessions = store.sessions.filter((s) => s.examId !== id);
    store.errorNotes = store.errorNotes.filter((e) => e.examId !== id);
    delete store.settingsByExam[id];
    await writeLocalStore(store);
    return store.exams.length < before;
  }

  await ensureNeonSeeded();
  const db = getDb();
  const all = await db.select({ id: examsTable.id }).from(examsTable);
  if (all.length <= 1) {
    throw new Error("Você precisa manter pelo menos 1 concurso ativo.");
  }
  await db.delete(examsTable).where(eq(examsTable.id, id));
  return true;
}

export async function createTopic(input: CreateTopicInput): Promise<Topic> {
  const examId = input.examId || DEFAULT_EXAM_ID;
  const priority = Math.max(0, Math.min(4, input.priority));
  const newTopic: Topic = {
    id: makeId("topic"),
    examId,
    code: input.code.trim() || "NEW-01",
    title: input.title.trim(),
    block: input.block || "Conhecimentos Específicos",
    discipline: input.discipline.trim() || "Geral",
    professor: input.professor?.trim() || "A definir",
    pages: Math.max(0, Number(input.pages) || 0),
    pagesRead: 0,
    wave: input.wave || "Fase 1",
    targetWeek: input.targetWeek?.trim() || "Semana 1",
    priority,
    priorityLabel: PRIORITY_LABELS[priority] ?? "2 - Alta",
    triage: input.triage || "🔴 Estudo Completo",
    estimatedHours: Math.max(0, Number(input.estimatedHours) || 0),
    studiedHours: 0,
    status: priority === 0 ? "Descartada" : "A Estudar",
    questionsDone: 0,
    questionsCorrect: 0,
    reviewStage: 0,
    nextReviewAt: null,
    strategyNotes: input.strategyNotes?.trim() || "",
    progressBookmark: "",
    cycleOrder: 9999,
    lastStudiedAt: null,
  };

  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const examTopics = store.topics.filter((t) => t.examId === examId);
    const maxOrder = examTopics.reduce((m, t) => Math.max(m, t.cycleOrder), 0);
    newTopic.cycleOrder = maxOrder + 10;
    store.topics.push(newTopic);
    await writeLocalStore(store);
    return newTopic;
  }

  await ensureNeonSeeded();
  const db = getDb();
  const existing = await db
    .select({ cycleOrder: topicsTable.cycleOrder })
    .from(topicsTable)
    .where(eq(topicsTable.examId, examId));
  const maxOrder = existing.reduce((m, t) => Math.max(m, t.cycleOrder), 0);
  newTopic.cycleOrder = maxOrder + 10;
  await db.insert(topicsTable).values(newTopic);
  return newTopic;
}

function extractTopicImportFields(item: Topic) {
  return {
    title: item.title,
    block: item.block,
    discipline: item.discipline,
    professor: item.professor,
    pages: item.pages,
    wave: item.wave,
    targetWeek: item.targetWeek,
    priority: item.priority,
    priorityLabel: item.priorityLabel,
    triage: item.triage,
    estimatedHours: item.estimatedHours,
    strategyNotes: item.strategyNotes,
  };
}

export async function importTopics(
  incoming: Topic[],
  mode: "merge" | "replace",
  examId: string = DEFAULT_EXAM_ID
): Promise<{ importedCount: number }> {
  const scoped = incoming.map((t) => ({ ...t, examId }));

  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    if (mode === "replace") {
      store.topics = [
        ...store.topics.filter((t) => t.examId !== examId),
        ...scoped,
      ];
      store.sessions = store.sessions.filter((s) => s.examId !== examId);
      store.errorNotes = store.errorNotes.filter((e) => e.examId !== examId);
    } else {
      const examTopics = store.topics.filter((t) => t.examId === examId);
      const byCode = new Map(examTopics.map((t) => [t.code.toLowerCase(), t]));
      let maxOrder = examTopics.reduce((m, t) => Math.max(m, t.cycleOrder), 0);
      for (const item of scoped) {
        const existing = byCode.get(item.code.toLowerCase());
        if (existing) {
          Object.assign(existing, extractTopicImportFields(item));
        } else {
          maxOrder += 10;
          store.topics.push({
            ...item,
            id: makeId("topic"),
            examId,
            cycleOrder: maxOrder,
          });
        }
      }
    }
    await writeLocalStore(store);
    return { importedCount: scoped.length };
  }

  await ensureNeonSeeded();
  const db = getDb();
  if (mode === "replace") {
    await db.delete(errorNotesTable).where(eq(errorNotesTable.examId, examId));
    await db
      .delete(studySessionsTable)
      .where(eq(studySessionsTable.examId, examId));
    await db.delete(topicsTable).where(eq(topicsTable.examId, examId));
    if (scoped.length > 0) {
      await db.insert(topicsTable).values(scoped);
    }
    return { importedCount: scoped.length };
  }

  const existingRows = await db
    .select()
    .from(topicsTable)
    .where(eq(topicsTable.examId, examId));
  const byCode = new Map(existingRows.map((t) => [t.code.toLowerCase(), t]));
  let maxOrder = existingRows.reduce((m, t) => Math.max(m, t.cycleOrder), 0);

  for (const item of scoped) {
    const existing = byCode.get(item.code.toLowerCase());
    if (existing) {
      await db
        .update(topicsTable)
        .set(extractTopicImportFields(item))
        .where(eq(topicsTable.id, existing.id));
    } else {
      maxOrder += 10;
      await db.insert(topicsTable).values({
        ...item,
        id: makeId("topic"),
        examId,
        cycleOrder: maxOrder,
      });
    }
  }

  return { importedCount: scoped.length };
}

export interface UpdateTopicPatch {
  title?: string;
  code?: string;
  block?: string;
  discipline?: string;
  professor?: string;
  pages?: number;
  pagesRead?: number;
  wave?: string;
  targetWeek?: string;
  priority?: number;
  triage?: string;
  estimatedHours?: number;
  status?: TopicStatus;
  strategyNotes?: string;
  progressBookmark?: string;
  cycleOrder?: number;
  nextReviewAt?: string | null;
  reviewStage?: ReviewStage;
  reviewAction?: "advance" | "master" | "reinforce" | "start";
  cycleAction?: "send-to-end" | "promote-top";
}

function applyTopicPatch(
  topic: Topic,
  sameExamTopics: Topic[],
  patch: UpdateTopicPatch
): Topic {
  const updated: Topic = { ...topic };

  if (patch.title !== undefined) updated.title = patch.title.trim();
  if (patch.code !== undefined) updated.code = patch.code.trim();
  if (patch.block !== undefined) updated.block = patch.block;
  if (patch.discipline !== undefined) updated.discipline = patch.discipline.trim();
  if (patch.professor !== undefined) updated.professor = patch.professor.trim();
  if (patch.pages !== undefined) updated.pages = Math.max(0, Number(patch.pages) || 0);
  if (patch.pagesRead !== undefined)
    updated.pagesRead = Math.max(0, Number(patch.pagesRead) || 0);
  if (patch.wave !== undefined) updated.wave = patch.wave;
  if (patch.targetWeek !== undefined) updated.targetWeek = patch.targetWeek;
  if (patch.priority !== undefined) {
    updated.priority = Math.max(0, Math.min(4, Number(patch.priority)));
    updated.priorityLabel = PRIORITY_LABELS[updated.priority] ?? "2 - Alta";
  }
  if (patch.triage !== undefined) updated.triage = patch.triage;
  if (patch.estimatedHours !== undefined)
    updated.estimatedHours = Math.max(0, Number(patch.estimatedHours) || 0);
  if (patch.status !== undefined) updated.status = patch.status;
  if (patch.strategyNotes !== undefined) updated.strategyNotes = patch.strategyNotes;
  if (patch.progressBookmark !== undefined)
    updated.progressBookmark = patch.progressBookmark.trim();
  if (patch.cycleOrder !== undefined) updated.cycleOrder = patch.cycleOrder;
  if (patch.nextReviewAt !== undefined) updated.nextReviewAt = patch.nextReviewAt;
  if (patch.reviewStage !== undefined) updated.reviewStage = patch.reviewStage;

  if (patch.reviewAction) {
    const todayKey = toDateKey();
    const res = computeNextReview(updated.reviewStage, todayKey, patch.reviewAction);
    updated.reviewStage = res.reviewStage;
    updated.nextReviewAt = res.nextReviewAt;
    if (patch.reviewAction === "master") {
      updated.status = "Dominada";
    } else if (updated.status === "A Estudar" || updated.status === "Dominada") {
      updated.status = "Em Revisão";
    }
  }

  if (patch.cycleAction === "send-to-end") {
    const maxOrder = sameExamTopics.reduce((m, t) => Math.max(m, t.cycleOrder), 680);
    updated.cycleOrder = maxOrder + 10;
  } else if (patch.cycleAction === "promote-top") {
    const minOrder = sameExamTopics.reduce((m, t) => Math.min(m, t.cycleOrder), 10);
    updated.cycleOrder = minOrder - 10;
  }

  return updated;
}

export async function updateTopic(
  id: string,
  patch: UpdateTopicPatch
): Promise<Topic | null> {
  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const idx = store.topics.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    const examId = store.topics[idx].examId;
    const sameExam = store.topics.filter((t) => t.examId === examId);
    const updated = applyTopicPatch(store.topics[idx], sameExam, patch);
    store.topics[idx] = updated;
    await writeLocalStore(store);
    return updated;
  }

  await ensureNeonSeeded();
  const db = getDb();
  const targetRows = await db
    .select()
    .from(topicsTable)
    .where(eq(topicsTable.id, id))
    .limit(1);
  if (!targetRows[0]) return null;
  const target = mapTopicRow(targetRows[0]);
  const sameExamRows = await db
    .select()
    .from(topicsTable)
    .where(eq(topicsTable.examId, target.examId));
  const updated = applyTopicPatch(target, sameExamRows.map(mapTopicRow), patch);
  await db.update(topicsTable).set(updated).where(eq(topicsTable.id, id));
  return updated;
}

export async function deleteTopic(id: string): Promise<boolean> {
  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const before = store.topics.length;
    store.topics = store.topics.filter((t) => t.id !== id);
    store.sessions = store.sessions.filter((s) => s.topicId !== id);
    store.errorNotes = store.errorNotes.filter((e) => e.topicId !== id);
    await writeLocalStore(store);
    return store.topics.length < before;
  }

  await ensureNeonSeeded();
  const db = getDb();
  await db.delete(topicsTable).where(eq(topicsTable.id, id));
  return true;
}

export async function createStudySession(
  input: CreateSessionInput
): Promise<{ session: StudySession; topic: Topic }> {
  const durationMinutes = Math.max(1, Math.round(Number(input.durationMinutes) || 0));
  const questionsDone = Math.max(0, Math.round(Number(input.questionsDone) || 0));
  const questionsCorrect = Math.min(
    questionsDone,
    Math.max(0, Math.round(Number(input.questionsCorrect) || 0))
  );
  const pagesRead = Math.max(0, Math.round(Number(input.pagesRead) || 0));
  const studyDate = input.studyDate || toDateKey();

  const applySessionToTopic = (
    topic: Topic,
    sameExamTopics: Topic[],
    session: StudySession,
    accuracyTarget: number
  ): Topic => {
    const updated: Topic = { ...topic };
    updated.studiedHours =
      Math.round((updated.studiedHours + durationMinutes / 60) * 100) / 100;
    updated.questionsDone += questionsDone;
    updated.questionsCorrect += questionsCorrect;
    updated.pagesRead =
      updated.pages > 0
        ? Math.min(updated.pages, updated.pagesRead + pagesRead)
        : updated.pagesRead + pagesRead;
    if (input.progressBookmark !== undefined) {
      updated.progressBookmark = input.progressBookmark.trim();
    }
    updated.lastStudiedAt = session.studiedAt;

    if (input.sessionType === "revisao" || input.advanceReview) {
      const next = computeNextReview(updated.reviewStage, studyDate, "advance", {
        questionsDone,
        questionsCorrect,
        accuracyTarget,
      });
      updated.reviewStage = next.reviewStage;
      updated.nextReviewAt = next.nextReviewAt;
      updated.status = "Em Revisão";
    } else {
      if (input.markTheoryCompleted) {
        updated.status = "Em Revisão";
        if (updated.reviewStage === 0) {
          const next = computeNextReview(0, studyDate, "start");
          updated.reviewStage = next.reviewStage;
          updated.nextReviewAt = next.nextReviewAt;
        }
      } else {
        if (updated.status === "A Estudar") {
          updated.status = "Em Andamento";
        }
        if (updated.status === "Em Revisão" && updated.reviewStage === 0) {
          const next = computeNextReview(0, studyDate, "start");
          updated.reviewStage = next.reviewStage;
          updated.nextReviewAt = next.nextReviewAt;
        }
      }
    }

    if (input.rotateInCycle === true) {
      const maxOrder = sameExamTopics.reduce((m, t) => Math.max(m, t.cycleOrder), 680);
      updated.cycleOrder = maxOrder + 10;
    }

    return updated;
  };

  const buildSession = (examId: string): StudySession => ({
    id: makeId("ses"),
    examId,
    topicId: input.topicId,
    studiedAt: new Date().toISOString(),
    studyDate,
    durationMinutes,
    sessionType: input.sessionType,
    questionsDone,
    questionsCorrect,
    pagesRead,
    notes: input.notes?.trim() || "",
  });

  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const idx = store.topics.findIndex((t) => t.id === input.topicId);
    if (idx === -1) throw new Error("Assunto não encontrado.");
    const target = store.topics[idx];
    const session = buildSession(target.examId);
    const sameExam = store.topics.filter((t) => t.examId === target.examId);
    const accuracyTarget =
      store.settingsByExam[target.examId]?.accuracyTarget ?? 75;
    const updatedTopic = applySessionToTopic(
      target,
      sameExam,
      session,
      accuracyTarget
    );
    store.topics[idx] = updatedTopic;
    store.sessions.unshift(session);
    await writeLocalStore(store);
    return { session, topic: updatedTopic };
  }

  await ensureNeonSeeded();
  const db = getDb();
  const targetRows = await db
    .select()
    .from(topicsTable)
    .where(eq(topicsTable.id, input.topicId))
    .limit(1);
  if (!targetRows[0]) throw new Error("Assunto não encontrado.");
  const target = mapTopicRow(targetRows[0]);
  const session = buildSession(target.examId);
  const [sameExamRows, settingsRows] = await Promise.all([
    db
      .select()
      .from(topicsTable)
      .where(eq(topicsTable.examId, target.examId)),
    db
      .select()
      .from(studySettingsTable)
      .where(eq(studySettingsTable.examId, target.examId))
      .limit(1),
  ]);
  const accuracyTarget = settingsRows[0]?.accuracyTarget ?? 75;
  const updatedTopic = applySessionToTopic(
    target,
    sameExamRows.map(mapTopicRow),
    session,
    accuracyTarget
  );
  await db.insert(studySessionsTable).values(session);
  await db
    .update(topicsTable)
    .set(updatedTopic)
    .where(eq(topicsTable.id, updatedTopic.id));

  return { session, topic: updatedTopic };
}

function revertSessionTotals(
  topic: Pick<Topic, "studiedHours" | "questionsDone" | "questionsCorrect" | "pagesRead">,
  session: Pick<StudySession, "durationMinutes" | "questionsDone" | "questionsCorrect" | "pagesRead">
) {
  const questionsDone = Math.max(0, topic.questionsDone - session.questionsDone);
  return {
    studiedHours: Math.max(
      0,
      Math.round((topic.studiedHours - session.durationMinutes / 60) * 100) / 100
    ),
    questionsDone,
    questionsCorrect: Math.min(
      questionsDone,
      Math.max(0, topic.questionsCorrect - session.questionsCorrect)
    ),
    pagesRead: Math.max(0, topic.pagesRead - session.pagesRead),
  };
}

function buildUpdatedSession(
  prev: StudySession,
  patch: UpdateSessionInput
): StudySession {
  const durationMinutes =
    patch.durationMinutes !== undefined
      ? Math.max(1, Math.min(720, Math.round(Number(patch.durationMinutes) || 0)))
      : prev.durationMinutes;
  const questionsDone =
    patch.questionsDone !== undefined
      ? Math.max(0, Math.round(Number(patch.questionsDone) || 0))
      : prev.questionsDone;
  const questionsCorrect =
    patch.questionsCorrect !== undefined
      ? Math.max(0, Math.round(Number(patch.questionsCorrect) || 0))
      : prev.questionsCorrect;
  if (questionsCorrect > questionsDone) {
    throw new Error(
      "O número de acertos não pode ser maior que o de questões feitas."
    );
  }
  const pagesRead =
    patch.pagesRead !== undefined
      ? Math.max(0, Math.round(Number(patch.pagesRead) || 0))
      : prev.pagesRead;

  return {
    ...prev,
    topicId:
      patch.topicId !== undefined && patch.topicId.trim()
        ? patch.topicId.trim()
        : prev.topicId,
    studyDate: patch.studyDate !== undefined ? patch.studyDate : prev.studyDate,
    durationMinutes,
    sessionType:
      patch.sessionType !== undefined ? patch.sessionType : prev.sessionType,
    questionsDone,
    questionsCorrect,
    pagesRead,
    notes: patch.notes !== undefined ? patch.notes.trim() : prev.notes,
  };
}

function applySessionEditToTopic(
  topic: Topic,
  prev: StudySession,
  next: StudySession,
  progressBookmark?: string
): Topic {
  const questionsDone = Math.max(
    0,
    topic.questionsDone + (next.questionsDone - prev.questionsDone)
  );
  const questionsCorrect = Math.min(
    questionsDone,
    Math.max(
      0,
      topic.questionsCorrect + (next.questionsCorrect - prev.questionsCorrect)
    )
  );
  const rawPages = Math.max(
    0,
    topic.pagesRead + (next.pagesRead - prev.pagesRead)
  );
  return {
    ...topic,
    studiedHours: Math.max(
      0,
      Math.round(
        (topic.studiedHours +
          (next.durationMinutes - prev.durationMinutes) / 60) *
          100
      ) / 100
    ),
    questionsDone,
    questionsCorrect,
    pagesRead: topic.pages > 0 ? Math.min(topic.pages, rawPages) : rawPages,
    progressBookmark:
      progressBookmark !== undefined
        ? progressBookmark.trim()
        : topic.progressBookmark,
  };
}

function applySessionMoveToTargetTopic(
  topic: Topic,
  next: StudySession,
  progressBookmark?: string
): Topic {
  const questionsDone = topic.questionsDone + next.questionsDone;
  const questionsCorrect = Math.min(
    questionsDone,
    topic.questionsCorrect + next.questionsCorrect
  );
  const rawPages = topic.pagesRead + next.pagesRead;
  return {
    ...topic,
    studiedHours:
      Math.round((topic.studiedHours + next.durationMinutes / 60) * 100) / 100,
    questionsDone,
    questionsCorrect,
    pagesRead: topic.pages > 0 ? Math.min(topic.pages, rawPages) : rawPages,
    progressBookmark:
      progressBookmark !== undefined
        ? progressBookmark.trim()
        : topic.progressBookmark,
    status: topic.status === "A Estudar" ? "Em Andamento" : topic.status,
    lastStudiedAt:
      !topic.lastStudiedAt || next.studiedAt > topic.lastStudiedAt
        ? next.studiedAt
        : topic.lastStudiedAt,
  };
}

export async function updateStudySession(
  id: string,
  patch: UpdateSessionInput
): Promise<{ session: StudySession; topics: Topic[] } | null> {
  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const sIdx = store.sessions.findIndex((s) => s.id === id);
    if (sIdx === -1) return null;
    const prev = store.sessions[sIdx];
    const next = buildUpdatedSession(prev, patch);
    const updatedTopics: Topic[] = [];

    if (next.topicId === prev.topicId) {
      const tIdx = store.topics.findIndex((t) => t.id === prev.topicId);
      if (tIdx !== -1) {
        const updatedTopic = applySessionEditToTopic(
          store.topics[tIdx],
          prev,
          next,
          patch.progressBookmark
        );
        store.topics[tIdx] = updatedTopic;
        updatedTopics.push(updatedTopic);
      }
    } else {
      const targetIdx = store.topics.findIndex((t) => t.id === next.topicId);
      if (targetIdx === -1 || store.topics[targetIdx].examId !== prev.examId) {
        throw new Error("Assunto não encontrado.");
      }
      const oldIdx = store.topics.findIndex((t) => t.id === prev.topicId);
      if (oldIdx !== -1) {
        const revertedOld: Topic = {
          ...store.topics[oldIdx],
          ...revertSessionTotals(store.topics[oldIdx], prev),
        };
        store.topics[oldIdx] = revertedOld;
        updatedTopics.push(revertedOld);
      }
      const movedTarget = applySessionMoveToTargetTopic(
        store.topics[targetIdx],
        next,
        patch.progressBookmark
      );
      store.topics[targetIdx] = movedTarget;
      updatedTopics.push(movedTarget);
    }

    store.sessions[sIdx] = next;
    await writeLocalStore(store);
    return { session: next, topics: updatedTopics };
  }

  await ensureNeonSeeded();
  const db = getDb();
  const rows = await db
    .select()
    .from(studySessionsTable)
    .where(eq(studySessionsTable.id, id))
    .limit(1);
  if (!rows[0]) return null;
  const prev = mapSessionRow(rows[0]);
  const next = buildUpdatedSession(prev, patch);
  const updatedTopics: Topic[] = [];

  if (next.topicId === prev.topicId) {
    const topicRows = await db
      .select()
      .from(topicsTable)
      .where(eq(topicsTable.id, prev.topicId))
      .limit(1);
    if (topicRows[0]) {
      const updatedTopic = applySessionEditToTopic(
        mapTopicRow(topicRows[0]),
        prev,
        next,
        patch.progressBookmark
      );
      await db
        .update(topicsTable)
        .set(updatedTopic)
        .where(eq(topicsTable.id, updatedTopic.id));
      updatedTopics.push(updatedTopic);
    }
  } else {
    const [targetRows, oldRows] = await Promise.all([
      db
        .select()
        .from(topicsTable)
        .where(eq(topicsTable.id, next.topicId))
        .limit(1),
      db
        .select()
        .from(topicsTable)
        .where(eq(topicsTable.id, prev.topicId))
        .limit(1),
    ]);
    if (!targetRows[0] || targetRows[0].examId !== prev.examId) {
      throw new Error("Assunto não encontrado.");
    }
    if (oldRows[0]) {
      const revertedOld: Topic = {
        ...mapTopicRow(oldRows[0]),
        ...revertSessionTotals(oldRows[0], prev),
      };
      await db
        .update(topicsTable)
        .set(revertedOld)
        .where(eq(topicsTable.id, revertedOld.id));
      updatedTopics.push(revertedOld);
    }
    const movedTarget = applySessionMoveToTargetTopic(
      mapTopicRow(targetRows[0]),
      next,
      patch.progressBookmark
    );
    await db
      .update(topicsTable)
      .set(movedTarget)
      .where(eq(topicsTable.id, movedTarget.id));
    updatedTopics.push(movedTarget);
  }

  await db
    .update(studySessionsTable)
    .set(next)
    .where(eq(studySessionsTable.id, next.id));

  return { session: next, topics: updatedTopics };
}

export async function deleteStudySession(id: string): Promise<boolean> {
  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const session = store.sessions.find((s) => s.id === id);
    if (!session) return false;
    store.sessions = store.sessions.filter((s) => s.id !== id);
    const topic = store.topics.find((t) => t.id === session.topicId);
    if (topic) {
      Object.assign(topic, revertSessionTotals(topic, session));
    }
    await writeLocalStore(store);
    return true;
  }

  await ensureNeonSeeded();
  const db = getDb();
  const rows = await db
    .select()
    .from(studySessionsTable)
    .where(eq(studySessionsTable.id, id))
    .limit(1);
  const session = rows[0];
  if (!session) return false;

  await db.delete(studySessionsTable).where(eq(studySessionsTable.id, id));
  const topicRows = await db
    .select()
    .from(topicsTable)
    .where(eq(topicsTable.id, session.topicId))
    .limit(1);
  const topic = topicRows[0];
  if (topic) {
    await db
      .update(topicsTable)
      .set(revertSessionTotals(topic, session))
      .where(eq(topicsTable.id, topic.id));
  }
  return true;
}

export async function updateSettings(
  patch: Partial<StudySettings>
): Promise<StudySettings> {
  const examId = patch.examId || DEFAULT_EXAM_ID;
  const settingsId = `settings-${examId}`;

  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const cur =
      store.settingsByExam[examId] ?? createDefaultSettingsForExam(examId);
    const next: StudySettings = { ...cur, ...patch, id: settingsId, examId };
    store.settingsByExam[examId] = next;
    await writeLocalStore(store);
    return next;
  }

  await ensureNeonSeeded();
  const db = getDb();
  const rows = await db
    .select()
    .from(studySettingsTable)
    .where(eq(studySettingsTable.examId, examId))
    .limit(1);
  const current = rows[0] ?? createDefaultSettingsForExam(examId);
  const next: StudySettings = {
    ...current,
    ...patch,
    id: current.id || settingsId,
    examId,
  };
  if (rows[0]) {
    await db
      .update(studySettingsTable)
      .set(next)
      .where(eq(studySettingsTable.id, next.id));
  } else {
    await db.insert(studySettingsTable).values(next);
  }
  return next;
}

function enrichErrorNotes(
  notes: ErrorNote[],
  examMap: Map<string, { name: string; board: string }>,
  topicMap: Map<string, { code: string; title: string; discipline: string }>
): ErrorNoteWithContext[] {
  return notes.map((note) => {
    const exam = examMap.get(note.examId);
    const topic = topicMap.get(note.topicId);
    return {
      ...note,
      examName: exam?.name ?? "Concurso",
      examBoard: exam?.board ?? "",
      topicCode: topic?.code ?? "",
      topicTitle: topic?.title ?? "Assunto removido",
      topicDiscipline: topic?.discipline ?? "Geral",
    };
  });
}

export async function listAllErrorNotesWithContext(): Promise<
  ErrorNoteWithContext[]
> {
  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const sorted = store.errorNotes
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return enrichErrorNotes(
      sorted,
      new Map(store.exams.map((e) => [e.id, e])),
      new Map(store.topics.map((t) => [t.id, t]))
    );
  }

  await ensureNeonSeeded();
  const db = getDb();
  const [examRows, topicRows, errorRows] = await Promise.all([
    db.select().from(examsTable),
    db
      .select({
        id: topicsTable.id,
        code: topicsTable.code,
        title: topicsTable.title,
        discipline: topicsTable.discipline,
      })
      .from(topicsTable),
    db
      .select()
      .from(errorNotesTable)
      .orderBy(desc(errorNotesTable.createdAt)),
  ]);

  return enrichErrorNotes(
    errorRows.map(mapErrorNoteRow),
    new Map(examRows.map((e) => [e.id, e])),
    new Map(topicRows.map((t) => [t.id, t]))
  );
}

export async function createErrorNote(
  input: CreateErrorNoteInput
): Promise<ErrorNote> {
  const buildNote = (examId: string): ErrorNote => ({
    id: makeId("err"),
    examId,
    topicId: input.topicId,
    questionSummary: input.questionSummary.trim(),
    correction: input.correction.trim(),
    cause: input.cause || "pegadinha_banca",
    questionUrl: input.questionUrl?.trim() || "",
    imageData: input.imageData?.trim() || null,
    resolved: false,
    reviewedCount: 0,
    createdAt: new Date().toISOString(),
  });

  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const topic = store.topics.find((t) => t.id === input.topicId);
    if (!topic) throw new Error("Assunto não encontrado.");
    const note = buildNote(topic.examId);
    store.errorNotes.unshift(note);
    await writeLocalStore(store);
    return note;
  }

  await ensureNeonSeeded();
  const db = getDb();
  const topicRows = await db
    .select({ examId: topicsTable.examId })
    .from(topicsTable)
    .where(eq(topicsTable.id, input.topicId))
    .limit(1);
  if (!topicRows[0]) throw new Error("Assunto não encontrado.");
  const note = buildNote(topicRows[0].examId);
  await db.insert(errorNotesTable).values(note);
  return note;
}

export async function updateErrorNote(
  id: string,
  patch: {
    topicId?: string;
    questionSummary?: string;
    correction?: string;
    cause?: ErrorCause;
    questionUrl?: string;
    imageData?: string | null;
    resolved?: boolean;
    incrementReview?: boolean;
  }
): Promise<ErrorNote | null> {
  const apply = (current: ErrorNote): ErrorNote => ({
    ...current,
    topicId:
      patch.topicId !== undefined && patch.topicId.trim()
        ? patch.topicId.trim()
        : current.topicId,
    questionSummary:
      patch.questionSummary !== undefined
        ? patch.questionSummary.trim()
        : current.questionSummary,
    correction:
      patch.correction !== undefined
        ? patch.correction.trim()
        : current.correction,
    cause: patch.cause ?? current.cause,
    questionUrl:
      patch.questionUrl !== undefined
        ? patch.questionUrl.trim()
        : current.questionUrl,
    imageData:
      patch.imageData !== undefined ? patch.imageData : current.imageData,
    resolved: patch.resolved !== undefined ? patch.resolved : current.resolved,
    reviewedCount: patch.incrementReview
      ? current.reviewedCount + 1
      : current.reviewedCount,
  });

  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const idx = store.errorNotes.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    const updated = apply(store.errorNotes[idx]);
    store.errorNotes[idx] = updated;
    await writeLocalStore(store);
    return updated;
  }

  await ensureNeonSeeded();
  const db = getDb();
  const rows = await db
    .select()
    .from(errorNotesTable)
    .where(eq(errorNotesTable.id, id))
    .limit(1);
  if (!rows[0]) return null;
  const updated = apply(mapErrorNoteRow(rows[0]));
  await db.update(errorNotesTable).set(updated).where(eq(errorNotesTable.id, id));
  return updated;
}

export async function deleteErrorNote(id: string): Promise<boolean> {
  if (!hasDatabaseUrl()) {
    const store = await readLocalStore();
    const before = store.errorNotes.length;
    store.errorNotes = store.errorNotes.filter((e) => e.id !== id);
    await writeLocalStore(store);
    return store.errorNotes.length < before;
  }

  await ensureNeonSeeded();
  const db = getDb();
  await db.delete(errorNotesTable).where(eq(errorNotesTable.id, id));
  return true;
}
