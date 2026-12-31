"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, AlertTriangle, Pause, Pencil, Plus, Timer } from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "./StudyProvider";
import { formatClock, useTimer } from "./TimerProvider";
import { SessionType } from "@/lib/types";
import {
  buildDisciplineCycle,
  formatMinutes,
  formatShortDateBR,
  toDateKey,
} from "@/lib/study-engine";
import {
  ModalShell,
  TactileButton,
  TactileSwitch,
  TopicCombobox,
} from "./ui/MotionPrimitives";

const QUICK_DURATIONS = [
  { label: "30m", minutes: 30 },
  { label: "1h", minutes: 60 },
  { label: "1h30", minutes: 90 },
  { label: "2h", minutes: 120 },
];

const QUICK_INCREMENTS = [
  { label: "+15m", minutes: 15 },
  { label: "+30m", minutes: 30 },
  { label: "+45m", minutes: 45 },
  { label: "+1h", minutes: 60 },
];

const SESSION_TYPES: { value: SessionType; label: string }[] = [
  { value: "teoria", label: "Teoria" },
  { value: "questoes", label: "Questões" },
  { value: "revisao", label: "Revisão" },
  { value: "simulado", label: "Simulado" },
];

export function LogStudyModal() {
  const {
    activeExam,
    topics,
    sessions,
    settings,
    logModalOpen,
    logPreset,
    editingSession,
    openEditSessionModal,
    closeLogModal,
    logSession,
    updateSession,
  } = useStudy();
  const isEditing = Boolean(editingSession);
  const timer = useTimer();
  const timerRef = useRef(timer);
  timerRef.current = timer;

  const activeTopics = useMemo(
    () => topics.filter((t) => t.status !== "Descartada"),
    [topics]
  );

  const comboboxTopics = useMemo(() => {
    if (!editingSession) return activeTopics;
    if (activeTopics.some((t) => t.id === editingSession.topicId)) {
      return activeTopics;
    }
    const current = topics.find((t) => t.id === editingSession.topicId);
    return current ? [current, ...activeTopics] : activeTopics;
  }, [activeTopics, editingSession, topics]);

  const nextInCycle = useMemo(() => {
    const state = buildDisciplineCycle(topics, sessions, settings);
    return state.activeBlock?.topic ?? activeTopics[0];
  }, [topics, sessions, settings, activeTopics]);

  const [topicId, setTopicId] = useState("");
  const [studyDate, setStudyDate] = useState(toDateKey());
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [sessionType, setSessionType] = useState<SessionType>("teoria");
  const [questionsDone, setQuestionsDone] = useState("");
  const [questionsCorrect, setQuestionsCorrect] = useState("");
  const [pagesRead, setPagesRead] = useState("");
  const [progressBookmark, setProgressBookmark] = useState("");
  const [notes, setNotes] = useState("");
  const [markTheoryCompleted, setMarkTheoryCompleted] = useState(false);
  const [rotateInCycle, setRotateInCycle] = useState(false);
  const [resetTimerOnSave, setResetTimerOnSave] = useState(false);
  const [timerAddedToEdit, setTimerAddedToEdit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!logModalOpen) return;
    const today = toDateKey();
    const t = timerRef.current;
    const hasTimerSession =
      t.phase === "focus" &&
      (Boolean(logPreset.fromTimer && t.elapsedSec > 0) ||
        t.running ||
        t.elapsedSec >= 60);

    if (editingSession) {
      const initialTopic = topics.find((tp) => tp.id === editingSession.topicId);
      const addedMins = logPreset.addMinutes || 0;
      setTopicId(editingSession.topicId);
      setStudyDate(editingSession.studyDate);
      setDurationMinutes(Math.min(720, editingSession.durationMinutes + addedMins));
      setSessionType(editingSession.sessionType);
      setQuestionsDone(
        editingSession.questionsDone > 0
          ? String(editingSession.questionsDone)
          : ""
      );
      setQuestionsCorrect(
        editingSession.questionsCorrect > 0
          ? String(editingSession.questionsCorrect)
          : ""
      );
      setPagesRead(
        editingSession.pagesRead > 0 ? String(editingSession.pagesRead) : ""
      );
      setProgressBookmark(initialTopic?.progressBookmark || "");
      setNotes(editingSession.notes);
      setMarkTheoryCompleted(false);
      setRotateInCycle(false);
      setTimerAddedToEdit(Boolean(addedMins > 0 && logPreset.fromTimer));
      setResetTimerOnSave(
        hasTimerSession && Boolean(addedMins > 0 && logPreset.fromTimer)
      );
      setFormError(null);
      return;
    }

    const initialTopicId = logPreset.topicId || nextInCycle?.id || "";
    const initialDate = logPreset.studyDate || today;
    const initialTopic = topics.find((tp) => tp.id === initialTopicId);
    const sameTimerTarget =
      !t.isDifferentExam &&
      Boolean(t.topicId) &&
      t.topicId === initialTopicId &&
      initialDate === today;

    setTopicId(initialTopicId);
    setStudyDate(initialDate);
    setDurationMinutes(
      logPreset.durationMinutes || settings.defaultBlockMinutes || 90
    );
    setSessionType(logPreset.sessionType || "teoria");
    setQuestionsDone("");
    setQuestionsCorrect("");
    setPagesRead("");
    setProgressBookmark(initialTopic?.progressBookmark || "");
    setNotes("");
    setMarkTheoryCompleted(false);
    setRotateInCycle(false);
    setTimerAddedToEdit(false);
    setResetTimerOnSave(
      hasTimerSession && (Boolean(logPreset.fromTimer) || sameTimerTarget)
    );
    setFormError(null);
  }, [
    logModalOpen,
    logPreset,
    editingSession,
    nextInCycle,
    settings.defaultBlockMinutes,
    topics,
  ]);

  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === topicId),
    [topics, topicId]
  );

  function handleSelectTopic(nextId: string) {
    setTopicId(nextId);
    const nextTopic = topics.find((t) => t.id === nextId);
    setProgressBookmark(nextTopic?.progressBookmark || "");
  }

  const qDoneNum = Number.parseInt(questionsDone || "0", 10) || 0;
  const qCorrectRaw = Number.parseInt(questionsCorrect || "0", 10) || 0;
  const invalidQuestions =
    qCorrectRaw > qDoneNum || qDoneNum < 0 || qCorrectRaw < 0;
  const qCorrectNum = Math.min(Math.max(0, qDoneNum), Math.max(0, qCorrectRaw));
  const liveAccuracy =
    qDoneNum > 0 && !invalidQuestions
      ? Math.round((qCorrectNum / qDoneNum) * 100)
      : null;

  const existingSameDaySession = useMemo(() => {
    if (isEditing || !topicId || !studyDate) return null;
    return (
      sessions
        .filter((s) => s.topicId === topicId && s.studyDate === studyDate)
        .sort((a, b) => b.studiedAt.localeCompare(a.studiedAt))[0] ?? null
    );
  }, [isEditing, sessions, topicId, studyDate]);

  const showTimerBanner =
    timer.phase === "focus" &&
    (Boolean(logPreset.fromTimer && timer.elapsedSec > 0) ||
      timer.running ||
      timer.elapsedSec >= 60);
  const timerMins = timer.elapsedMinutes;
  const timeDiffers = !isEditing && Math.abs(durationMinutes - timerMins) >= 1;
  const topicDiffers =
    !timer.isDifferentExam && Boolean(timer.topicId) && timer.topicId !== topicId;
  const hasTimerMismatch = isEditing
    ? timer.running || timer.isDifferentExam
    : timer.running || timeDiffers || topicDiffers || timer.isDifferentExam;
  const editDurationDelta = editingSession
    ? durationMinutes - editingSession.durationMinutes
    : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!topicId) {
      setFormError("Selecione um assunto antes de salvar.");
      return;
    }
    if (durationMinutes <= 0 || durationMinutes > 720) {
      setFormError("Informe um tempo válido entre 1 e 720 minutos (12h).");
      return;
    }
    if (invalidQuestions) {
      setFormError(
        "O número de acertos não pode ser maior que o de questões feitas."
      );
      return;
    }

    setSubmitting(true);
    try {
      if (editingSession) {
        await updateSession(editingSession.id, {
          topicId,
          studyDate,
          durationMinutes,
          sessionType,
          questionsDone: qDoneNum,
          questionsCorrect: qCorrectNum,
          pagesRead: Number.parseInt(pagesRead || "0", 10) || 0,
          progressBookmark,
          notes,
        });
      } else {
        await logSession({
          topicId,
          studyDate,
          durationMinutes,
          sessionType,
          questionsDone: qDoneNum,
          questionsCorrect: qCorrectNum,
          pagesRead: Number.parseInt(pagesRead || "0", 10) || 0,
          progressBookmark,
          notes,
          markTheoryCompleted,
          advanceReview: sessionType === "revisao",
          rotateInCycle,
        });
      }
      if (resetTimerOnSave && showTimerBanner) {
        timer.reset();
      }
      closeLogModal();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Não foi possível salvar a sessão."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell
      open={logModalOpen}
      onClose={closeLogModal}
      maxWidthClass="max-w-5xl"
      panelClassName="lg:h-[680px]"
      title={
        isEditing
          ? sessionType === "revisao"
            ? "Editar revisão"
            : "Editar estudo registrado"
          : sessionType === "revisao"
          ? "Registrar revisão"
          : "Registrar estudo"
      }
      subtitle={
        isEditing
          ? "Ajuste o tempo, data, questões ou anotações. Os totais do assunto e do calendário são recalculados automaticamente."
          : sessionType === "revisao"
          ? `Ajusta a próxima revisão conforme seu acerto (${activeExam.board}) e atualiza o desempenho.`
          : `Atualiza o ciclo, o calendário e o desempenho (${activeExam.board}). Marque "Concluí a teoria" para iniciar as revisões.`
      }
    >
      <form
        onSubmit={handleSubmit}
        className="flex-1 min-h-0 overflow-hidden flex flex-col"
      >
              {/* Active Timer Awareness & Conflict Bar (Rule 1 + Rule 2) */}
              {showTimerBanner && (
                <div className="px-4 sm:px-7 lg:px-8 pt-3.5 sm:pt-4 shrink-0">
                  <div
                    role="status"
                    className={clsx(
                      "px-3.5 py-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[12.5px]",
                      hasTimerMismatch
                        ? "bg-[#FDF8EE] border-[#F1DFC2] text-[#7A541D]"
                        : "bg-[#EDF7F3] border-[#C5E2D7] text-[#144A3C]"
                    )}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {hasTimerMismatch ? (
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <Timer className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 space-y-0.5 leading-snug">
                        <div className="font-semibold">
                          {timer.isDifferentExam ? (
                            <>
                              Cronômetro ativo em outro concurso (
                              {timer.examName}) com{" "}
                              <span className="font-mono tabular-nums">
                                {formatClock(timer.elapsedSec)}
                              </span>
                            </>
                          ) : timer.running ? (
                            <>
                              Cronômetro rodando agora:{" "}
                              <span className="font-mono tabular-nums">
                                {formatClock(timer.elapsedSec)}
                              </span>{" "}
                              ({timerMins} min)
                              {timer.topicCode ? ` em ${timer.topicCode}` : ""}
                            </>
                          ) : (
                            <>
                              Cronômetro pausado em{" "}
                              <span className="font-mono tabular-nums">
                                {formatClock(timer.elapsedSec)}
                              </span>{" "}
                              ({timerMins} min)
                              {timer.topicCode ? ` em ${timer.topicCode}` : ""}
                            </>
                          )}
                        </div>
                        <div className="text-[11.5px] opacity-90">
                          {timer.isDifferentExam
                            ? "Mantenha desmarcado se não quiser zerar a sessão do outro concurso."
                            : isEditing
                            ? timerAddedToEdit
                              ? `${timerMins} min do cronômetro já somados nesta sessão.`
                              : `Você pode somar os ${timerMins} min do cronômetro ao tempo desta sessão.`
                            : timeDiffers
                            ? `O tempo no formulário (${durationMinutes} min) difere do cronômetro (${timerMins} min).`
                            : topicDiffers
                            ? `O assunto escolhido difere do cronômetro (${timer.topicCode}).`
                            : "Se fechar sem salvar, o tempo continua pausado no cronômetro."}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!timer.isDifferentExam && isEditing && !timerAddedToEdit && (
                        <TactileButton
                          type="button"
                          variant="secondary"
                          size="xs"
                          onClick={() => {
                            setDurationMinutes((cur) =>
                              Math.min(720, cur + timerMins)
                            );
                            setTimerAddedToEdit(true);
                            setResetTimerOnSave(true);
                          }}
                        >
                          <Plus className="w-3 h-3" />
                          Somar +{timerMins} min
                        </TactileButton>
                      )}
                      {!timer.isDifferentExam &&
                        !isEditing &&
                        (timeDiffers || topicDiffers) && (
                          <TactileButton
                            type="button"
                            variant="secondary"
                            size="xs"
                            onClick={() => {
                              setDurationMinutes(timerMins);
                              if (topicDiffers && timer.topicId) {
                                handleSelectTopic(timer.topicId);
                              }
                              setResetTimerOnSave(true);
                            }}
                          >
                            Usar {timerMins} min
                            {topicDiffers && timer.topicCode
                              ? ` (${timer.topicCode})`
                              : ""}
                          </TactileButton>
                        )}
                      {timer.running && (
                        <TactileButton
                          type="button"
                          variant="secondary"
                          size="xs"
                          onClick={() => timer.pause()}
                        >
                          <Pause className="w-3 h-3" />
                          Pausar
                        </TactileButton>
                      )}
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer select-none pl-1">
                        <input
                          type="checkbox"
                          checked={resetTimerOnSave}
                          onChange={(e) =>
                            setResetTimerOnSave(e.target.checked)
                          }
                          className="accent-[#164E3F] w-3.5 h-3.5 rounded cursor-pointer"
                        />
                        <span>
                          {timer.running
                            ? "Encerrar e zerar ao salvar"
                            : "Zerar ao salvar"}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Existing Same-Day Session Notice (Create Mode) */}
              {existingSameDaySession && (
                <div className="px-4 sm:px-7 lg:px-8 pt-3.5 sm:pt-4 shrink-0">
                  <div
                    role="status"
                    className="px-3.5 py-2.5 rounded-xl border bg-[#EDF7F3] border-[#C5E2D7] text-[#144A3C] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[12.5px]"
                  >
                    <div className="flex items-center gap-2 min-w-0 leading-snug">
                      <Pencil className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Já existe uma sessão de{" "}
                        <strong className="font-mono tabular-nums">
                          {formatMinutes(existingSameDaySession.durationMinutes)}
                        </strong>{" "}
                        neste assunto{" "}
                        {studyDate === toDateKey()
                          ? "hoje"
                          : `em ${formatShortDateBR(studyDate)}`}
                        . Continuou estudando?
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {showTimerBanner &&
                        !timer.isDifferentExam &&
                        Boolean(logPreset.fromTimer) && (
                          <TactileButton
                            type="button"
                            variant="primary"
                            size="xs"
                            onClick={() =>
                              openEditSessionModal(existingSameDaySession, {
                                addMinutes: timerMins,
                                fromTimer: true,
                              })
                            }
                          >
                            <Plus className="w-3 h-3" />
                            Somar +{timerMins} min na anterior
                          </TactileButton>
                        )}
                      <TactileButton
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={() =>
                          openEditSessionModal(existingSameDaySession)
                        }
                      >
                        Editar sessão anterior
                      </TactileButton>
                    </div>
                  </div>
                </div>
              )}

              {/* Wide 2-Column Horizontal Workspace */}
              <div className="p-4 sm:p-7 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 lg:gap-8 flex-1 min-h-0 overflow-y-auto">
                {/* Left Column: Assunto, Tipo, Data & Tempo */}
                <div className="lg:col-span-6 space-y-4 sm:space-y-5">
                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Assunto
                    </label>
                    <TopicCombobox
                      topics={comboboxTopics}
                      value={topicId}
                      onChange={handleSelectTopic}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Tipo de estudo
                    </label>
                    <div className="grid grid-cols-2 min-[380px]:grid-cols-4 gap-2">
                      {SESSION_TYPES.map((st) => {
                        const active = sessionType === st.value;
                        return (
                          <button
                            key={st.value}
                            type="button"
                            onClick={() => setSessionType(st.value)}
                            className={clsx(
                              "px-2.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all cursor-pointer",
                              active
                                ? "bg-[#EDF7F3] text-[#144A3C] border border-[#B4D9CC]"
                                : "bg-[#F6F7F9] text-[#556070] border border-transparent hover:bg-[#EFF2F5]"
                            )}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[13.5px] font-semibold text-[#2B3445]">
                        Data
                      </label>
                      <input
                        type="date"
                        value={studyDate}
                        onChange={(e) => setStudyDate(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[13.5px] font-semibold text-[#2B3445]">
                          Minutos
                        </label>
                        <span className="text-[13px] font-mono font-semibold tabular-nums text-[#144A3C]">
                          {formatMinutes(durationMinutes)}
                          {isEditing && editDurationDelta !== 0 && (
                            <span className="ml-1.5 text-[11.5px] text-[#556070]">
                              ({editDurationDelta > 0 ? "+" : ""}
                              {editDurationDelta}m)
                            </span>
                          )}
                        </span>
                      </div>
                      <input
                        type="number"
                        min={1}
                        max={720}
                        step={1}
                        value={durationMinutes === 0 ? "" : durationMinutes}
                        onChange={(e) =>
                          setDurationMinutes(
                            e.target.value === ""
                              ? 0
                              : Math.min(720, Math.max(0, Number(e.target.value) || 0))
                          )
                        }
                        className="w-full px-3.5 py-2.5 text-[14px] font-mono tabular-nums bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#6E7789]">
                      {isEditing ? "Somar mais tempo" : "Atalhos de tempo"}
                    </span>
                    {isEditing ? (
                      <div className="grid grid-cols-4 gap-2">
                        {QUICK_INCREMENTS.map((q) => (
                          <button
                            key={q.minutes}
                            type="button"
                            disabled={durationMinutes >= 720}
                            onClick={() =>
                              setDurationMinutes((cur) =>
                                Math.min(720, cur + q.minutes)
                              )
                            }
                            className="py-2 rounded-xl text-[13.5px] font-mono font-medium tabular-nums bg-[#EDF7F3] text-[#144A3C] border border-[#C5E2D7] hover:bg-[#DEF0E9] disabled:opacity-45 transition-all cursor-pointer"
                          >
                            {q.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-2">
                        {QUICK_DURATIONS.map((q) => (
                          <button
                            key={q.minutes}
                            type="button"
                            onClick={() => setDurationMinutes(q.minutes)}
                            className={clsx(
                              "py-2 rounded-xl text-[13.5px] font-medium tabular-nums transition-all cursor-pointer",
                              durationMinutes === q.minutes
                                ? "bg-[#164E3F] text-white shadow-[0_2px_6px_rgba(22,78,63,0.28)]"
                                : "bg-[#F6F7F9] text-[#556070] hover:bg-[#EFF2F5]"
                            )}
                          >
                            {q.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold text-[#2B3445]">
                      Onde parei no material (opcional)
                    </label>
                    <input
                      type="text"
                      value={progressBookmark}
                      onChange={(e) => setProgressBookmark(e.target.value)}
                      placeholder="Ex: PDF 02, pág. 47 / Vídeo 4 (18:30)"
                      className="w-full px-3.5 py-2.5 text-[13.5px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                    />
                  </div>
                </div>

                {/* Right Column: Questões, Páginas & Anotações */}
                <div className="lg:col-span-6 space-y-4 sm:space-y-5 flex flex-col">
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#F6F7F9] border border-[#E5E8EE] space-y-3.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap min-h-[26px]">
                      <span className="text-[14px] font-semibold text-[#2B3445]">
                        Questões e páginas
                      </span>
                      {liveAccuracy !== null && (
                        <span
                          className={clsx(
                            "text-xs font-semibold tabular-nums px-2.5 py-0.5 rounded-full",
                            liveAccuracy >= settings.accuracyTarget
                              ? "bg-[#EEF8F4] text-[#2F7A5E]"
                              : "bg-[#FDF3F5] text-[#9F3D52]"
                          )}
                        >
                          {liveAccuracy}% de acerto
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      <div>
                        <label className="text-xs font-medium text-[#5E687B]">
                          Feitas
                        </label>
                        <input
                          type="number"
                          min={0}
                          placeholder="30"
                          value={questionsDone}
                          onChange={(e) => setQuestionsDone(e.target.value)}
                          className="mt-1 w-full px-2.5 sm:px-3.5 py-2.5 text-[14.5px] tabular-nums bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[#5E687B]">
                          Acertos
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={qDoneNum || undefined}
                          placeholder="24"
                          value={questionsCorrect}
                          onChange={(e) => setQuestionsCorrect(e.target.value)}
                          className="mt-1 w-full px-2.5 sm:px-3.5 py-2.5 text-[14.5px] tabular-nums bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[#5E687B]">
                          Páginas
                        </label>
                        <input
                          type="number"
                          min={0}
                          placeholder={
                            selectedTopic?.pages
                              ? `/${selectedTopic.pages}`
                              : "0"
                          }
                          value={pagesRead}
                          onChange={(e) => setPagesRead(e.target.value)}
                          className="mt-1 w-full px-2.5 sm:px-3.5 py-2.5 text-[14.5px] tabular-nums bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                        />
                      </div>
                    </div>

                    {/* Reserved feedback slot — prevents any layout shift when warnings appear */}
                    <div className="min-h-[36px] flex items-center">
                      {invalidQuestions ? (
                        <p className="text-xs font-medium text-[#9F3D52] flex items-center gap-1.5 leading-snug">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          Os acertos ({qCorrectRaw}) não podem ultrapassar as questões feitas ({qDoneNum}).
                        </p>
                      ) : sessionType === "questoes" && qDoneNum === 0 ? (
                        <p className="text-xs text-[#8A5D20] flex items-center gap-1.5 leading-snug">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          Dica: preencha feitas e acertos para atualizar o gráfico de desempenho.
                        </p>
                      ) : (
                        <p className="text-xs text-[#8490A0] leading-snug">
                          Opcional — preencha se resolveu questões ou leu páginas nesta sessão.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 flex-1 flex flex-col">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Anotações / Pontos de atenção (opcional)
                    </label>
                    <textarea
                      rows={4}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ex: Atenção nas pegadinhas da banca, conceitos para revisar amanhã..."
                      className="w-full flex-1 min-h-[108px] px-3.5 py-3 text-[14px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F] resize-none"
                    />
                  </div>
                </div>
              </div>

              {formError && (
                <div className="px-4 sm:px-7 pb-3 shrink-0">
                  <div
                    role="alert"
                    className="px-4 py-2.5 rounded-xl bg-[#FDF3F5] border border-[#F5D5DC] text-[13px] font-medium text-[#9F3D52] flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                </div>
              )}

              {/* Footer Bar */}
              <div className="px-4 sm:px-7 py-3.5 sm:py-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-[#E2E6EE] bg-[#F6F7F9] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 shrink-0">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                  {isEditing ? (
                    <span className="text-xs text-[#6E7789]">
                      Horas, questões e páginas do assunto são recalculados ao salvar.
                    </span>
                  ) : (
                    <>
                      {sessionType !== "revisao" && (
                        <TactileSwitch
                          checked={markTheoryCompleted}
                          onChange={setMarkTheoryCompleted}
                          label="Concluí a teoria"
                        />
                      )}
                      <TactileSwitch
                        checked={rotateInCycle}
                        onChange={setRotateInCycle}
                        label="Pular para o próximo assunto"
                      />
                    </>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 sm:gap-2.5 shrink-0">
                  <TactileButton
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={closeLogModal}
                    className="flex-1 sm:flex-none"
                  >
                    Cancelar
                  </TactileButton>
                  <TactileButton
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={submitting || !topicId}
                    className="flex-1 sm:flex-none"
                  >
                    {submitting
                      ? "Salvando..."
                      : isEditing
                      ? "Salvar alterações"
                      : sessionType === "revisao"
                      ? "Salvar revisão"
                      : "Salvar sessão"}
                  </TactileButton>
                </div>
              </div>
      </form>
    </ModalShell>
  );
}
