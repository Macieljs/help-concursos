"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  X,
  Coffee,
} from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "./StudyProvider";
import { buildDisciplineCycle } from "@/lib/study-engine";
import {
  TactileButton,
  TopicCombobox,
  TRANSITION_FAST,
} from "./ui/MotionPrimitives";

type TimerMode = "free" | "pomo50" | "pomo25";
type TimerPhase = "focus" | "break";

interface PersistedTimer {
  mode: TimerMode;
  phase: TimerPhase;
  running: boolean;
  startedAtMs: number | null;
  accumulatedSec: number;
  topicId: string;
  examId: string;
}

const STORAGE_KEY = "cadencia:study-timer-v1";
const DEFAULT_TITLE = "Help Concursos — Ciclo de Estudos";

const MODE_CONFIG: Record<
  TimerMode,
  { label: string; focusSec: number | null; breakSec: number }
> = {
  free: { label: "Livre", focusSec: null, breakSec: 0 },
  pomo50: { label: "50 / 10", focusSec: 50 * 60, breakSec: 10 * 60 },
  pomo25: { label: "25 / 5", focusSec: 25 * 60, breakSec: 5 * 60 },
};

function formatClock(totalSeconds: number): string {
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

export function StudyTimer() {
  const { activeExam, topics, sessions, settings, openLogModal, notify } =
    useStudy();

  const activeTopics = useMemo(
    () => topics.filter((t) => t.status !== "Descartada"),
    [topics]
  );

  const defaultTopicId = useMemo(() => {
    const state = buildDisciplineCycle(topics, sessions, settings);
    return state.activeBlock?.topic.id ?? activeTopics[0]?.id ?? "";
  }, [topics, sessions, settings, activeTopics]);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<TimerMode>("free");
  const [phase, setPhase] = useState<TimerPhase>("focus");
  const [running, setRunning] = useState(false);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [accumulatedSec, setAccumulatedSec] = useState(0);
  const [topicId, setTopicId] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [hydrated, setHydrated] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const notifiedFinishRef = useRef(false);

  // Hydrate persisted timer from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedTimer>;
        if (parsed.mode && parsed.mode in MODE_CONFIG) setMode(parsed.mode);
        if (parsed.phase === "focus" || parsed.phase === "break")
          setPhase(parsed.phase);
        if (typeof parsed.accumulatedSec === "number")
          setAccumulatedSec(Math.max(0, parsed.accumulatedSec));
        if (typeof parsed.running === "boolean") setRunning(parsed.running);
        if (typeof parsed.startedAtMs === "number")
          setStartedAtMs(parsed.startedAtMs);
        if (typeof parsed.topicId === "string" && parsed.topicId)
          setTopicId(parsed.topicId);
      }
    } catch {
      // Ignore invalid localStorage payload
    }
    setHydrated(true);
  }, []);

  // Ensure topicId always points to a valid topic in current exam
  useEffect(() => {
    if (!hydrated) return;
    if (!topicId || !activeTopics.some((t) => t.id === topicId)) {
      if (defaultTopicId) setTopicId(defaultTopicId);
    }
  }, [hydrated, topicId, activeTopics, defaultTopicId]);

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
      examId: activeExam.id,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, mode, phase, running, startedAtMs, accumulatedSec, topicId, activeExam.id]);

  // Tick every 500ms while running (drift-free via Date.now())
  useEffect(() => {
    if (!running) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [running]);

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const elapsedSec = useMemo(() => {
    if (!running || startedAtMs === null) return accumulatedSec;
    return accumulatedSec + Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));
  }, [running, startedAtMs, accumulatedSec, nowMs]);

  const modeMeta = MODE_CONFIG[mode];
  const targetSec =
    phase === "focus" ? modeMeta.focusSec : modeMeta.breakSec || null;
  const displaySec =
    targetSec !== null ? Math.max(0, targetSec - elapsedSec) : elapsedSec;

  const selectedTopic = useMemo(
    () => activeTopics.find((t) => t.id === topicId) ?? null,
    [activeTopics, topicId]
  );

  // Update browser tab title while active
  useEffect(() => {
    if (running) {
      const code = selectedTopic?.code ? ` ${selectedTopic.code}` : "";
      document.title = `⏱ ${formatClock(displaySec)}${code} — HC`;
    } else {
      document.title = DEFAULT_TITLE;
    }
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [running, displaySec, selectedTopic?.code]);

  const handleReset = useCallback(() => {
    setRunning(false);
    setStartedAtMs(null);
    setAccumulatedSec(0);
    setPhase("focus");
    notifiedFinishRef.current = false;
  }, []);

  const handleFinishAndLog = useCallback(() => {
    const mins = Math.max(1, Math.round(elapsedSec / 60));
    const chosenTopic = topicId || defaultTopicId;
    handleReset();
    setOpen(false);
    openLogModal({
      topicId: chosenTopic,
      durationMinutes: Math.min(720, mins),
    });
  }, [elapsedSec, topicId, defaultTopicId, handleReset, openLogModal]);

  // Handle Pomodoro completion cleanly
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
              handleReset();
              setOpen(false);
              openLogModal({ topicId: chosenTopic, durationMinutes: mins });
            },
          }
        );
      } else {
        setPhase("focus");
        setAccumulatedSec(0);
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
    handleReset,
    openLogModal,
    notify,
  ]);

  function handleTogglePlay() {
    if (running) {
      setAccumulatedSec(elapsedSec);
      setStartedAtMs(null);
      setRunning(false);
    } else {
      notifiedFinishRef.current = false;
      setStartedAtMs(Date.now());
      setNowMs(Date.now());
      setRunning(true);
    }
  }

  function handleSwitchMode(nextMode: TimerMode) {
    setMode(nextMode);
    setPhase("focus");
    setRunning(false);
    setStartedAtMs(null);
    setAccumulatedSec(0);
    notifiedFinishRef.current = false;
  }

  function handleStartBreak() {
    setPhase("break");
    setAccumulatedSec(0);
    setStartedAtMs(Date.now());
    setNowMs(Date.now());
    setRunning(true);
    notifiedFinishRef.current = false;
  }

  const isActive = running || elapsedSec > 0;

  return (
    <div ref={containerRef} className="relative">
      {/* Compact Header Trigger */}
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Cronômetro de estudo"
          aria-expanded={open}
          title="Cronômetro / Pomodoro de hora líquida"
          className={clsx(
            "inline-flex items-center justify-center gap-1.5 sm:gap-2 h-9 min-w-[36px] px-2.5 sm:px-3 rounded-xl border text-[12.5px] sm:text-[13px] font-medium transition-colors cursor-pointer",
            running
              ? "bg-[#0F3D31] border-[#6EE7B7]/60 text-white shadow-[0_0_0_2px_rgba(110,231,183,0.16)]"
              : isActive
              ? "bg-white/15 border-white/30 text-white"
              : "bg-white/10 hover:bg-white/18 border-white/20 text-[#E4F4EE]"
          )}
        >
          {running ? (
            <span className="w-2 h-2 rounded-full bg-[#6EE7B7] animate-pulse shrink-0" />
          ) : (
            <Timer className="w-3.5 h-3.5 shrink-0" />
          )}
          {isActive ? (
            <span className="font-mono font-semibold tabular-nums">
              {formatClock(displaySec)}
            </span>
          ) : (
            <span className="hidden lg:inline">Cronômetro</span>
          )}
          {isActive && selectedTopic && (
            <span className="hidden xl:inline font-mono text-[11.5px] text-[#C8E4DA]">
              {selectedTopic.code}
            </span>
          )}
        </button>
      </div>

      {/* Popover Panel (viewport-clamped sheet on mobile, anchored popover on sm+) */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION_FAST}
              onClick={() => setOpen(false)}
              className="sm:hidden fixed inset-0 z-40 bg-[#1B2230]/40 backdrop-blur-[2px]"
            />
            <motion.div
              role="dialog"
              aria-label="Cronômetro de estudo"
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={TRANSITION_FAST}
              className="fixed inset-x-3 top-[calc(4rem+env(safe-area-inset-top))] max-h-[calc(100dvh-5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-y-auto sm:overflow-visible sm:max-h-none sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 z-50 sm:w-[348px] bg-white rounded-2xl border-2 border-[#164E3F]/50 shadow-[0_24px_60px_rgba(15,20,25,0.22)] text-[#0F1419]"
            >
              {/* Header */}
              <div className="px-4 py-3 bg-[#164E3F] text-white rounded-t-[14px] flex items-center justify-between gap-2 sticky top-0 z-10 sm:static">
                <div className="flex items-center gap-2 text-[13.5px] font-bold">
                  <Timer className="w-4 h-4 text-[#6EE7B7]" />
                  <span>Cronômetro de hora líquida</span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar cronômetro"
                  className="p-1.5 rounded-lg text-[#C8E4DA] hover:text-white hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

            <div className="p-4 space-y-4">
              {/* Mode selector */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F3F5F7]">
                {(["free", "pomo50", "pomo25"] as TimerMode[]).map((m) => {
                  const active = mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleSwitchMode(m)}
                      className={clsx(
                        "py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                        active
                          ? "bg-white text-[#144A3C] shadow-[0_1px_3px_rgba(15,20,25,0.08)]"
                          : "text-[#556070] hover:text-[#0F1419]"
                      )}
                    >
                      {MODE_CONFIG[m].label}
                    </button>
                  );
                })}
              </div>

              {/* Clock Display */}
              <div className="py-4 px-3 rounded-2xl bg-[#F6F7F9] border border-[#E6E9F0] text-center space-y-1">
                <div className="text-[11.5px] font-semibold uppercase tracking-wide text-[#556070]">
                  {phase === "break"
                    ? "Pausa curta"
                    : running
                    ? "Estudando agora"
                    : elapsedSec > 0
                    ? "Pausado"
                    : mode === "free"
                    ? "Cronômetro livre"
                    : `Bloco Pomodoro (${MODE_CONFIG[mode].label})`}
                </div>
                <div className="font-mono text-[38px] font-extrabold tracking-[-0.03em] text-[#0F1419] tabular-nums leading-none">
                  {formatClock(displaySec)}
                </div>
                {mode !== "free" && phase === "focus" && elapsedSec > 0 && (
                  <div className="font-mono text-[11.5px] text-[#556070]">
                    Tempo líquido: {formatClock(elapsedSec)}
                  </div>
                )}
              </div>

              {/* Topic Selector */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#4B5563]">
                  Assunto em foco
                </label>
                <TopicCombobox
                  topics={activeTopics}
                  value={topicId}
                  onChange={setTopicId}
                />
              </div>

              {/* Primary Controls */}
              <div className="flex items-center gap-2">
                <TactileButton
                  type="button"
                  variant={running ? "soft" : "primary"}
                  size="md"
                  onClick={handleTogglePlay}
                  className="flex-1"
                >
                  {running ? (
                    <>
                      <Pause className="w-4 h-4" />
                      Pausar
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      {elapsedSec > 0 ? "Retomar" : "Iniciar"}
                    </>
                  )}
                </TactileButton>

                {elapsedSec > 0 && (
                  <TactileButton
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={handleReset}
                    title="Zerar cronômetro"
                    aria-label="Zerar cronômetro"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </TactileButton>
                )}
              </div>

              {/* Secondary Actions: Finish & Save / Short Break */}
              {elapsedSec > 0 && phase === "focus" && (
                <div className="pt-2 border-t border-[#ECEEF2] flex items-center gap-2">
                  <TactileButton
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleFinishAndLog}
                    className="flex-1"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Finalizar e salvar ({Math.max(1, Math.round(elapsedSec / 60))} min)
                  </TactileButton>
                  {mode !== "free" && (
                    <TactileButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleStartBreak}
                      title="Iniciar pausa curta"
                    >
                      <Coffee className="w-4 h-4" />
                    </TactileButton>
                  )}
                </div>
              )}
            </div>
          </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
