"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Check, Award, RefreshCw, BookmarkX, Plus } from "lucide-react";
import { useStudy } from "../StudyProvider";
import {
  diffDays,
  formatShortDateBR,
  groupReviews,
  toDateKey,
} from "@/lib/study-engine";
import { ERROR_CAUSE_LABELS, Topic } from "@/lib/types";
import {
  PageHeader,
  PageTransition,
  TactileButton,
  TRANSITION_FAST,
} from "../ui/MotionPrimitives";
import { AccuracyPill, ReviewStageBadge } from "../ui/Badges";

export function ReviewsView() {
  const {
    topics,
    settings,
    errorNotes,
    openLogModal,
    openErrorModal,
    openTopicDrawer,
    patchTopic,
    patchErrorNote,
    notify,
  } = useStudy();

  const [expandedErrors, setExpandedErrors] = useState<Record<string, boolean>>({});
  const todayKey = toDateKey();
  const groups = useMemo(() => groupReviews(topics, todayKey), [topics, todayKey]);

  const openErrorsByTopic = useMemo(() => {
    const map = new Map<string, typeof errorNotes>();
    for (const e of errorNotes) {
      if (e.resolved) continue;
      const arr = map.get(e.topicId) ?? [];
      arr.push(e);
      map.set(e.topicId, arr);
    }
    return map;
  }, [errorNotes]);

  async function handleQuickAdvance(t: Topic) {
    await patchTopic(t.id, { reviewAction: "advance" });
    notify(`Revisão de ${t.code} avançada.`);
  }

  async function handleMaster(t: Topic) {
    await patchTopic(t.id, { reviewAction: "master" });
    notify(`${t.code} marcado como dominado.`);
  }

  async function handleReactivate(t: Topic) {
    await patchTopic(t.id, { reviewAction: "reinforce" });
    notify(`${t.code} voltou para revisão em 24h.`);
  }

  function renderRow(t: Topic, variant: "due" | "upcoming" | "mastered") {
    const delta = t.nextReviewAt ? diffDays(todayKey, t.nextReviewAt) : null;
    const timing =
      delta === null
        ? "Pausada"
        : delta < 0
        ? `Atrasada ${Math.abs(delta)}d`
        : delta === 0
        ? "Hoje"
        : delta === 1
        ? "Amanhã"
        : formatShortDateBR(t.nextReviewAt!);

    const topicErrors = openErrorsByTopic.get(t.id) ?? [];
    const errorsVisible = Boolean(expandedErrors[t.id]);

    return (
      <motion.div
        key={t.id}
        layout
        transition={TRANSITION_FAST}
        className="px-3.5 sm:px-5 py-3.5 sm:py-4 rounded-xl bg-[#F6F7F9] border border-transparent hover:bg-white hover:border-[#E5E8EE] surface-interactive space-y-3"
      >
        <div
          onClick={() => openTopicDrawer(t.id)}
          className="cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 text-[12.5px] flex-wrap">
              <span className="font-mono font-semibold text-[#144A3C]">{t.code}</span>
              <ReviewStageBadge stage={t.reviewStage} />
              <span
                className={
                  variant === "due"
                    ? "font-mono text-[#B83B4E] font-semibold"
                    : variant === "mastered"
                    ? "text-[#144A3C] font-medium"
                    : "font-mono text-[#4B5563]"
                }
              >
                {timing}
              </span>
              {topicErrors.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedErrors((prev) => ({
                      ...prev,
                      [t.id]: !prev[t.id],
                    }));
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FDF2F4] text-[#B83B4E] text-xs font-semibold hover:bg-[#FAE2E6] cursor-pointer"
                >
                  <BookmarkX className="w-3 h-3" />
                  {topicErrors.length}{" "}
                  {topicErrors.length === 1 ? "erro" : "erros"}
                </button>
              )}
            </div>
            <div className="text-[15px] sm:text-[15.5px] font-bold tracking-[-0.015em] text-[#0F1419] truncate">
              {t.title}
            </div>
            <div className="text-[13px] sm:text-[13.5px] text-[#5E687B] flex items-center gap-2 flex-wrap">
              <span className="truncate max-w-full">{t.discipline}</span>
              {t.questionsDone > 0 && (
                <AccuracyPill
                  done={t.questionsDone}
                  correct={t.questionsCorrect}
                  target={settings.accuracyTarget}
                />
              )}
            </div>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            {variant !== "mastered" ? (
              <>
                <TactileButton
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    openLogModal({ topicId: t.id, sessionType: "revisao" })
                  }
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Revisar
                </TactileButton>
                <TactileButton
                  variant="secondary"
                  size="sm"
                  onClick={() => handleQuickAdvance(t)}
                >
                  <Check className="w-3.5 h-3.5" />
                  Feita
                </TactileButton>
                <TactileButton
                  variant="ghost"
                  size="sm"
                  onClick={() => openErrorModal(t.id)}
                  title="Anotar erro neste assunto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Erro
                </TactileButton>
                <TactileButton
                  variant="ghost"
                  size="sm"
                  onClick={() => handleMaster(t)}
                  aria-label="Marcar como dominado"
                  title="Marcar como dominado"
                >
                  <Award className="w-4 h-4 text-[#2F7A5E]" />
                </TactileButton>
              </>
            ) : (
              <TactileButton
                variant="secondary"
                size="sm"
                onClick={() => handleReactivate(t)}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reativar 24h
              </TactileButton>
            )}
          </div>
        </div>

        {/* Inline Error Notebook Support during Review */}
        <AnimatePresence initial={false}>
          {errorsVisible && topicErrors.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={TRANSITION_FAST}
              className="overflow-hidden pt-2 border-t border-[#E5E8EE] space-y-2"
            >
              {topicErrors.map((err) => (
                <div
                  key={err.id}
                  className="p-3.5 rounded-xl bg-white border border-[#F5D5DC] space-y-1.5 text-[13.5px]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6E7789]">
                    <span className="font-semibold text-[#9F3D52]">
                      {ERROR_CAUSE_LABELS[err.cause]}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        patchErrorNote(err.id, { resolved: true });
                        notify("Erro marcado como dominado!", "success");
                      }}
                      className="text-[#2F7A5E] font-medium hover:underline cursor-pointer"
                    >
                      Marcar erro dominado
                    </button>
                  </div>
                  <div className="font-semibold text-[#0F1419] whitespace-pre-line break-words">
                    {err.questionSummary}
                  </div>
                  {err.questionUrl && (
                    <div className="text-xs font-mono">
                      {/^https?:\/\//i.test(err.questionUrl) ? (
                        <a
                          href={err.questionUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#144A3C] hover:underline"
                        >
                          Abrir questão ↗
                        </a>
                      ) : (
                        <span className="text-[#4B5563]">Ref: {err.questionUrl}</span>
                      )}
                    </div>
                  )}
                  {err.imageData && (
                    <img
                      src={err.imageData}
                      alt="Print da questão"
                      className="max-h-36 rounded-lg border border-[#E6E9F0] object-contain bg-[#F8F9FB] p-1"
                    />
                  )}
                  <div className="text-[#2B3445] bg-[#EDF7F3] px-3 py-2 rounded-lg whitespace-pre-line break-words">
                    <strong className="text-[#144A3C]">Regra:</strong>{" "}
                    {err.correction}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }

  const due = [...groups.overdue, ...groups.today];
  const totalScheduled =
    due.length + groups.next7Days.length + groups.upcoming.length;

  return (
    <PageTransition className="space-y-8">
      {/* Separated Header Band */}
      <PageHeader
        title="Revisões"
        subtitle="Curva adaptativa: 24h → 7d → 15d → 30d → Manutenção (45d/60d). Acertos abaixo da meta reforçam automaticamente."
      />

      {/* Highlighted Summary Boxes */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 tabular-nums">
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#EDF7F3] border border-[#C5E2D7] card-hover-accent">
          <div className="text-[12.5px] sm:text-[13px] font-medium text-[#144A3C]">Para agora</div>
          <div className="text-[24px] sm:text-[26px] font-bold text-[#164E3F] mt-1 leading-none">
            {due.length}
          </div>
        </div>
        <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover">
          <div className="text-[12.5px] sm:text-[13px] font-medium text-[#556070]">Próximos 7 dias</div>
          <div className="text-[24px] sm:text-[26px] font-bold text-[#1F2937] mt-1 leading-none">
            {groups.next7Days.length}
          </div>
        </div>
        <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover">
          <div className="text-[12.5px] sm:text-[13px] font-medium text-[#556070]">Mais adiante</div>
          <div className="text-[24px] sm:text-[26px] font-bold text-[#1F2937] mt-1 leading-none">
            {groups.upcoming.length}
          </div>
        </div>
        <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover">
          <div className="text-[12.5px] sm:text-[13px] font-medium text-[#556070]">Dominadas</div>
          <div className="text-[24px] sm:text-[26px] font-bold text-[#2A7B65] mt-1 leading-none">
            {groups.mastered.length}
          </div>
        </div>
      </div>

      {totalScheduled === 0 && groups.mastered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#F6F7F9] text-center space-y-3">
          <div className="text-sm font-bold text-[#2B3445]">
            Nenhuma revisão agendada ainda
          </div>
          <p className="text-xs text-[#5E687B] max-w-sm mx-auto">
            Ao marcar &ldquo;Concluí a teoria&rdquo; em um assunto (ou clicar em Reforçar 24h), a revisão aparece aqui automaticamente.
          </p>
          <TactileButton
            variant="primary"
            size="sm"
            onClick={() => openLogModal()}
          >
            Registrar primeiro estudo
          </TactileButton>
        </div>
      ) : (
        <div className="space-y-7">
          {due.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[#144A3C]">
                Para revisar agora ({due.length})
              </h2>
              <div className="space-y-2">
                {due.map((t) => renderRow(t, "due"))}
              </div>
            </section>
          )}

          {groups.next7Days.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[#5E687B]">
                Próximos 7 dias ({groups.next7Days.length})
              </h2>
              <div className="space-y-2">
                {groups.next7Days.map((t) => renderRow(t, "upcoming"))}
              </div>
            </section>
          )}

          {groups.upcoming.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[#8C95A6]">
                Mais adiante ({groups.upcoming.length})
              </h2>
              <div className="space-y-2">
                {groups.upcoming.map((t) => renderRow(t, "upcoming"))}
              </div>
            </section>
          )}

          {groups.mastered.length > 0 && (
            <section className="space-y-2.5 pt-4 border-t border-[#ECEEF2]">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[#2F7A5E]">
                Dominadas ({groups.mastered.length})
              </h2>
              <div className="space-y-2">
                {groups.mastered.map((t) => renderRow(t, "mastered"))}
              </div>
            </section>
          )}
        </div>
      )}
    </PageTransition>
  );
}
