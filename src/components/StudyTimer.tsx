"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  X,
  Coffee,
  AlertTriangle,
  ArrowRightLeft,
  Pencil,
  Clock,
} from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "./StudyProvider";
import {
  formatClock,
  TIMER_MODE_CONFIG,
  TimerMode,
  useTimer,
} from "./TimerProvider";
import { formatMinutes, formatShortDateBR } from "@/lib/study-engine";
import {
  TactileButton,
  TopicCombobox,
  TRANSITION_FAST,
} from "./ui/MotionPrimitives";

type PendingAction =
  | { type: "reset" }
  | { type: "mode"; nextMode: TimerMode }
  | null;

type TimeEditTab = "duration" | "startedAt";

const IDLE_QUICK_ADDS = [
  { label: "+15m", minutes: 15 },
  { label: "+30m", minutes: 30 },
  { label: "+45m", minutes: 45 },
  { label: "+1h", minutes: 60 },
];

const PAUSED_QUICK_ADJUSTS = [
  { label: "-15m", minutes: -15 },
  { label: "-5m", minutes: -5 },
  { label: "+5m", minutes: 5 },
  { label: "+15m", minutes: 15 },
];

function formatTimeInputValue(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
}

function computeElapsedFromStartTime(
  timeStr: string,
  now: Date = new Date()
): { seconds: number | null; error: string | null } {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) {
    return { seconds: null, error: "Informe um horário válido (HH:MM)." };
  }
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return { seconds: null, error: "Informe um horário válido (HH:MM)." };
  }

  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hh,
    mm,
    0,
    0
  );
  let diffSec = Math.floor((now.getTime() - start.getTime()) / 1000);

  // Handle overnight study right after midnight (e.g., started 23:40, now 00:15)
  if (diffSec < -12 * 3600) {
    diffSec += 24 * 3600;
  }

  if (diffSec < 0) {
    return { seconds: null, error: "Esse horário ainda não passou." };
  }
  if (diffSec > 720 * 60) {
    return {
      seconds: null,
      error: "O intervalo máximo por sessão é de 12h.",
    };
  }
  return { seconds: diffSec, error: null };
}

export function StudyTimer() {
  const { switchExam } = useStudy();
  const {
    popoverOpen: open,
    setPopoverOpen: setOpen,
    mode,
    phase,
    running,
    elapsedSec,
    displaySec,
    elapsedMinutes,
    isActive,
    topicId,
    topicCode,
    examId,
    examName,
    sessionDateKey,
    isDifferentExam,
    isStaleSession,
    startedOnPreviousDay,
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
  } = useTimer();

  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [editingTime, setEditingTime] = useState(false);
  const [editTab, setEditTab] = useState<TimeEditTab>("duration");
  const [editHours, setEditHours] = useState("0");
  const [editMinutes, setEditMinutes] = useState("30");
  const [startedAtTime, setStartedAtTime] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Clear pending confirmation & inline editor whenever popover closes or context changes
  useEffect(() => {
    if (!open || elapsedSec < 60) {
      setPendingAction(null);
    }
    if (!open || isDifferentExam || phase !== "focus") {
      setEditingTime(false);
      setEditError(null);
    }
  }, [open, elapsedSec, isDifferentExam, phase]);

  // Close inline editor first, then popover on outside click or Escape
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
      if (e.key === "Escape") {
        if (editingTime) {
          setEditingTime(false);
          setEditError(null);
        } else {
          setOpen(false);
        }
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, editingTime, setOpen]);

  function openInlineTimeEditor(initialTab: TimeEditTab = "duration") {
    if (phase !== "focus" || isDifferentExam) return;
    if (running) pause();
    const totalMins = Math.floor(elapsedSec / 60);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    setEditHours(String(hrs));
    setEditMinutes(String(mins));
    const refMs =
      elapsedSec > 0 ? Date.now() - elapsedSec * 1000 : Date.now() - 30 * 60 * 1000;
    setStartedAtTime(formatTimeInputValue(new Date(refMs)));
    setEditTab(initialTab);
    setEditError(null);
    setEditingTime(true);
  }

  function applyInlineTimeEdit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setEditError(null);

    if (editTab === "startedAt") {
      const { seconds, error } = computeElapsedFromStartTime(startedAtTime);
      if (error || seconds === null) {
        setEditError(error ?? "Horário inválido.");
        return;
      }
      setElapsedSeconds(seconds);
      setEditingTime(false);
      return;
    }

    const hrs = Number.parseInt(editHours || "0", 10);
    const mins = Number.parseInt(editMinutes || "0", 10);
    if (
      !Number.isFinite(hrs) ||
      !Number.isFinite(mins) ||
      hrs < 0 ||
      mins < 0
    ) {
      setEditError("Informe horas e minutos válidos.");
      return;
    }
    const totalMinutes = hrs * 60 + mins;
    if (totalMinutes > 720) {
      setEditError("O tempo máximo por sessão é de 12h (720 min).");
      return;
    }
    setElapsedSeconds(totalMinutes * 60);
    setEditingTime(false);
  }

  const startedAtPreview =
    editingTime && editTab === "startedAt"
      ? computeElapsedFromStartTime(startedAtTime)
      : null;

  const canAdjustTime = phase === "focus" && !isDifferentExam;

  function requestReset() {
    if (phase === "focus" && elapsedSec >= 60) {
      setPendingAction({ type: "reset" });
      return;
    }
    reset();
  }

  function requestModeSwitch(nextMode: TimerMode) {
    if (nextMode === mode) return;
    if (phase === "focus" && elapsedSec >= 60) {
      setPendingAction({ type: "mode", nextMode });
      return;
    }
    switchMode(nextMode);
  }

  function confirmPendingAction() {
    if (!pendingAction) return;
    if (pendingAction.type === "reset") {
      reset();
    } else if (pendingAction.type === "mode") {
      switchMode(pendingAction.nextMode);
    }
    setPendingAction(null);
  }

  async function handleReturnToTimerExam() {
    await switchExam(examId);
  }

  const hasAlert = isActive && (isStaleSession || isDifferentExam);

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
            hasAlert
              ? "bg-[#7A541D] border-[#F1DFC2]/70 text-white"
              : running
              ? "bg-[#0F3D31] border-[#6EE7B7]/60 text-white shadow-[0_0_0_2px_rgba(110,231,183,0.16)]"
              : isActive
              ? "bg-white/15 border-white/30 text-white"
              : "bg-white/10 hover:bg-white/18 border-white/20 text-[#E4F4EE]"
          )}
        >
          {hasAlert ? (
            <AlertTriangle className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
          ) : running ? (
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
          {isActive && topicCode && (
            <span className="hidden xl:inline font-mono text-[11.5px] text-[#C8E4DA]">
              {topicCode}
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
              className="fixed inset-x-3 top-[calc(4rem+env(safe-area-inset-top))] max-h-[calc(100dvh-5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-y-auto sm:overflow-visible sm:max-h-none sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 z-50 sm:w-[356px] bg-white rounded-2xl border-2 border-[#164E3F]/50 shadow-[0_24px_60px_rgba(15,20,25,0.22)] text-[#0F1419]"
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
                  title="Fechar cronômetro"
                  className="p-1.5 rounded-lg text-[#C8E4DA] hover:text-white hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-4">
                {/* Cross-Exam Guard Alert (Rule 5) */}
                {isDifferentExam && (
                  <div
                    role="status"
                    className="p-3 rounded-xl bg-[#FDF8EE] border border-[#F1DFC2] text-[#7A541D] space-y-2"
                  >
                    <div className="flex items-start gap-2 text-xs leading-snug">
                      <ArrowRightLeft className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        Sessão ativa em outro concurso:{" "}
                        <strong>{examName}</strong>
                        {topicCode && (
                          <span className="font-mono ml-1">({topicCode})</span>
                        )}
                        .
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <TactileButton
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={handleReturnToTimerExam}
                        className="flex-1"
                      >
                        Voltar para {examName}
                      </TactileButton>
                      <TactileButton
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={requestReset}
                      >
                        Descartar
                      </TactileButton>
                    </div>
                  </div>
                )}

                {/* Forgotten / Stale Session Alert (Rule 4) */}
                {isStaleSession && !isDifferentExam && (
                  <div
                    role="status"
                    className="p-3 rounded-xl bg-[#FDF8EE] border border-[#F1DFC2] text-[#7A541D] space-y-2"
                  >
                    <div className="flex items-start gap-2 text-xs leading-snug">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        {startedOnPreviousDay && sessionDateKey ? (
                          <>
                            Cronômetro aberto desde{" "}
                            <strong className="font-mono">
                              {formatShortDateBR(sessionDateKey)}
                            </strong>{" "}
                            (<span className="font-mono">{formatClock(elapsedSec)}</span>).
                            Esqueceu de pausar?
                          </>
                        ) : (
                          <>
                            Sessão longa acumulada (
                            <strong className="font-mono">
                              {formatClock(elapsedSec)}
                            </strong>
                            ). Esqueceu de pausar?
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <TactileButton
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={finishAndLog}
                        className="flex-1"
                      >
                        Ajustar e salvar
                      </TactileButton>
                      <TactileButton
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={requestReset}
                      >
                        Descartar
                      </TactileButton>
                    </div>
                  </div>
                )}

                {/* Mode selector */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F3F5F7]">
                  {(["free", "pomo50", "pomo25"] as TimerMode[]).map((m) => {
                    const active = mode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => requestModeSwitch(m)}
                        className={clsx(
                          "py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                          active
                            ? "bg-white text-[#144A3C] shadow-[0_1px_3px_rgba(15,20,25,0.08)]"
                            : "text-[#556070] hover:text-[#0F1419]"
                        )}
                      >
                        {TIMER_MODE_CONFIG[m].label}
                      </button>
                    );
                  })}
                </div>

                {/* Inline confirmation for reset / mode switch (Rule 3) */}
                {pendingAction && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-[#FDF2F4] border border-[#F3CDD4] text-[#9F3D52] space-y-2"
                  >
                    <div className="text-xs font-medium leading-snug">
                      {pendingAction.type === "reset"
                        ? `Descartar ${elapsedMinutes} min acumulados neste cronômetro?`
                        : `Trocar para ${TIMER_MODE_CONFIG[pendingAction.nextMode].label} e descartar ${elapsedMinutes} min acumulados?`}
                    </div>
                    <div className="flex items-center justify-end gap-1.5">
                      <TactileButton
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setPendingAction(null)}
                      >
                        Manter
                      </TactileButton>
                      <TactileButton
                        type="button"
                        variant="danger"
                        size="xs"
                        onClick={confirmPendingAction}
                      >
                        Descartar
                      </TactileButton>
                    </div>
                  </div>
                )}

                {/* Clock Display */}
                <div className="relative py-4 px-3 rounded-2xl bg-[#F6F7F9] border border-[#E6E9F0] text-center space-y-1">
                  {canAdjustTime && !editingTime && (
                    <button
                      type="button"
                      onClick={() => openInlineTimeEditor("duration")}
                      aria-label="Editar tempo do cronômetro"
                      title="Ajustar tempo decorrido ou informar horário de início"
                      className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg flex items-center justify-center text-[#6E7789] hover:text-[#164E3F] hover:bg-[#EDF7F3] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <div className="text-[11.5px] font-semibold uppercase tracking-wide text-[#556070]">
                    {phase === "break"
                      ? "Pausa curta"
                      : editingTime
                      ? "Ajustar tempo decorrido"
                      : running
                      ? "Estudando agora"
                      : elapsedSec > 0
                      ? "Pausado"
                      : mode === "free"
                      ? "Cronômetro livre"
                      : `Bloco Pomodoro (${TIMER_MODE_CONFIG[mode].label})`}
                  </div>

                  {!editingTime ? (
                    <>
                      {canAdjustTime && !running ? (
                        <button
                          type="button"
                          onClick={() => openInlineTimeEditor("duration")}
                          title="Clique para editar o tempo"
                          className="font-mono text-[38px] font-extrabold tracking-[-0.03em] text-[#0F1419] hover:text-[#164E3F] tabular-nums leading-none px-2 py-0.5 rounded-xl transition-colors cursor-pointer"
                        >
                          {formatClock(displaySec)}
                        </button>
                      ) : (
                        <div className="font-mono text-[38px] font-extrabold tracking-[-0.03em] text-[#0F1419] tabular-nums leading-none">
                          {formatClock(displaySec)}
                        </div>
                      )}

                      {mode !== "free" && phase === "focus" && elapsedSec > 0 && (
                        <div className="font-mono text-[11.5px] text-[#556070] tabular-nums">
                          Tempo líquido: {formatClock(elapsedSec)}
                        </div>
                      )}

                      {/* Quick adjustment pills when idle or paused (keeps focus state clean while running) */}
                      {canAdjustTime && !running && (
                        <div className="pt-2.5 flex items-center justify-center gap-1.5 flex-wrap">
                          {(elapsedSec === 0
                            ? IDLE_QUICK_ADDS
                            : PAUSED_QUICK_ADJUSTS
                          ).map((item) => {
                            const isPositive = item.minutes > 0;
                            return (
                              <button
                                key={item.label}
                                type="button"
                                onClick={() => adjustElapsedMinutes(item.minutes)}
                                className={clsx(
                                  "px-2.5 py-1 rounded-lg font-mono text-xs font-semibold tabular-nums border transition-colors cursor-pointer",
                                  isPositive
                                    ? "bg-[#EDF7F3] border-[#C5E2D7] text-[#144A3C] hover:bg-[#DEF0E9]"
                                    : "bg-white border-[#DCE2EA] text-[#4B5563] hover:bg-[#EFF2F5]"
                                )}
                              >
                                {item.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </>
                  ) : (
                    <form
                      onSubmit={applyInlineTimeEdit}
                      className="pt-2 space-y-3 text-left"
                    >
                      <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-white border border-[#E5E8EE]">
                        <button
                          type="button"
                          onClick={() => {
                            setEditTab("duration");
                            setEditError(null);
                          }}
                          className={clsx(
                            "py-1 rounded-md text-[11.5px] font-semibold transition-colors cursor-pointer",
                            editTab === "duration"
                              ? "bg-[#EDF7F3] text-[#144A3C]"
                              : "text-[#556070] hover:text-[#0F1419]"
                          )}
                        >
                          Tempo já estudado
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditTab("startedAt");
                            setEditError(null);
                          }}
                          className={clsx(
                            "py-1 rounded-md text-[11.5px] font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1",
                            editTab === "startedAt"
                              ? "bg-[#EDF7F3] text-[#144A3C]"
                              : "text-[#556070] hover:text-[#0F1419]"
                          )}
                        >
                          <Clock className="w-3 h-3" />
                          Comecei às
                        </button>
                      </div>

                      {editTab === "duration" ? (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label
                              htmlFor="timer-edit-hours"
                              className="text-[11px] font-semibold text-[#556070]"
                            >
                              Horas
                            </label>
                            <input
                              id="timer-edit-hours"
                              type="number"
                              min={0}
                              max={12}
                              value={editHours}
                              onChange={(e) => {
                                setEditHours(e.target.value);
                                setEditError(null);
                              }}
                              className="mt-1 w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-[#DCE1EA] rounded-lg focus:outline-none focus:border-[#164E3F]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="timer-edit-minutes"
                              className="text-[11px] font-semibold text-[#556070]"
                            >
                              Minutos
                            </label>
                            <input
                              id="timer-edit-minutes"
                              type="number"
                              min={0}
                              max={720}
                              value={editMinutes}
                              onChange={(e) => {
                                setEditMinutes(e.target.value);
                                setEditError(null);
                              }}
                              autoFocus
                              className="mt-1 w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-[#DCE1EA] rounded-lg focus:outline-none focus:border-[#164E3F]"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <label
                            htmlFor="timer-started-at"
                            className="text-[11px] font-semibold text-[#556070]"
                          >
                            Horário em que comecei a estudar
                          </label>
                          <input
                            id="timer-started-at"
                            type="time"
                            value={startedAtTime}
                            onChange={(e) => {
                              setStartedAtTime(e.target.value);
                              setEditError(null);
                            }}
                            autoFocus
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-[#DCE1EA] rounded-lg focus:outline-none focus:border-[#164E3F]"
                          />
                          {startedAtPreview && !startedAtPreview.error && startedAtPreview.seconds !== null && (
                            <div className="text-[11.5px] font-mono tabular-nums text-[#144A3C] font-medium">
                              = {formatMinutes(Math.round(startedAtPreview.seconds / 60))}{" "}
                              decorridos até agora
                            </div>
                          )}
                        </div>
                      )}

                      {mode !== "free" && (
                        <p className="text-[11px] text-[#6E7789] leading-snug">
                          Se passar de{" "}
                          {Math.round((TIMER_MODE_CONFIG[mode].focusSec ?? 0) / 60)}{" "}
                          min, o cronômetro muda para Livre sem perder o tempo.
                        </p>
                      )}

                      {(editError || (editTab === "startedAt" && startedAtPreview?.error)) && (
                        <p
                          role="alert"
                          className="text-[11.5px] font-medium text-[#9F3D52]"
                        >
                          {editError ?? startedAtPreview?.error}
                        </p>
                      )}

                      <div className="flex items-center justify-end gap-1.5 pt-0.5">
                        <TactileButton
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            setEditingTime(false);
                            setEditError(null);
                          }}
                        >
                          Cancelar
                        </TactileButton>
                        <TactileButton
                          type="submit"
                          variant="primary"
                          size="xs"
                        >
                          Aplicar
                        </TactileButton>
                      </div>
                    </form>
                  )}
                </div>

                {/* Topic Selector (locked to original exam when browsing another exam) */}
                {!isDifferentExam && (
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
                )}

                {/* Primary Controls */}
                <div className="flex items-center gap-2">
                  <TactileButton
                    type="button"
                    variant={running ? "soft" : "primary"}
                    size="md"
                    onClick={togglePlay}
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
                      onClick={requestReset}
                      title="Zerar cronômetro"
                      aria-label="Zerar cronômetro"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </TactileButton>
                  )}
                </div>

                {/* Secondary Actions: Finish & Save (pauses, only resets after modal saves) / Short Break */}
                {elapsedSec > 0 && phase === "focus" && !isDifferentExam && (
                  <div className="pt-2 border-t border-[#ECEEF2] flex items-center gap-2">
                    <TactileButton
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={finishAndLog}
                      className="flex-1"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Finalizar e salvar ({elapsedMinutes} min)
                    </TactileButton>
                    {mode !== "free" && (
                      <TactileButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={startBreak}
                        title="Iniciar pausa curta"
                        aria-label="Iniciar pausa curta"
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
