"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useStudy } from "./StudyProvider";
import { buildDisciplineCycle, toDateKey } from "@/lib/study-engine";
import { Topic } from "@/lib/types";

export type TimerMode = "free" | "pomo50" | "pomo25";
export type TimerPhase = "focus" | "break";

interface PersistedTimer {
  mode: TimerMode;
  phase: TimerPhase;
  running: boolean;
  startedAtMs: number | null;
  accumulatedSec: number;
  topicId: string;
  examId: string;
  sessionDateKey?: string | null;
  topicCode?: string;
  topicTitle?: string;
  examName?: string;
}

export const TIMER_STORAGE_KEY = "cadencia:study-timer-v1";
const DEFAULT_TITLE = "Help Concursos — Ciclo de Estudos";
const STALE_THRESHOLD_SEC = 4 * 60 * 60; // 4h continuous

export const TIMER_MODE_CONFIG: Record<
  TimerMode,
  { label: string; focusSec: number | null; breakSec: number }
> = {
  free: { label: "Livre", focusSec: null, breakSec: 0 },
  pomo50: { label: "50 / 10", focusSec: 50 * 60, breakSec: 10 * 60 },
  pomo25: { label: "25 / 5", focusSec: 25 * 60, breakSec: 5 * 60 },
};

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${String(h).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
}

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // Audio playback may be blocked by browser policy
  }
}

export interface TimerContextValue {
  popoverOpen: boolean;
  setPopoverOpen: React.Dispatch<React.SetStateAction<boolean>>;
  mode: TimerMode;
  phase: TimerPhase;
  running: boolean;
  elapsedSec: number;
  displaySec: number;
  elapsedMinutes: number;
  isActive: boolean;
  hasRecordedTime: boolean;
  topicId: string;
  topicCode: string;
  topicTitle: string;
  examId: string;
  examName: string;
  sessionDateKey: string | null;
  isDifferentExam: boolean;
  isStaleSession: boolean;
  startedOnPreviousDay: boolean;
  selectedTopic: Topic | null;
  activeTopics: Topic[];
  setTopicId: (nextId: string) => void;
  togglePlay: () => void;
  pause: () => void;
  reset: () => void;
  switchMode: (nextMode: TimerMode) => void;
  setElapsedSeconds: (seconds: number) => void;
  adjustElapsedMinutes: (deltaMinutes: number) => void;
  startBreak: () => void;
  finishAndLog: () => void;
  startForTopic: (topic: Topic) => void;
}

const TimerContext = createContext<TimerContextValue | null>(null);

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const { exams, activeExam, topics, sessions, settings, openLogModal, notify } =
    useStudy();

  const activeTopics = useMemo(
    () => topics.filter((t) => t.status !== "Descartada"),
    [topics]
  );

  const defaultTopicId = useMemo(() => {
    const state = buildDisciplineCycle(topics, sessions, settings);
    return state.activeBlock?.topic.id ?? activeTopics[0]?.id ?? "";
  }, [topics, sessions, settings, activeTopics]);

  const [popoverOpen, setPopoverOpen] = useState(false);
  const [mode, setMode] = useState<TimerMode>("free");
  const [phase, setPhase] = useState<TimerPhase>("focus");
  const [running, setRunning] = useState(false);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [accumulatedSec, setAccumulatedSec] = useState(0);
  const [topicId, setTopicIdState] = useState("");
  const [topicCodeSnapshot, setTopicCodeSnapshot] = useState("");
  const [topicTitleSnapshot, setTopicTitleSnapshot] = useState("");
  const [examId, setExamId] = useState("");
  const [examNameSnapshot, setExamNameSnapshot] = useState("");
  const [sessionDateKey, setSessionDateKey] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [hydrated, setHydrated] = useState(false);

  const notifiedFinishRef = useRef(false);
  const lastSerializedRef = useRef<string | null>(null);

  const applyPersistedState = useCallback((raw: string | null) => {
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as Partial<PersistedTimer>;
      const nextMode: TimerMode =
        parsed.mode && parsed.mode in TIMER_MODE_CONFIG ? parsed.mode : "free";
      const nextPhase: TimerPhase =
        parsed.phase === "focus" || parsed.phase === "break"
          ? parsed.phase
          : "focus";
      let nextAcc =
        typeof parsed.accumulatedSec === "number"
          ? Math.max(0, parsed.accumulatedSec)
          : 0;
      let nextRunning = Boolean(parsed.running);
      let nextStartedAt =
        typeof parsed.startedAtMs === "number" ? parsed.startedAtMs : null;

      // Infer sessionDateKey for legacy records saved before sessionDateKey existed
      let nextDateKey =
        typeof parsed.sessionDateKey === "string" && parsed.sessionDateKey
          ? parsed.sessionDateKey
          : null;
      if (!nextDateKey && nextStartedAt) {
        nextDateKey = toDateKey(new Date(nextStartedAt));
      }

      // If left running from a previous calendar day, auto-pause so it stops climbing
      const todayKey = toDateKey();
      if (
        nextRunning &&
        nextStartedAt !== null &&
        nextDateKey &&
        nextDateKey !== todayKey
      ) {
        nextAcc += Math.max(0, Math.floor((Date.now() - nextStartedAt) / 1000));
        nextStartedAt = null;
        nextRunning = false;
      }

      setMode(nextMode);
      setPhase(nextPhase);
      setAccumulatedSec(nextAcc);
      setRunning(nextRunning);
      setStartedAtMs(nextStartedAt);
      if (typeof parsed.topicId === "string") setTopicIdState(parsed.topicId);
      if (typeof parsed.examId === "string") setExamId(parsed.examId);
      if (typeof parsed.topicCode === "string")
        setTopicCodeSnapshot(parsed.topicCode);
      if (typeof parsed.topicTitle === "string")
        setTopicTitleSnapshot(parsed.topicTitle);
      if (typeof parsed.examName === "string")
        setExamNameSnapshot(parsed.examName);
      setSessionDateKey(nextDateKey);
    } catch {
      // Ignore invalid localStorage payload
    }
  }, []);

  // Hydrate persisted timer from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(TIMER_STORAGE_KEY);
      lastSerializedRef.current = raw;
      applyPersistedState(raw);
    } catch {
      // Ignore storage access errors
    }
    setHydrated(true);
  }, [applyPersistedState]);

  // Multi-tab sync via window storage event
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== TIMER_STORAGE_KEY) return;
      if (e.newValue === lastSerializedRef.current) return;
      lastSerializedRef.current = e.newValue;
      if (e.newValue === null) {
        setRunning(false);
        setStartedAtMs(null);
        setAccumulatedSec(0);
        setPhase("focus");
        setSessionDateKey(null);
      } else {
        applyPersistedState(e.newValue);
        setNowMs(Date.now());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [applyPersistedState]);

  const elapsedSec = useMemo(() => {
    if (!running || startedAtMs === null) return accumulatedSec;
    return accumulatedSec + Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));
  }, [running, startedAtMs, accumulatedSec, nowMs]);

  const isActive = running || elapsedSec > 0;
  const isDifferentExam =
    isActive && Boolean(examId) && examId !== activeExam.id;

  // Only sync topic/exam to active exam when timer is IDLE (never overwrite an active timer across exams!)
  useEffect(() => {
    if (!hydrated) return;
    if (isActive) {
      // Backfill snapshots if timer belongs to active exam
      if (!examId) {
        setExamId(activeExam.id);
        setExamNameSnapshot(activeExam.name);
      }
      if (!isDifferentExam) {
        const match = activeTopics.find((t) => t.id === topicId);
        if (match) {
          if (match.code !== topicCodeSnapshot) setTopicCodeSnapshot(match.code);
          if (match.title !== topicTitleSnapshot)
            setTopicTitleSnapshot(match.title);
        }
      }
      return;
    }

    if (examId !== activeExam.id) {
      setExamId(activeExam.id);
      setExamNameSnapshot(activeExam.name);
    }
    if (!topicId || !activeTopics.some((t) => t.id === topicId)) {
      if (defaultTopicId) {
        setTopicIdState(defaultTopicId);
        const def = activeTopics.find((t) => t.id === defaultTopicId);
        if (def) {
          setTopicCodeSnapshot(def.code);
          setTopicTitleSnapshot(def.title);
        }
      }
    } else {
      const match = activeTopics.find((t) => t.id === topicId);
      if (match) {
        if (match.code !== topicCodeSnapshot) setTopicCodeSnapshot(match.code);
        if (match.title !== topicTitleSnapshot)
          setTopicTitleSnapshot(match.title);
      }
    }
  }, [
    hydrated,
    isActive,
    isDifferentExam,
    examId,
    activeExam.id,
    activeExam.name,
    topicId,
    activeTopics,
    defaultTopicId,
    topicCodeSnapshot,
    topicTitleSnapshot,
  ]);

  const resolvedExamName = useMemo(() => {
    if (!examId) return activeExam.name;
    const found = exams.find((e) => e.id === examId);
    return found?.name ?? examNameSnapshot ?? activeExam.name;
  }, [exams, examId, examNameSnapshot, activeExam.name]);

  const selectedTopic = useMemo(() => {
    if (isDifferentExam) return null;
    return activeTopics.find((t) => t.id === topicId) ?? null;
  }, [isDifferentExam, activeTopics, topicId]);

  const resolvedTopicCode = selectedTopic?.code ?? topicCodeSnapshot;
  const resolvedTopicTitle = selectedTopic?.title ?? topicTitleSnapshot;

  // Persist timer state
  useEffect(() => {
    if (!hydrated) return;
    const payload: PersistedTimer = {
      mode,
      phase,
      running,
      startedAtMs,
      accumulatedSec,
      topicId,
      examId: examId || activeExam.id,
      sessionDateKey,
      topicCode: resolvedTopicCode,
      topicTitle: resolvedTopicTitle,
      examName: resolvedExamName,
    };
    const serialized = JSON.stringify(payload);
    if (serialized === lastSerializedRef.current) return;
    lastSerializedRef.current = serialized;
    try {
      window.localStorage.setItem(TIMER_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors
    }
  }, [
    hydrated,
    mode,
    phase,
    running,
    startedAtMs,
    accumulatedSec,
    topicId,
    examId,
    activeExam.id,
    sessionDateKey,
    resolvedTopicCode,
    resolvedTopicTitle,
    resolvedExamName,
  ]);

  // Tick every 500ms while running (drift-free via Date.now())
  useEffect(() => {
    if (!running) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [running]);

  const modeMeta = TIMER_MODE_CONFIG[mode];
  const targetSec =
    phase === "focus" ? modeMeta.focusSec : modeMeta.breakSec || null;
  const displaySec =
    targetSec !== null ? Math.max(0, targetSec - elapsedSec) : elapsedSec;

  const todayKey = toDateKey();
  const startedOnPreviousDay =
    phase === "focus" &&
    elapsedSec >= 60 &&
    Boolean(sessionDateKey) &&
    sessionDateKey !== todayKey;
  const isStaleSession =
    phase === "focus" &&
    (elapsedSec >= STALE_THRESHOLD_SEC || startedOnPreviousDay);
  const hasRecordedTime = phase === "focus" && (running || elapsedSec >= 60);
  const elapsedMinutes = Math.max(1, Math.min(720, Math.round(elapsedSec / 60)));

  // Update browser tab title while running
  useEffect(() => {
    if (running) {
      const code = resolvedTopicCode ? ` ${resolvedTopicCode}` : "";
      document.title = `⏱ ${formatClock(displaySec)}${code} — HC`;
    } else {
      document.title = DEFAULT_TITLE;
    }
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [running, displaySec, resolvedTopicCode]);

  const setTopicId = useCallback(
    (nextId: string) => {
      setTopicIdState(nextId);
      setExamId(activeExam.id);
      setExamNameSnapshot(activeExam.name);
      const match = activeTopics.find((t) => t.id === nextId);
      if (match) {
        setTopicCodeSnapshot(match.code);
        setTopicTitleSnapshot(match.title);
      }
    },
    [activeExam.id, activeExam.name, activeTopics]
  );

  const pause = useCallback(() => {
    if (!running) return;
    const now = Date.now();
    const total =
      startedAtMs !== null
        ? accumulatedSec + Math.max(0, Math.floor((now - startedAtMs) / 1000))
        : accumulatedSec;
    setAccumulatedSec(total);
    setStartedAtMs(null);
    setRunning(false);
    setNowMs(now);
  }, [running, startedAtMs, accumulatedSec]);

  const reset = useCallback(() => {
    setRunning(false);
    setStartedAtMs(null);
    setAccumulatedSec(0);
    setPhase("focus");
    setSessionDateKey(null);
    setExamId(activeExam.id);
    setExamNameSnapshot(activeExam.name);
    notifiedFinishRef.current = false;
  }, [activeExam.id, activeExam.name]);

  const togglePlay = useCallback(() => {
    if (running) {
      pause();
    } else {
      const now = Date.now();
      notifiedFinishRef.current = false;
      if (!sessionDateKey) {
        setSessionDateKey(toDateKey(new Date(now)));
      }
      if (!examId) {
        setExamId(activeExam.id);
        setExamNameSnapshot(activeExam.name);
      }
      setStartedAtMs(now);
      setNowMs(now);
      setRunning(true);
    }
  }, [running, pause, sessionDateKey, examId, activeExam.id, activeExam.name]);

  const switchMode = useCallback(
    (nextMode: TimerMode) => {
      setMode(nextMode);
      setPhase("focus");
      setRunning(false);
      setStartedAtMs(null);
      setAccumulatedSec(0);
      setSessionDateKey(null);
      setExamId(activeExam.id);
      setExamNameSnapshot(activeExam.name);
      notifiedFinishRef.current = false;
    },
    [activeExam.id, activeExam.name]
  );

  const setElapsedSeconds = useCallback(
    (rawSeconds: number) => {
      if (phase !== "focus" || isDifferentExam) return;
      const clamped = Math.max(0, Math.min(720 * 60, Math.round(rawSeconds)));
      const now = Date.now();
      notifiedFinishRef.current = false;

      if (clamped === 0) {
        setRunning(false);
        setStartedAtMs(null);
        setAccumulatedSec(0);
        setSessionDateKey(null);
        setNowMs(now);
        return;
      }

      const focusTarget = TIMER_MODE_CONFIG[mode].focusSec;
      if (focusTarget !== null && clamped >= focusTarget) {
        setMode("free");
        notify(
          "Cronômetro alterado para Livre",
          "info",
          "O tempo ajustado ultrapassa a duração do bloco Pomodoro."
        );
      }

      setAccumulatedSec(clamped);
      if (running) {
        setStartedAtMs(now);
      }
      setNowMs(now);
      if (!sessionDateKey) {
        setSessionDateKey(toDateKey(new Date(now)));
      }
      if (!examId) {
        setExamId(activeExam.id);
        setExamNameSnapshot(activeExam.name);
      }
    },
    [
      phase,
      isDifferentExam,
      mode,
      running,
      sessionDateKey,
      examId,
      activeExam.id,
      activeExam.name,
      notify,
    ]
  );

  const adjustElapsedMinutes = useCallback(
    (deltaMinutes: number) => {
      const now = Date.now();
      const currentElapsed =
        running && startedAtMs !== null
          ? accumulatedSec + Math.max(0, Math.floor((now - startedAtMs) / 1000))
          : accumulatedSec;
      setElapsedSeconds(currentElapsed + deltaMinutes * 60);
    },
    [running, startedAtMs, accumulatedSec, setElapsedSeconds]
  );

  const startBreak = useCallback(() => {
    const now = Date.now();
    setPhase("break");
    setAccumulatedSec(0);
    setStartedAtMs(now);
    setNowMs(now);
    setRunning(true);
    notifiedFinishRef.current = false;
  }, []);

  // Rule 1: Pause (do NOT reset) when opening LogStudyModal; reset only after successful save
  const finishAndLog = useCallback(() => {
    const now = Date.now();
    const currentElapsed =
      running && startedAtMs !== null
        ? accumulatedSec + Math.max(0, Math.floor((now - startedAtMs) / 1000))
        : accumulatedSec;
    const mins = Math.max(1, Math.min(720, Math.round(currentElapsed / 60)));
    const chosenTopic = topicId || defaultTopicId;
    if (running) {
      setAccumulatedSec(currentElapsed);
      setStartedAtMs(null);
      setRunning(false);
      setNowMs(now);
    }
    setPopoverOpen(false);
    openLogModal({
      topicId: chosenTopic,
      durationMinutes: mins,
      fromTimer: true,
    });
  }, [
    running,
    startedAtMs,
    accumulatedSec,
    topicId,
    defaultTopicId,
    openLogModal,
  ]);

  // Rule 6: Quick-start timer from Home card without losing an active session on another topic
  const startForTopic = useCallback(
    (topic: Topic) => {
      const sameTarget =
        (!examId || examId === activeExam.id) && topicId === topic.id;

      if (isActive && !sameTarget) {
        setPopoverOpen(true);
        notify(
          "Você já tem um cronômetro em andamento",
          "warning",
          `Finalize ou zere ${resolvedTopicCode || "a sessão atual"} antes de iniciar ${topic.code}.`
        );
        return;
      }

      if (running && sameTarget) {
        pause();
        notify(`Cronômetro pausado em ${topic.code}`, "info");
        return;
      }

      const now = Date.now();
      notifiedFinishRef.current = false;
      setPhase("focus");
      setTopicIdState(topic.id);
      setTopicCodeSnapshot(topic.code);
      setTopicTitleSnapshot(topic.title);
      setExamId(activeExam.id);
      setExamNameSnapshot(activeExam.name);
      if (!sessionDateKey) setSessionDateKey(toDateKey(new Date(now)));
      setStartedAtMs(now);
      setNowMs(now);
      setRunning(true);
      notify(`Cronômetro iniciado em ${topic.code}`, "success", topic.title);
    },
    [
      examId,
      activeExam.id,
      activeExam.name,
      topicId,
      isActive,
      running,
      pause,
      resolvedTopicCode,
      sessionDateKey,
      notify,
    ]
  );

  // Handle Pomodoro completion cleanly (pause without wiping until user saves!)
  useEffect(() => {
    if (!running || targetSec === null) {
      notifiedFinishRef.current = false;
      return;
    }
    if (elapsedSec >= targetSec && !notifiedFinishRef.current) {
      notifiedFinishRef.current = true;
      setRunning(false);
      setStartedAtMs(null);
      setAccumulatedSec(targetSec);
      playGentleChime();
      if (phase === "focus") {
        const mins = Math.round(targetSec / 60);
        notify(
          `Bloco Pomodoro (${mins} min) concluído!`,
          "success",
          "Registre a sessão agora ou faça sua pausa curta.",
          {
            label: "Registrar sessão",
            onClick: () => {
              const chosenTopic = topicId || defaultTopicId;
              setPopoverOpen(false);
              openLogModal({
                topicId: chosenTopic,
                durationMinutes: mins,
                fromTimer: true,
              });
            },
          }
        );
      } else {
        setPhase("focus");
        setAccumulatedSec(0);
        setSessionDateKey(null);
        notify("Pausa concluída!", "info", "Pronto para iniciar o próximo bloco.");
      }
    }
  }, [
    running,
    targetSec,
    elapsedSec,
    phase,
    topicId,
    defaultTopicId,
    openLogModal,
    notify,
  ]);

  const value = useMemo<TimerContextValue>(
    () => ({
      popoverOpen,
      setPopoverOpen,
      mode,
      phase,
      running,
      elapsedSec,
      displaySec,
      elapsedMinutes,
      isActive,
      hasRecordedTime,
      topicId,
      topicCode: resolvedTopicCode,
      topicTitle: resolvedTopicTitle,
      examId: examId || activeExam.id,
      examName: resolvedExamName,
      sessionDateKey,
      isDifferentExam,
      isStaleSession,
      startedOnPreviousDay,
      selectedTopic,
      activeTopics,
      setTopicId,
      togglePlay,
      pause,
      reset,
      switchMode,
      setElapsedSeconds,
      adjustElapsedMinutes,
      startBreak,
      finishAndLog,
      startForTopic,
    }),
    [
      popoverOpen,
      mode,
      phase,
      running,
      elapsedSec,
      displaySec,
      elapsedMinutes,
      isActive,
      hasRecordedTime,
      topicId,
      resolvedTopicCode,
      resolvedTopicTitle,
      examId,
      activeExam.id,
      resolvedExamName,
      sessionDateKey,
      isDifferentExam,
      isStaleSession,
      startedOnPreviousDay,
      selectedTopic,
      activeTopics,
      setTopicId,
      togglePlay,
      pause,
      reset,
      switchMode,
      setElapsedSeconds,
      adjustElapsedMinutes,
      startBreak,
      finishAndLog,
      startForTopic,
    ]
  );

  return (
    <TimerContext.Provider value={value}>{children}</TimerContext.Provider>
  );
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error("useTimer must be used within TimerProvider");
  return ctx;
}
