"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  SkipForward,
  ArrowRight,
  Check,
  Bookmark,
  BarChart3,
  Play,
  Pause,
} from "lucide-react";
import { useStudy } from "../StudyProvider";
import { formatClock, useTimer } from "../TimerProvider";
import {
  buildDisciplineCycle,
  diffDays,
  formatHours,
  formatMinutes,
  formatShortDateBR,
  getDashboardMetrics,
  groupReviews,
  toDateKey,
} from "@/lib/study-engine";
import { ReviewStageBadge } from "../ui/Badges";
import {
  AnimatedProgressBar,
  PageHeader,
  PageTransition,
  TactileButton,
} from "../ui/MotionPrimitives";

export function DashboardView() {
  const {
    activeExam,
    topics,
    sessions,
    settings,
    openLogModal,
    openTopicDrawer,
    patchTopic,
    notify,
  } = useStudy();
  const timer = useTimer();

  const todayKey = toDateKey();

  const metrics = useMemo(
    () => getDashboardMetrics(topics, sessions, settings, todayKey),
    [topics, sessions, settings, todayKey]
  );

  const daysToExam = useMemo(() => {
    if (!activeExam.examDate) return null;
    return diffDays(todayKey, activeExam.examDate);
  }, [activeExam.examDate, todayKey]);

  const cycleState = useMemo(
    () => buildDisciplineCycle(topics, sessions, settings),
    [topics, sessions, settings]
  );

  const nextTopic = cycleState.activeBlock?.topic ?? null;

  const reviews = useMemo(
    () => groupReviews(topics, todayKey),
    [topics, todayKey]
  );

  const dueReviews = useMemo(
    () => [...reviews.overdue, ...reviews.today],
    [reviews]
  );

  async function handleSkipNext() {
    if (!nextTopic) return;
    await patchTopic(nextTopic.id, { cycleAction: "send-to-end" });
    notify(`${nextTopic.code} movido para o final do ciclo.`);
  }

  async function handleQuickMaster(topicId: string, code: string) {
    await patchTopic(topicId, { reviewAction: "master" });
    notify(`${code} marcado como dominado.`);
  }

  return (
    <PageTransition className="space-y-7 sm:space-y-9">
      {/* Calm Page Header — clean title only */}
      <PageHeader
        title={activeExam.name}
        actions={
          <Link href="/desempenho">
            <TactileButton variant="secondary" size="sm">
              <BarChart3 className="w-4 h-4 text-[#164E3F]" />
              Meu desempenho
            </TactileButton>
          </Link>
        }
      />

      {/* Calm Focus Area: Only Next Study Block + Today's Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        {/* Next in Cycle */}
        <section className="lg:col-span-7 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#0F1419] flex items-center gap-2">
              <span>Próximo no ciclo</span>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-[#F3F5F7] text-[#4B5563]">
                Volta {cycleState.roundNumber}
              </span>
            </h2>
            <Link
              href="/ciclo"
              className="text-[13px] sm:text-[13.5px] font-medium text-[#556070] hover:text-[#164E3F] inline-flex items-center gap-1"
            >
              Ver roda ({cycleState.completedCount}/{cycleState.totalCount}){" "}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {nextTopic ? (
            <div className="p-5 sm:p-7 rounded-2xl bg-[#164E3F] border border-[#0F3D31] shadow-[0_14px_34px_rgba(22,78,63,0.18)] space-y-4 sm:space-y-5 text-white">
              {/* Compact round progress dots */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span className="flex items-center gap-2 min-w-0">
                  <strong className="font-mono text-white bg-white/15 px-2 py-0.5 rounded-md shrink-0">
                    {nextTopic.code}
                  </strong>
                  <span className="text-[#C8E4DA] truncate">
                    {nextTopic.discipline}
                  </span>
                </span>
                <div
                  className="flex flex-wrap items-center gap-1.5 shrink-0 max-w-full"
                  title={`Volta ${cycleState.roundNumber}`}
                >
                  {cycleState.blocks.map((b) => (
                    <span
                      key={b.discipline}
                      className={`h-2 rounded-full transition-all ${
                        b.completedInRound
                          ? "w-2 bg-white"
                          : b.discipline === cycleState.activeBlock?.discipline
                          ? "w-5 bg-[#6EE7B7]"
                          : "w-2 bg-white/25"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => openTopicDrawer(nextTopic.id)}
                  className="text-left text-[19px] sm:text-[21px] font-extrabold tracking-[-0.025em] text-white hover:text-[#D5EFE5] transition-colors cursor-pointer leading-snug break-words"
                >
                  {nextTopic.title}
                </button>

                {nextTopic.strategyNotes && (
                  <p className="text-[14px] sm:text-[14.5px] text-[#C8E4DA] leading-relaxed line-clamp-2 max-w-[68ch]">
                    {nextTopic.strategyNotes}
                  </p>
                )}

                {nextTopic.progressBookmark && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/12 border border-white/15 text-xs font-medium text-[#E4F4EE] mt-1 max-w-full">
                    <Bookmark className="w-3.5 h-3.5 text-[#6EE7B7] shrink-0" />
                    <span className="truncate">
                      Onde parei:{" "}
                      <strong className="font-mono text-white">
                        {nextTopic.progressBookmark}
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              <AnimatedProgressBar
                percent={
                  nextTopic.estimatedHours > 0
                    ? Math.round(
                        (nextTopic.studiedHours / nextTopic.estimatedHours) * 100
                      )
                    : 0
                }
                colorClass="bg-[#6EE7B7]"
                trackClass="bg-white/15"
                heightClass="h-1.5"
              />

              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-2.5 border-t border-white/15">
                <TactileButton
                  variant="onDark"
                  size="md"
                  onClick={() => openLogModal({ topicId: nextTopic.id })}
                  className="whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  Registrar ({formatMinutes(settings.defaultBlockMinutes)})
                </TactileButton>
                <TactileButton
                  variant="onDarkGhost"
                  size="md"
                  onClick={() => timer.startForTopic(nextTopic)}
                  className="whitespace-nowrap"
                >
                  {timer.running &&
                  !timer.isDifferentExam &&
                  timer.topicId === nextTopic.id ? (
                    <>
                      <Pause className="w-4 h-4 shrink-0" />
                      <span className="font-mono tabular-nums">
                        {formatClock(timer.displaySec)}
                      </span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 shrink-0" />
                      Cronometrar
                    </>
                  )}
                </TactileButton>
                <TactileButton
                  variant="onDarkGhost"
                  size="md"
                  onClick={handleSkipNext}
                >
                  <SkipForward className="w-4 h-4" />
                  Pular
                </TactileButton>
                <button
                  type="button"
                  onClick={() => openTopicDrawer(nextTopic.id)}
                  className="ml-auto py-1.5 text-[13.5px] font-semibold text-[#C8E4DA] hover:text-white transition-colors cursor-pointer"
                >
                  Detalhes →
                </button>
              </div>
            </div>
          ) : (
            <div className="p-5 sm:p-7 rounded-2xl bg-[#F6F7F9] text-[15px] text-[#5E687B]">
              Todos os assuntos desta onda foram concluídos.
            </div>
          )}
        </section>

        {/* Reviews Today */}
        <section className="lg:col-span-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#0F1419]">
              Revisões de hoje
            </h2>
            <Link
              href="/revisoes"
              className="text-[13.5px] font-medium text-[#556070] hover:text-[#164E3F]"
            >
              Ver todas
            </Link>
          </div>

          {dueReviews.length === 0 ? (
            <div className="p-7 rounded-2xl bg-[#F6F7F9] space-y-2">
              <div className="text-[15.5px] font-semibold text-[#2B3445]">
                Tudo em dia por hoje
              </div>
              <p className="text-[14px] text-[#5E687B] leading-relaxed">
                Ao concluir a teoria de um assunto, a revisão de 24h aparece aqui automaticamente.
              </p>
              {reviews.next7Days.length > 0 && (
                <div className="pt-2 text-[13.5px] text-[#6E7789] tabular-nums">
                  Próxima:{" "}
                  <strong className="font-mono text-[#2B3445]">
                    {reviews.next7Days[0].code}
                  </strong>{" "}
                  em {formatShortDateBR(reviews.next7Days[0].nextReviewAt!)}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {dueReviews.slice(0, 4).map((t) => {
                const delta = t.nextReviewAt
                  ? diffDays(todayKey, t.nextReviewAt)
                  : 0;
                return (
                  <div
                    key={t.id}
                    className="px-3.5 sm:px-4 py-3 sm:py-3.5 rounded-xl bg-[#F6F7F9] border border-transparent surface-interactive flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-2.5 sm:gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap text-[12.5px]">
                        <span className="font-mono font-semibold text-[#144A3C]">
                          {t.code}
                        </span>
                        <ReviewStageBadge stage={t.reviewStage} />
                        {delta < 0 && (
                          <span className="font-mono text-xs font-semibold text-[#B83B4E]">
                            {Math.abs(delta)}d atrás
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => openTopicDrawer(t.id)}
                        className="text-[14.5px] sm:text-[15px] font-bold tracking-[-0.015em] text-[#0F1419] hover:text-[#164E3F] truncate block max-w-full text-left mt-0.5 cursor-pointer"
                      >
                        {t.title}
                      </button>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 shrink-0">
                      <TactileButton
                        variant="soft"
                        size="sm"
                        onClick={() =>
                          openLogModal({ topicId: t.id, sessionType: "revisao" })
                        }
                      >
                        Revisar
                      </TactileButton>
                      <button
                        type="button"
                        aria-label="Marcar como dominado"
                        title="Marcar como dominado"
                        onClick={() => handleQuickMaster(t.id, t.code)}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-[#8C95A6] hover:text-[#2F7A5E] hover:bg-[#EEF8F4] cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Gentle, Zero-Pressure Study Whisper */}
      <div className="pt-4 border-t border-[#ECEEF2] flex flex-wrap items-center justify-between gap-3 text-[13.5px] text-[#556070]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-[#F3F5F7] text-[#4B5563]">
            {activeExam.board}
          </span>
          {daysToExam !== null && daysToExam >= 0 && (
            <span>
              <strong className="font-mono text-[#0F1419]">{daysToExam}d</strong>{" "}
              para a prova
            </span>
          )}
          {metrics.streak > 0 && (
            <span>
              <strong className="font-mono text-[#0F1419]">
                {metrics.streak}
              </strong>{" "}
              {metrics.streak === 1 ? "dia seguido" : "dias seguidos"}
            </span>
          )}
          <span>
            <strong className="font-mono text-[#0F1419]">
              {formatHours(metrics.weekHours)}
            </strong>{" "}
            na semana
          </span>
        </div>
        <Link
          href="/desempenho"
          className="font-semibold text-[#144A3C] hover:underline inline-flex items-center gap-1"
        >
          Ver gráficos e histórico completo <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </PageTransition>
  );
}
