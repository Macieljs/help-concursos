"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Plus, RotateCcw, Award, Trash2, AlertTriangle } from "lucide-react";
import { useStudy } from "./StudyProvider";
import { ERROR_CAUSE_LABELS, REVIEW_STAGE_META, TopicStatus } from "@/lib/types";
import {
  formatHours,
  formatMinutes,
  formatShortDateBR,
  getAccuracy,
} from "@/lib/study-engine";
import { AccuracyPill, SessionTypeBadge } from "./ui/Badges";
import {
  AnimatedProgressBar,
  EASE_CALM,
  TactileButton,
  TRANSITION_FAST,
} from "./ui/MotionPrimitives";

const STATUS_OPTIONS: TopicStatus[] = [
  "A Estudar",
  "Em Andamento",
  "Em Revisão",
  "Dominada",
  "Descartada",
];

const PRIORITY_LABELS: Record<number, string> = {
  1: "Crítica",
  2: "Alta",
  3: "Média",
  4: "Baixa",
  0: "Ignorar",
};

export function TopicDrawer() {
  const {
    topics,
    sessions,
    settings,
    errorNotes,
    selectedTopicId,
    closeTopicDrawer,
    openLogModal,
    openErrorModal,
    patchTopic,
    patchErrorNote,
    removeSession,
    removeTopic,
    notify,
  } = useStudy();

  const topic = useMemo(
    () => topics.find((t) => t.id === selectedTopicId) ?? null,
    [topics, selectedTopicId]
  );

  const topicSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.topicId === selectedTopicId)
        .sort((a, b) => b.studiedAt.localeCompare(a.studiedAt)),
    [sessions, selectedTopicId]
  );

  const topicErrors = useMemo(
    () => errorNotes.filter((e) => e.topicId === selectedTopicId && !e.resolved),
    [errorNotes, selectedTopicId]
  );

  const [status, setStatus] = useState<TopicStatus>("A Estudar");
  const [priority, setPriority] = useState<number>(1);
  const [professor, setProfessor] = useState("");
  const [progressBookmark, setProgressBookmark] = useState("");
  const [strategyNotes, setStrategyNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!topic) return;
    setStatus(topic.status);
    setPriority(topic.priority);
    setProfessor(topic.professor);
    setProgressBookmark(topic.progressBookmark || "");
    setStrategyNotes(topic.strategyNotes);
    setConfirmDelete(false);
  }, [topic]);

  useEffect(() => {
    if (!topic) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeTopicDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [topic, closeTopicDrawer]);

  async function handleSaveMeta() {
    if (!topic) return;
    setSaving(true);
    try {
      await patchTopic(topic.id, {
        status,
        priority,
        professor,
        progressBookmark,
        strategyNotes,
      });
      notify("Alterações salvas.", "success");
    } finally {
      setSaving(false);
    }
  }

  async function handleReviewAction(action: "advance" | "reinforce" | "master") {
    if (!topic) return;
    await patchTopic(topic.id, { reviewAction: action });
    if (action === "master")
      notify(`${topic.code} marcado como dominado.`, "success");
    else if (action === "reinforce")
      notify(`Revisão em 24h agendada para ${topic.code}.`, "info");
    else notify("Revisão avançada para a próxima etapa.", "success");
  }

  const hoursPct =
    topic && topic.estimatedHours > 0
      ? Math.min(100, Math.round((topic.studiedHours / topic.estimatedHours) * 100))
      : 0;

  return (
    <AnimatePresence>
      {topic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FAST}
            onClick={closeTopicDrawer}
            className="fixed inset-0 bg-[#1B2230]/55 backdrop-blur-[4px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={topic.title}
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.22, ease: EASE_CALM }}
            className="relative z-10 w-full max-w-4xl bg-white rounded-2xl border-2 border-[#164E3F]/65 ring-4 ring-[#1B2230]/10 shadow-[0_32px_90px_rgba(24,31,45,0.36),0_10px_28px_rgba(24,31,45,0.18)] max-h-[92vh] flex flex-col overflow-hidden"
          >
            {/* Dark Forest Green Modal Header — identical language to LogStudyModal */}
            <div className="px-7 py-4 border-b border-[#0F3D31] bg-[#164E3F] flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="font-mono font-bold text-white bg-white/15 px-2 py-0.5 rounded-md">
                    {topic.code}
                  </span>
                  <span className="text-[#E6F4EE] font-medium px-2 py-0.5 rounded-md bg-white/10">
                    {PRIORITY_LABELS[topic.priority] ?? `P${topic.priority}`}
                  </span>
                  <span
                    data-keep-light="true"
                    className="px-2 py-0.5 rounded-md bg-white text-[#164E3F] font-semibold"
                  >
                    {topic.status}
                  </span>
                </div>
                <h2 className="text-[18px] font-bold text-white leading-snug">
                  {topic.title}
                </h2>
                <p className="text-[13px] text-[#C8E4DA]">
                  {topic.discipline} — {topic.wave.split(" - ")[0]}
                </p>
              </div>
              <button
                type="button"
                onClick={closeTopicDrawer}
                aria-label="Fechar"
                className="p-2 rounded-xl text-[#C8E4DA] hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Wide 2-Column Horizontal Workspace */}
            <div className="flex-1 overflow-y-auto p-7">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
                {/* Left Column: Actions, Metrics, Review Progression & Error Notebook */}
                <div className="lg:col-span-6 space-y-5">
                  {/* Primary Actions */}
                  <div className="flex flex-wrap gap-2">
                    <TactileButton
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        const id = topic.id;
                        closeTopicDrawer();
                        openLogModal({ topicId: id });
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Registrar estudo
                    </TactileButton>
                    <TactileButton
                      variant="soft"
                      size="sm"
                      onClick={() => {
                        const id = topic.id;
                        closeTopicDrawer();
                        openLogModal({ topicId: id, sessionType: "revisao" });
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Revisar
                    </TactileButton>
                    {topic.status !== "Dominada" && (
                      <TactileButton
                        variant="secondary"
                        size="sm"
                        onClick={() => handleReviewAction("master")}
                      >
                        <Award className="w-3.5 h-3.5 text-[#164E3F]" />
                        Dominado
                      </TactileButton>
                    )}
                  </div>

                  {/* Contextual Warnings */}
                  {topic.block.toLowerCase().includes("lacuna") &&
                    topic.professor.toLowerCase().includes("buscar") && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-[#FDF8EE] border border-[#F1DFC2] text-xs text-[#7A541D] flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          <strong>Lacuna de material:</strong> atualize o campo{" "}
                          <em>Professor / Material</em> quando selecionar sua fonte de estudo.
                        </span>
                      </div>
                    )}

                  {topic.questionsDone >= 5 &&
                    (getAccuracy(topic.questionsDone, topic.questionsCorrect) ?? 100) <
                      settings.accuracyTarget && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-[#FDF3F5] border border-[#F5D5DC] text-xs text-[#8A3548] flex items-center justify-between gap-2">
                        <span>
                          Desempenho abaixo da meta ({settings.accuracyTarget}%).
                        </span>
                        <button
                          type="button"
                          onClick={() => handleReviewAction("reinforce")}
                          className="font-semibold text-[#9F3D52] hover:underline shrink-0 cursor-pointer"
                        >
                          Reforçar 24h
                        </button>
                      </div>
                    )}

                  {/* Clean Metrics Row */}
                  <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2]">
                    <div>
                      <div className="text-[11.5px] text-[#6E7789]">Horas</div>
                      <div className="text-[15px] font-bold tabular-nums text-[#2B3445] mt-0.5">
                        {formatHours(topic.studiedHours)}{" "}
                        <span className="font-normal text-xs text-[#8C95A6]">
                          / {formatHours(topic.estimatedHours)}
                        </span>
                      </div>
                      <div className="mt-2">
                        <AnimatedProgressBar percent={hoursPct} heightClass="h-1.5" />
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-[#6E7789]">Questões</div>
                      <div className="text-[15px] font-bold tabular-nums text-[#2B3445] mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{topic.questionsDone}</span>
                        <AccuracyPill
                          done={topic.questionsDone}
                          correct={topic.questionsCorrect}
                          target={settings.accuracyTarget}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] text-[#6E7789]">Páginas</div>
                      <div className="text-[15px] font-bold tabular-nums text-[#2B3445] mt-0.5">
                        {topic.pagesRead}{" "}
                        <span className="font-normal text-xs text-[#8C95A6]">
                          / {topic.pages || "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Review Progression */}
                  <div className="p-4 rounded-2xl bg-white border border-[#E6E9F0] space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#2B3445]">
                        Revisões (24h → 7d → 15d → 30d → 45d+)
                      </span>
                      <span className="text-[#556070] font-medium">
                        {topic.nextReviewAt
                          ? formatShortDateBR(topic.nextReviewAt)
                          : topic.status === "Dominada"
                          ? "Arquivada / Dominada"
                          : "Não iniciada"}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {([1, 2, 3, 4, 5] as const).map((step) => {
                        const done =
                          topic.reviewStage > step ||
                          (topic.status === "Dominada" && !topic.nextReviewAt);
                        const current =
                          topic.reviewStage === step && Boolean(topic.nextReviewAt);
                        return (
                          <div
                            key={step}
                            className={`py-2 rounded-lg text-center text-xs font-medium tabular-nums ${
                              done
                                ? "bg-[#E2F3EC] text-[#144A3C]"
                                : current
                                ? "bg-[#164E3F] text-white font-semibold"
                                : "bg-[#F6F7F9] text-[#8C95A6]"
                            }`}
                          >
                            {REVIEW_STAGE_META[step].short}
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-4 text-xs pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleReviewAction("advance")}
                        className="text-[#144A3C] font-semibold hover:underline cursor-pointer"
                      >
                        Avançar etapa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewAction("reinforce")}
                        className="text-[#556070] hover:text-[#1F2937] cursor-pointer"
                      >
                        Reforçar em 24h
                      </button>
                    </div>
                  </div>

                  {/* Caderno de Erros deste assunto */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-[#2B3445]">
                        Caderno de erros ({topicErrors.length} em aberto)
                      </span>
                      <button
                        type="button"
                        onClick={() => openErrorModal(topic.id)}
                        className="text-xs font-semibold text-[#144A3C] hover:underline cursor-pointer"
                      >
                        + Anotar erro
                      </button>
                    </div>
                    {topicErrors.length === 0 ? (
                      <p className="text-xs text-[#8C95A6] p-3 rounded-xl bg-[#F6F7F9]">
                        Nenhum erro em aberto neste assunto.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-44 overflow-y-auto pr-0.5">
                        {topicErrors.map((err) => (
                          <div
                            key={err.id}
                            className="p-3 rounded-xl bg-white border border-[#E6E9F0] space-y-1 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#9F3D52]">
                                {ERROR_CAUSE_LABELS[err.cause]}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  patchErrorNote(err.id, { resolved: true });
                                  notify("Erro marcado como dominado!", "success");
                                }}
                                className="text-[#144A3C] font-semibold hover:underline cursor-pointer"
                              >
                                Dominado
                              </button>
                            </div>
                            <div className="font-semibold text-[#2B3445]">
                              {err.questionSummary}
                            </div>
                            <div className="text-[#5E687B]">{err.correction}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Topic Metadata & Session History */}
                <div className="lg:col-span-6 space-y-5">
                  <div className="p-5 rounded-2xl bg-[#F8F9FB] border border-[#E6E9EF] space-y-4">
                    <div className="grid grid-cols-2 gap-3.5">
                      <div>
                        <label className="text-[12.5px] font-semibold text-[#2B3445]">
                          Status
                        </label>
                        <select
                          value={status}
                          onChange={(e) => setStatus(e.target.value as TopicStatus)}
                          className="mt-1.5 w-full px-3 py-2.5 text-[13.5px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[12.5px] font-semibold text-[#2B3445]">
                          Prioridade
                        </label>
                        <select
                          value={priority}
                          onChange={(e) => setPriority(Number(e.target.value))}
                          className="mt-1.5 w-full px-3 py-2.5 text-[13.5px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                        >
                          <option value={1}>1 - Crítica</option>
                          <option value={2}>2 - Alta</option>
                          <option value={3}>3 - Média</option>
                          <option value={4}>4 - Baixa</option>
                          <option value={0}>0 - Ignorar</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[12.5px] font-semibold text-[#2B3445]">
                        Professor / Material
                      </label>
                      <input
                        type="text"
                        value={professor}
                        onChange={(e) => setProfessor(e.target.value)}
                        className="mt-1.5 w-full px-3.5 py-2.5 text-[13.5px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                      />
                    </div>

                    <div>
                      <label className="text-[12.5px] font-semibold text-[#2B3445]">
                        Onde parei no material
                      </label>
                      <input
                        type="text"
                        value={progressBookmark}
                        onChange={(e) => setProgressBookmark(e.target.value)}
                        placeholder="Ex: PDF 02, pág. 47 / Vídeo 4 (18:30)"
                        className="mt-1.5 w-full px-3.5 py-2.5 text-[13.5px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                      />
                    </div>

                    <div>
                      <label className="text-[12.5px] font-semibold text-[#2B3445]">
                        Observações / Estratégia
                      </label>
                      <textarea
                        rows={3}
                        value={strategyNotes}
                        onChange={(e) => setStrategyNotes(e.target.value)}
                        className="mt-1.5 w-full px-3.5 py-2.5 text-[13.5px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F] resize-none"
                      />
                    </div>
                  </div>

                  {/* History */}
                  <div className="space-y-2.5">
                    <div className="text-[13px] font-semibold text-[#2B3445]">
                      Histórico de sessões ({topicSessions.length})
                    </div>
                    {topicSessions.length === 0 ? (
                      <p className="text-xs text-[#8C95A6] p-3 rounded-xl bg-[#F6F7F9]">
                        Nenhuma sessão registrada ainda.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
                        {topicSessions.map((s) => (
                          <div
                            key={s.id}
                            className="p-3 rounded-xl bg-[#F6F7F9] border border-[#ECEEF2] flex items-start justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap text-xs">
                                <span className="font-semibold tabular-nums text-[#2B3445]">
                                  {formatShortDateBR(s.studyDate)}
                                </span>
                                <SessionTypeBadge type={s.sessionType} />
                                <span className="tabular-nums text-[#5E687B]">
                                  {formatMinutes(s.durationMinutes)}
                                </span>
                                {s.questionsDone > 0 && (
                                  <span className="font-mono tabular-nums text-[#5E687B]">
                                    {s.questionsCorrect}/{s.questionsDone} (
                                    {getAccuracy(s.questionsDone, s.questionsCorrect)}%)
                                  </span>
                                )}
                              </div>
                              {s.notes && (
                                <p className="text-xs text-[#5E687B]">{s.notes}</p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeSession(s.id)}
                              aria-label="Remover sessão"
                              className="p-1 text-[#8C95A6] hover:text-[#9F3D52] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Bar — matches LogStudyModal */}
            <div className="px-7 py-4 border-t border-[#ECEEF2] bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-3">
              <div>
                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#9F3D52]">
                      Excluir assunto?
                    </span>
                    <TactileButton
                      variant="danger"
                      size="xs"
                      onClick={() => removeTopic(topic.id)}
                    >
                      Sim, excluir
                    </TactileButton>
                    <TactileButton
                      variant="ghost"
                      size="xs"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Não
                    </TactileButton>
                  </div>
                ) : (
                  <TactileButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDelete(true)}
                    className="text-[#8C95A6] hover:text-[#9F3D52]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir assunto
                  </TactileButton>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <TactileButton
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={closeTopicDrawer}
                >
                  Fechar
                </TactileButton>
                <TactileButton
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleSaveMeta}
                  disabled={saving}
                >
                  {saving ? "Salvando..." : "Salvar alterações"}
                </TactileButton>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
