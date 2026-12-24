"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, AlertCircle, AlertTriangle } from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "./StudyProvider";
import { SessionType } from "@/lib/types";
import { buildDisciplineCycle, toDateKey } from "@/lib/study-engine";
import {
  EASE_CALM,
  TactileButton,
  TactileSwitch,
  TopicCombobox,
  TRANSITION_FAST,
} from "./ui/MotionPrimitives";

const QUICK_DURATIONS = [
  { label: "30m", minutes: 30 },
  { label: "1h", minutes: 60 },
  { label: "1h30", minutes: 90 },
  { label: "2h", minutes: 120 },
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
    closeLogModal,
    logSession,
  } = useStudy();

  const activeTopics = useMemo(
    () => topics.filter((t) => t.status !== "Descartada"),
    [topics]
  );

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
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!logModalOpen) return;
    const initialTopicId = logPreset.topicId || nextInCycle?.id || "";
    const initialTopic = topics.find((t) => t.id === initialTopicId);
    setTopicId(initialTopicId);
    setStudyDate(logPreset.studyDate || toDateKey());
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
    setFormError(null);
  }, [logModalOpen, logPreset, nextInCycle, settings.defaultBlockMinutes, topics]);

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
    <AnimatePresence>
      {logModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FAST}
            onClick={closeLogModal}
            className="fixed inset-0 bg-[#1B2230]/55 backdrop-blur-[4px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.22, ease: EASE_CALM }}
            className="relative z-10 w-full max-w-5xl lg:h-[680px] max-h-[92vh] bg-white rounded-2xl border-2 border-[#164E3F]/65 ring-4 ring-[#1B2230]/10 shadow-[0_32px_90px_rgba(24,31,45,0.36),0_10px_28px_rgba(24,31,45,0.18)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-7 py-4 border-b border-[#0F3D31] bg-[#164E3F] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-[18px] font-bold text-white">
                  {sessionType === "revisao"
                    ? "Registrar revisão"
                    : "Registrar estudo"}
                </h2>
                <p className="text-[13px] text-[#C8E4DA]">
                  {sessionType === "revisao"
                    ? `Ajusta a próxima revisão conforme seu acerto (${activeExam.board}) e atualiza o desempenho.`
                    : `Atualiza o ciclo, o calendário e o desempenho (${activeExam.board}). Marque "Concluí a teoria" para iniciar as revisões.`}
                </p>
              </div>
              <button
                type="button"
                onClick={closeLogModal}
                aria-label="Fechar"
                className="p-2 rounded-xl text-[#C8E4DA] hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto flex flex-col"
            >
              {/* Wide 2-Column Horizontal Workspace */}
              <div className="p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0 overflow-y-auto">
                {/* Left Column: Assunto, Tipo, Data & Tempo */}
                <div className="lg:col-span-6 space-y-5">
                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Assunto
                    </label>
                    <TopicCombobox
                      topics={activeTopics}
                      value={topicId}
                      onChange={handleSelectTopic}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Tipo de estudo
                    </label>
                    <div className="grid grid-cols-4 gap-2">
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
                      <div className="flex items-center justify-between">
                        <label className="text-[13.5px] font-semibold text-[#2B3445]">
                          Minutos
                        </label>
                        <span className="text-[13px] font-semibold tabular-nums text-[#144A3C]">
                          {(durationMinutes / 60).toFixed(1).replace(".", ",")}h
                        </span>
                      </div>
                      <input
                        type="number"
                        min={1}
                        max={720}
                        step={1}
                        value={durationMinutes}
                        onChange={(e) =>
                          setDurationMinutes(
                            Math.max(1, Number(e.target.value) || 0)
                          )
                        }
                        className="w-full px-3.5 py-2.5 text-[14px] tabular-nums bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#6E7789]">
                      Atalhos de tempo
                    </span>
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
                <div className="lg:col-span-6 space-y-5 flex flex-col">
                  <div className="p-5 rounded-2xl bg-[#F6F7F9] border border-[#E5E8EE] space-y-3.5">
                    <div className="flex items-center justify-between min-h-[26px]">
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

                    <div className="grid grid-cols-3 gap-3">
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
                          className="mt-1 w-full px-3.5 py-2.5 text-[14.5px] tabular-nums bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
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
                          className="mt-1 w-full px-3.5 py-2.5 text-[14.5px] tabular-nums bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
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
                          className="mt-1 w-full px-3.5 py-2.5 text-[14.5px] tabular-nums bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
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
                <div className="px-7 pb-3">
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
              <div className="px-7 py-4 border-t border-[#E2E6EE] bg-[#F6F7F9] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-5">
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
                </div>

                <div className="flex items-center justify-end gap-2.5 shrink-0">
                  <TactileButton
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={closeLogModal}
                  >
                    Cancelar
                  </TactileButton>
                  <TactileButton
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={submitting || !topicId}
                  >
                    {submitting
                      ? "Salvando..."
                      : sessionType === "revisao"
                      ? "Salvar revisão"
                      : "Salvar sessão"}
                  </TactileButton>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
