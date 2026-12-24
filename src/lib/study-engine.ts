import {
  REVIEW_STAGE_META,
  ReviewStage,
  StudySession,
  StudySettings,
  Topic,
} from "./types";

/**
 * Timezone-safe YYYY-MM-DD local date helper.
 */
export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateKey: string, days: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function diffDays(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatShortDateBR(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
}

export function formatHours(hours: number): string {
  if (hours === 0) return "0h";
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}h`;
}

export function formatMinutes(minutes: number): string {
  if (minutes <= 0) return "0min";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

export function getAccuracy(done: number, correct: number): number | null {
  if (done <= 0) return null;
  return Math.round((correct / done) * 100);
}

export interface ReviewPerformanceContext {
  questionsDone?: number;
  questionsCorrect?: number;
  accuracyTarget?: number;
}

/**
 * Adaptive spaced repetition schedule:
 * 24h (1d) -> 7d -> 15d -> 30d -> Continuous Maintenance (45d / 60d).
 * Low accuracy in review sessions shortens the next interval (1d or 3d);
 * strong accuracy (>= 85%) stretches maintenance to 60d.
 * Explicit `master` pauses/archives scheduling (`nextReviewAt = null`).
 */
export function computeNextReview(
  currentStage: ReviewStage,
  referenceDateKey: string,
  action: "start" | "advance" | "reinforce" | "master",
  perf?: ReviewPerformanceContext
): { reviewStage: ReviewStage; nextReviewAt: string | null; intervalDays: number | null } {
  if (action === "master") {
    return { reviewStage: 5, nextReviewAt: null, intervalDays: null };
  }
  if (action === "reinforce") {
    return { reviewStage: 1, nextReviewAt: addDays(referenceDateKey, 1), intervalDays: 1 };
  }
  if (action === "start") {
    if (currentStage === 0) {
      return { reviewStage: 1, nextReviewAt: addDays(referenceDateKey, 1), intervalDays: 1 };
    }
    const days = REVIEW_STAGE_META[currentStage].days ?? 45;
    return {
      reviewStage: currentStage,
      nextReviewAt: addDays(referenceDateKey, days),
      intervalDays: days,
    };
  }

  // Adaptive advance based on session performance when >= 3 questions were solved
  const qDone = perf?.questionsDone ?? 0;
  const qCorrect = perf?.questionsCorrect ?? 0;
  const target = perf?.accuracyTarget ?? 75;
  const sessionAcc = qDone >= 3 ? getAccuracy(qDone, qCorrect) : null;

  if (sessionAcc !== null && sessionAcc < target) {
    // Severe drop -> reinforce in 24h; moderate drop -> step back and reinforce in 3d
    if (sessionAcc < Math.max(50, target - 15)) {
      return {
        reviewStage: 1,
        nextReviewAt: addDays(referenceDateKey, 1),
        intervalDays: 1,
      };
    }
    const reducedStage = Math.max(1, currentStage - 1) as ReviewStage;
    return {
      reviewStage: reducedStage,
      nextReviewAt: addDays(referenceDateKey, 3),
      intervalDays: 3,
    };
  }

  const nextStage = Math.min(5, currentStage + 1) as ReviewStage;
  if (nextStage === 5) {
    const highMastery =
      sessionAcc !== null && qDone >= 5 && sessionAcc >= Math.max(85, target + 10);
    const days = highMastery ? 60 : 45;
    return {
      reviewStage: 5,
      nextReviewAt: addDays(referenceDateKey, days),
      intervalDays: days,
    };
  }

  const days = REVIEW_STAGE_META[nextStage].days ?? 1;
  return {
    reviewStage: nextStage,
    nextReviewAt: addDays(referenceDateKey, days),
    intervalDays: days,
  };
}

function extractWeekNumber(targetWeek: string): number {
  const m = targetWeek.match(/\d+/);
  return m ? Number(m[0]) : 99;
}

export interface CycleBlock {
  discipline: string;
  shortDiscipline: string;
  isFixed: boolean;
  completedInRound: boolean;
  sessionCount: number;
  topic: Topic;
  pendingTopicsCount: number;
  totalTopicsCount: number;
}

export interface DisciplineCycleState {
  roundNumber: number;
  completedCount: number;
  totalCount: number;
  blocks: CycleBlock[];
  activeBlock: CycleBlock | null;
}

export function shortenDiscipline(name: string): string {
  return name
    .replace(/^Tópico \d+\s*-\s*/i, "")
    .replace(/\s*\((FGV|Cebraspe|CESPE|FCC|Cesgranrio|Vunesp)\)/i, "")
    .trim();
}

export function isFixedWave(wave: string): boolean {
  return wave.toLowerCase().startsWith("fixa");
}

export function shortenWave(wave: string): string {
  return wave
    .split(" - ")[0]
    .replace(/\s*\(Toda Semana\)/i, "")
    .trim();
}

/**
 * Dynamically discovers the waves/phases present in an exam's active topics.
 */
export function getExamWaves(topics: Topic[]): {
  allWaves: string[];
  nonFixedWaves: string[];
  hasFixed: boolean;
  hasLacunas: boolean;
} {
  const active = topics.filter((t) => t.status !== "Descartada");
  const seen = new Set<string>();
  const allWaves: string[] = [];
  let hasFixed = false;
  let hasLacunas = false;

  for (const t of active) {
    if (isFixedWave(t.wave)) hasFixed = true;
    if (t.block.toLowerCase().includes("lacuna")) hasLacunas = true;
    if (t.wave && !seen.has(t.wave)) {
      seen.add(t.wave);
      allWaves.push(t.wave);
    }
  }

  // Keep Fixa first, then preserve natural order (Onda 1, Onda 2, etc.)
  allWaves.sort((a, b) => {
    const aFix = isFixedWave(a);
    const bFix = isFixedWave(b);
    if (aFix !== bFix) return aFix ? -1 : 1;
    return a.localeCompare(b, "pt-BR", { numeric: true });
  });

  const nonFixedWaves = allWaves.filter((w) => !isFixedWave(w));
  return { allWaves, nonFixedWaves, hasFixed, hasLacunas };
}

/**
 * Builds a true rotating Study Cycle by Discipline (Volta por Disciplina).
 * Interleaves active wave IT disciplines with Fixed basics (Português & RLM),
 * tracks completion per round from real sessions, and respects manual Topo/Pular actions.
 */
export function buildDisciplineCycle(
  topics: Topic[],
  sessions: StudySession[],
  settings: StudySettings
): DisciplineCycleState {
  const eligible = topics.filter(
    (t) =>
      t.status !== "Descartada" &&
      t.status !== "Dominada" &&
      t.priority > 0
  );

  const topicStageRank = (t: Topic): number => {
    if (t.cycleOrder <= 0) return -1; // Explicitly promoted to top
    if (t.cycleOrder > 680) return 3; // Explicitly skipped/deferred
    if (t.status === "Em Andamento") return 0; // Finish what you started first
    if (t.status === "A Estudar") return 1;
    return 2; // Em Revisão (only picked once theory is finished for all topics in this discipline)
  };

  const sortTopics = (list: Topic[]) =>
    [...list].sort((a, b) => {
      const rankDiff = topicStageRank(a) - topicStageRank(b);
      if (rankDiff !== 0) return rankDiff;
      if (a.cycleOrder !== b.cycleOrder) return a.cycleOrder - b.cycleOrder;
      if (a.priority !== b.priority) return a.priority - b.priority;
      return extractWeekNumber(a.targetWeek) - extractWeekNumber(b.targetWeek);
    });

  // Group eligible topics by discipline (split into Fixed vs Wave)
  const fixedMap = new Map<string, Topic[]>();
  const waveMap = new Map<string, Topic[]>();

  const { nonFixedWaves } = getExamWaves(eligible);
  const resolvedWave =
    settings.activeWave === "Todas as Ondas" ||
    isFixedWave(settings.activeWave) ||
    nonFixedWaves.includes(settings.activeWave)
      ? settings.activeWave
      : nonFixedWaves[0] ?? "Todas as Ondas";

  for (const t of eligible) {
    if (isFixedWave(t.wave)) {
      const arr = fixedMap.get(t.discipline) ?? [];
      arr.push(t);
      fixedMap.set(t.discipline, arr);
    } else if (
      resolvedWave === "Todas as Ondas" ||
      t.wave === resolvedWave
    ) {
      const arr = waveMap.get(t.discipline) ?? [];
      arr.push(t);
      waveMap.set(t.discipline, arr);
    }
  }

  // Build ordered discipline list: interleave 1 IT discipline <-> 1 Fixed discipline
  const waveDisciplines = Array.from(waveMap.entries()).map(([discipline, list]) => ({
    discipline,
    isFixed: false,
    topics: sortTopics(list),
  }));
  const fixedDisciplines = Array.from(fixedMap.entries()).map(([discipline, list]) => ({
    discipline,
    isFixed: true,
    topics: sortTopics(list),
  }));

  let interleaved: { discipline: string; isFixed: boolean; topics: Topic[] }[] = [];
  if (isFixedWave(resolvedWave)) {
    interleaved = fixedDisciplines;
  } else if (!settings.includeFixedSubjects || fixedDisciplines.length === 0) {
    interleaved = waveDisciplines;
  } else {
    let w = 0;
    let f = 0;
    while (w < waveDisciplines.length || f < fixedDisciplines.length) {
      if (w < waveDisciplines.length) interleaved.push(waveDisciplines[w++]);
      if (f < fixedDisciplines.length) interleaved.push(fixedDisciplines[f++]);
    }
  }

  if (interleaved.length === 0) {
    return {
      roundNumber: 1,
      completedCount: 0,
      totalCount: 0,
      blocks: [],
      activeBlock: null,
    };
  }

  // Chronological round progression across ONLY active disciplines and real cycle blocks
  // (excludes quick reviews and short <20m logs so they never burn a cycle block,
  //  and prevents wave switches or newly added disciplines from distorting prior rounds).
  const topicToDiscipline = new Map(topics.map((t) => [t.id, t.discipline]));
  const activeDisciplineSet = new Set(interleaved.map((d) => d.discipline));
  const qualifyingSessions = sessions
    .filter((s) => {
      if (s.sessionType === "revisao" || s.durationMinutes < 20) return false;
      const disc = topicToDiscipline.get(s.topicId);
      return Boolean(disc && activeDisciplineSet.has(disc));
    })
    .sort((a, b) => a.studiedAt.localeCompare(b.studiedAt));

  const sessionCounts = new Map<string, number>();
  const roundDone = new Set<string>();
  let roundNumber = 1;

  for (const s of qualifyingSessions) {
    const disc = topicToDiscipline.get(s.topicId)!;
    sessionCounts.set(disc, (sessionCounts.get(disc) ?? 0) + 1);
    roundDone.add(disc);
    if (roundDone.size === activeDisciplineSet.size) {
      roundNumber += 1;
      roundDone.clear();
    }
  }

  // Compute total topics per discipline (for subtle counter)
  const totalByDiscipline = new Map<string, number>();
  for (const t of topics) {
    if (t.status === "Descartada") continue;
    totalByDiscipline.set(
      t.discipline,
      (totalByDiscipline.get(t.discipline) ?? 0) + 1
    );
  }

  const rawBlocks: (CycleBlock & { slotIndex: number })[] = interleaved.map(
    (entry, slotIndex) => {
      const count = sessionCounts.get(entry.discipline) ?? 0;
      const activeTopic = entry.topics[0];
      return {
        discipline: entry.discipline,
        shortDiscipline: shortenDiscipline(entry.discipline),
        isFixed: entry.isFixed,
        completedInRound: roundDone.has(entry.discipline),
        sessionCount: count,
        topic: activeTopic,
        pendingTopicsCount: entry.topics.length,
        totalTopicsCount: totalByDiscipline.get(entry.discipline) ?? entry.topics.length,
        slotIndex,
      };
    }
  );

  // Order pending blocks respecting manual Promote (cycleOrder <= 0) and Skip (cycleOrder > 680)
  const pending = rawBlocks
    .filter((b) => !b.completedInRound)
    .sort((a, b) => {
      const aPromoted = a.topic.cycleOrder <= 0;
      const bPromoted = b.topic.cycleOrder <= 0;
      if (aPromoted !== bPromoted) return aPromoted ? -1 : 1;
      if (aPromoted && bPromoted) return a.topic.cycleOrder - b.topic.cycleOrder;

      const aDeferred = a.topic.cycleOrder > 680;
      const bDeferred = b.topic.cycleOrder > 680;
      if (aDeferred !== bDeferred) return aDeferred ? 1 : -1;
      if (aDeferred && bDeferred) return a.topic.cycleOrder - b.topic.cycleOrder;

      return a.slotIndex - b.slotIndex;
    });

  const completed = rawBlocks
    .filter((b) => b.completedInRound)
    .sort((a, b) => a.slotIndex - b.slotIndex);

  const orderedBlocks: CycleBlock[] = [...pending, ...completed].map(
    ({ slotIndex: _ignored, ...rest }) => rest
  );

  return {
    roundNumber,
    completedCount: completed.length,
    totalCount: orderedBlocks.length,
    blocks: orderedBlocks,
    activeBlock: pending[0]
      ? (({ slotIndex: _ignored, ...rest }) => rest)(pending[0])
      : orderedBlocks[0] ?? null,
  };
}

/**
 * Returns the ordered active topics of the current discipline cycle.
 */
export function buildFlexibleCycle(
  topics: Topic[],
  settings: StudySettings,
  sessions: StudySession[] = []
): Topic[] {
  const state = buildDisciplineCycle(topics, sessions, settings);
  return state.blocks.map((b) => b.topic);
}

export interface ReviewGroups {
  overdue: Topic[];
  today: Topic[];
  next7Days: Topic[];
  upcoming: Topic[];
  mastered: Topic[];
}

export function groupReviews(topics: Topic[], todayKey: string = toDateKey()): ReviewGroups {
  const overdue: Topic[] = [];
  const today: Topic[] = [];
  const next7Days: Topic[] = [];
  const upcoming: Topic[] = [];
  const mastered: Topic[] = [];

  for (const t of topics) {
    if (t.status === "Descartada") continue;
    if (t.status === "Dominada" && !t.nextReviewAt) {
      mastered.push(t);
      continue;
    }
    if (!t.nextReviewAt) continue;

    const delta = diffDays(todayKey, t.nextReviewAt);
    if (delta < 0) overdue.push(t);
    else if (delta === 0) today.push(t);
    else if (delta <= 7) next7Days.push(t);
    else upcoming.push(t);
  }

  const byDate = (a: Topic, b: Topic) =>
    (a.nextReviewAt ?? "").localeCompare(b.nextReviewAt ?? "");

  return {
    overdue: overdue.sort(byDate),
    today: today.sort((a, b) => a.priority - b.priority),
    next7Days: next7Days.sort(byDate),
    upcoming: upcoming.sort(byDate),
    mastered: mastered.sort((a, b) => a.code.localeCompare(b.code)),
  };
}

/**
 * Start of week (Monday) for a given dateKey.
 */
export function getWeekStart(dateKey: string): string {
  const d = parseDateKey(dateKey);
  const day = d.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return toDateKey(d);
}

export function getDashboardMetrics(
  topics: Topic[],
  sessions: StudySession[],
  settings: StudySettings,
  todayKey: string = toDateKey()
) {
  const activeTopics = topics.filter((t) => t.status !== "Descartada");
  const weekStart = getWeekStart(todayKey);
  const weekEnd = addDays(weekStart, 6);
  const monthPrefix = todayKey.slice(0, 7);

  const weekSessions = sessions.filter(
    (s) => s.studyDate >= weekStart && s.studyDate <= weekEnd
  );
  const monthSessions = sessions.filter((s) => s.studyDate.startsWith(monthPrefix));

  const weekMinutes = weekSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const monthMinutes = monthSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const totalMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  // Average per studied day in last 30 days
  const thirtyDaysAgo = addDays(todayKey, -29);
  const recentSessions = sessions.filter((s) => s.studyDate >= thirtyDaysAgo);
  const uniqueRecentDays = new Set(recentSessions.map((s) => s.studyDate)).size;
  const recentMinutes = recentSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const avgMinutesPerActiveDay =
    uniqueRecentDays > 0 ? Math.round(recentMinutes / uniqueRecentDays) : 0;

  // Consistency streak (consecutive days ending today or yesterday)
  const studiedDays = new Set(sessions.map((s) => s.studyDate));
  let streak = 0;
  let cursor = studiedDays.has(todayKey) ? todayKey : addDays(todayKey, -1);
  while (studiedDays.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  // Questions & accuracy (recent 30 days vs. historical)
  const totalQuestions = activeTopics.reduce((acc, t) => acc + t.questionsDone, 0);
  const totalCorrect = activeTopics.reduce((acc, t) => acc + t.questionsCorrect, 0);
  const overallAccuracy = getAccuracy(totalQuestions, totalCorrect);

  const recentQuestions30d = recentSessions.reduce((acc, s) => acc + s.questionsDone, 0);
  const recentCorrect30d = recentSessions.reduce((acc, s) => acc + s.questionsCorrect, 0);
  const recentAccuracy30d = getAccuracy(recentQuestions30d, recentCorrect30d);

  // Theory vs. practice/review hours breakdown
  const theoryMinutes = sessions
    .filter((s) => s.sessionType === "teoria")
    .reduce((acc, s) => acc + s.durationMinutes, 0);
  const practiceMinutes = Math.max(0, totalMinutes - theoryMinutes);
  const theoryHours = Math.round((theoryMinutes / 60) * 10) / 10;
  const practiceHours = Math.round((practiceMinutes / 60) * 10) / 10;

  // Syllabus progress (measured by theory-completed topics, not uncapped hours)
  const totalEstimatedHours = activeTopics.reduce((acc, t) => acc + t.estimatedHours, 0);
  const totalStudiedHours = activeTopics.reduce((acc, t) => acc + t.studiedHours, 0);
  const completedTopics = activeTopics.filter(
    (t) => t.status === "Em Revisão" || t.status === "Dominada"
  ).length;
  const syllabusCompletionPct =
    activeTopics.length > 0
      ? Math.round((completedTopics / activeTopics.length) * 100)
      : 0;
  const lacunasCount = activeTopics.filter((t) =>
    t.block.toLowerCase().includes("lacuna")
  ).length;

  // Wave breakdown (dynamic from the exam's own topics)
  const { allWaves: wavesOrder } = getExamWaves(activeTopics);
  const waveProgress = wavesOrder.map((wave) => {
    const items = activeTopics.filter((t) => t.wave === wave);
    const est = items.reduce((a, t) => a + t.estimatedHours, 0);
    const finishedCount = items.filter(
      (t) => t.status === "Em Revisão" || t.status === "Dominada"
    ).length;
    const qDone = items.reduce((a, t) => a + t.questionsDone, 0);
    const qCorrect = items.reduce((a, t) => a + t.questionsCorrect, 0);
    return {
      wave,
      shortName: shortenWave(wave),
      totalCount: items.length,
      finishedCount,
      estimatedHours: Math.round(est * 10) / 10,
      studiedHours: Math.round(items.reduce((a, t) => a + t.studiedHours, 0) * 10) / 10,
      progressPct:
        items.length > 0 ? Math.min(100, Math.round((finishedCount / items.length) * 100)) : 0,
      questionsDone: qDone,
      accuracy: getAccuracy(qDone, qCorrect),
    };
  });

  // Discipline performance (historical + recent 30d)
  const topicDiscMap = new Map(activeTopics.map((t) => [t.id, t.discipline]));
  const recentByDiscipline = new Map<string, { done: number; correct: number }>();
  for (const s of recentSessions) {
    if (s.questionsDone <= 0) continue;
    const disc = topicDiscMap.get(s.topicId);
    if (!disc) continue;
    const prev = recentByDiscipline.get(disc) ?? { done: 0, correct: 0 };
    prev.done += s.questionsDone;
    prev.correct += s.questionsCorrect;
    recentByDiscipline.set(disc, prev);
  }

  const disciplineMap = new Map<
    string,
    {
      discipline: string;
      questionsDone: number;
      questionsCorrect: number;
      studiedHours: number;
      estimatedHours: number;
      topicsCount: number;
    }
  >();

  for (const t of activeTopics) {
    const prev = disciplineMap.get(t.discipline) ?? {
      discipline: t.discipline,
      questionsDone: 0,
      questionsCorrect: 0,
      studiedHours: 0,
      estimatedHours: 0,
      topicsCount: 0,
    };
    prev.questionsDone += t.questionsDone;
    prev.questionsCorrect += t.questionsCorrect;
    prev.studiedHours += t.studiedHours;
    prev.estimatedHours += t.estimatedHours;
    prev.topicsCount += 1;
    disciplineMap.set(t.discipline, prev);
  }

  const disciplineStats = Array.from(disciplineMap.values()).map((d) => {
    const histAccuracy = getAccuracy(d.questionsDone, d.questionsCorrect);
    const recent = recentByDiscipline.get(d.discipline);
    const recentQuestions = recent?.done ?? 0;
    const recentCorrect = recent?.correct ?? 0;
    const recentAcc = getAccuracy(recentQuestions, recentCorrect);
    const effectiveAccuracy = recentAcc ?? histAccuracy;
    return {
      ...d,
      shortLabel: shortenDiscipline(d.discipline),
      accuracy: effectiveAccuracy,
      historicalAccuracy: histAccuracy,
      recentAccuracy30d: recentAcc,
      recentQuestions30d: recentQuestions,
      recentCorrect30d: recentCorrect,
      belowTarget:
        effectiveAccuracy !== null && effectiveAccuracy < settings.accuracyTarget,
    };
  });

  // Last 7 days activity chart
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const dayKey = addDays(todayKey, i - 6);
    const daySessions = sessions.filter((s) => s.studyDate === dayKey);
    const mins = daySessions.reduce((a, s) => a + s.durationMinutes, 0);
    const qDone = daySessions.reduce((a, s) => a + s.questionsDone, 0);
    const qCorrect = daySessions.reduce((a, s) => a + s.questionsCorrect, 0);
    const d = parseDateKey(dayKey);
    const label = d
      .toLocaleDateString("pt-BR", { weekday: "short" })
      .replace(".", "");
    return {
      dateKey: dayKey,
      dayLabel: label.charAt(0).toUpperCase() + label.slice(1),
      shortDate: formatShortDateBR(dayKey),
      hours: Math.round((mins / 60) * 10) / 10,
      questions: qDone,
      accuracy: getAccuracy(qDone, qCorrect),
    };
  });

  return {
    weekHours: Math.round((weekMinutes / 60) * 10) / 10,
    monthHours: Math.round((monthMinutes / 60) * 10) / 10,
    totalHours: Math.round((totalMinutes / 60) * 10) / 10,
    weeklyGoalPct:
      settings.weeklyGoalHours > 0
        ? Math.min(100, Math.round((weekMinutes / 60 / settings.weeklyGoalHours) * 100))
        : 0,
    avgMinutesPerActiveDay,
    streak,
    totalQuestions,
    totalCorrect,
    overallAccuracy,
    recentQuestions30d,
    recentCorrect30d,
    recentAccuracy30d,
    theoryHours,
    practiceHours,
    activeTopicsCount: activeTopics.length,
    completedTopics,
    syllabusCompletionPct,
    totalEstimatedHours: Math.round(totalEstimatedHours * 10) / 10,
    totalStudiedHours: Math.round(totalStudiedHours * 10) / 10,
    lacunasCount,
    waveProgress,
    disciplineStats,
    last7Days,
  };
}
