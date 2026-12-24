"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, SkipForward, ArrowRight, Check } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { useStudy } from "../StudyProvider";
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
import {
  AnimatedProgressBar,
  PageHeader,
  PageTransition,
  SegmentedControl,
  TactileButton,
} from "../ui/MotionPrimitives";
import { AccuracyPill, ReviewStageBadge } from "../ui/Badges";

type AnalyticsTab = "rhythm" | "accuracy" | "waves";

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

  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>("rhythm");
  const todayKey = toDateKey();
  const daysToExam = activeExam.examDate
    ? diffDays(todayKey, activeExam.examDate)
    : null;

  const metrics = useMemo(
    () => getDashboardMetrics(topics, sessions, settings, todayKey),
    [topics, sessions, settings, todayKey]
  );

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

  const disciplineChartData = useMemo(() => {
    return metrics.disciplineStats
      .filter((d) => d.questionsDone > 0)
      .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))
      .slice(0, 8);
  }, [metrics.disciplineStats]);

  async function handleSkipNext() {
    if (!nextTopic) return;
    await patchTopic(nextTopic.id, { cycleAction: "send-to-end" });
    notify(`${nextTopic.code} movido para o final do ciclo.`);
  }

  async function handleQuickMaster(topicId: string, code: string) {
    await patchTopic(topicId, { reviewAction: "master" });
    notify(`${code} marcado como dominado.`);
  }

  const syllabusPct = metrics.syllabusCompletionPct;
  const displayAccuracy = metrics.recentAccuracy30d ?? metrics.overallAccuracy;

  return (
    <PageTransition className="space-y-9">
      {/* Page Title */}
      <PageHeader
        title={activeExam.name}
        subtitle={
          <>
            {activeExam.board}
            {daysToExam !== null && daysToExam >= 0
              ? ` • ${daysToExam} ${daysToExam === 1 ? "dia" : "dias"} para a prova`
              : ""}{" "}
            • {metrics.streak}{" "}
            {metrics.streak === 1 ? "dia seguido" : "dias seguidos"}
          </>
        }
      />

      {/* Highlighted KPI Boxes with Hover Accent */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover space-y-3">
          <div className="flex items-center justify-between text-[13px] font-medium text-[#556070]">
            <span>Horas na semana</span>
            <span className="tabular-nums font-semibold text-[#144A3C]">
              {metrics.weeklyGoalPct}%
            </span>
          </div>
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-[28px] font-bold tracking-[-0.02em] text-[#1F2937] leading-none">
              {formatHours(metrics.weekHours)}
            </span>
            <span className="text-[14px] text-[#8490A0]">
              / {settings.weeklyGoalHours}h
            </span>
          </div>
          <AnimatedProgressBar
            percent={metrics.weeklyGoalPct}
            heightClass="h-1.5"
          />
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover space-y-3">
          <div className="flex items-center justify-between text-[13px] font-medium text-[#556070]">
            <span>Acerto 30d ({activeExam.board})</span>
            <span className="tabular-nums text-xs text-[#8490A0]">
              Meta {settings.accuracyTarget}%
            </span>
          </div>
          <div className="flex items-baseline gap-2 tabular-nums flex-wrap">
            <span className="text-[28px] font-bold tracking-[-0.02em] text-[#1F2937] leading-none">
              {displayAccuracy !== null ? `${displayAccuracy}%` : "—"}
            </span>
            <span className="text-[13px] text-[#8490A0]">
              {metrics.recentQuestions30d > 0
                ? `${metrics.recentQuestions30d}q`
                : `${metrics.totalQuestions}q`}
              {metrics.overallAccuracy !== null &&
              metrics.totalQuestions > metrics.recentQuestions30d
                ? ` • Geral ${metrics.overallAccuracy}%`
                : ""}
            </span>
          </div>
          <AnimatedProgressBar
            percent={displayAccuracy ?? 0}
            colorClass={
              displayAccuracy !== null &&
              displayAccuracy >= settings.accuracyTarget
                ? "bg-[#2A7B65]"
                : "bg-[#B83B4E]"
            }
            heightClass="h-1.5"
          />
        </div>

        <Link
          href="/edital"
          className="p-5 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover space-y-3 block"
        >
          <div className="flex items-center justify-between text-[13px] font-medium text-[#556070]">
            <span>Edital concluído</span>
            <span className="tabular-nums text-xs text-[#8490A0]">
              {metrics.completedTopics}/{metrics.activeTopicsCount} aulas
            </span>
          </div>
          <div className="flex items-baseline gap-2 tabular-nums flex-wrap">
            <span className="text-[28px] font-bold tracking-[-0.02em] text-[#1F2937] leading-none">
              {syllabusPct}%
            </span>
            <span className="text-[13px] text-[#8490A0]">
              {formatHours(metrics.theoryHours)} teoria •{" "}
              {formatHours(metrics.practiceHours)} prática
            </span>
          </div>
          <AnimatedProgressBar
            percent={syllabusPct}
            colorClass="bg-[#556070]"
            heightClass="h-1.5"
          />
        </Link>

        <Link
          href="/revisoes"
          className={`p-5 rounded-2xl border space-y-3 block ${
            dueReviews.length > 0
              ? "bg-[#EDF7F3] border-[#C5E2D7] card-hover-accent"
              : "bg-white border-[#E2E6EE] surface-elevated card-hover"
          }`}
        >
          <div className="flex items-center justify-between text-[13px] font-medium text-[#556070]">
            <span className={dueReviews.length > 0 ? "text-[#144A3C]" : undefined}>
              Revisões hoje
            </span>
            <span className="tabular-nums text-xs text-[#6E7789]">
              {reviews.mastered.length}{" "}
              {reviews.mastered.length === 1 ? "dominada" : "dominadas"}
            </span>
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[28px] font-bold tracking-[-0.02em] text-[#164E3F] leading-none">
              {dueReviews.length}
            </span>
            <span className="text-[13.5px] text-[#556070]">
              +{reviews.next7Days.length} próx. 7d
            </span>
          </div>
          <div className="text-xs font-semibold text-[#144A3C]">
            {dueReviews.length > 0 ? "Abrir fila de revisão →" : "Tudo em dia →"}
          </div>
        </Link>
      </div>

      {/* Focus Area: Next in Cycle + Today's Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Next in Cycle */}
        <section className="lg:col-span-7 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#2B3445]">
              Próximo no ciclo • Volta {cycleState.roundNumber}
            </h2>
            <Link
              href="/ciclo"
              className="text-[13.5px] font-medium text-[#556070] hover:text-[#164E3F] inline-flex items-center gap-1"
            >
              Ver roda ({cycleState.completedCount}/{cycleState.totalCount}){" "}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {nextTopic ? (
            <div className="p-7 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover space-y-5">
              {/* Compact round progress dots */}
              <div className="flex items-center justify-between gap-2 text-[13.5px] text-[#556070]">
                <span>
                  <strong className="text-[#144A3C]">{nextTopic.code}</strong>{" "}
                  • {nextTopic.discipline}
                </span>
                <div className="flex items-center gap-1.5" title={`Volta ${cycleState.roundNumber}`}>
                  {cycleState.blocks.map((b) => (
                    <span
                      key={b.discipline}
                      className={`h-2 rounded-full transition-all ${
                        b.completedInRound
                          ? "w-2 bg-[#164E3F]"
                          : b.discipline === cycleState.activeBlock?.discipline
                          ? "w-5 bg-[#2A7B65]"
                          : "w-2 bg-[#DCE0E8]"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => openTopicDrawer(nextTopic.id)}
                  className="text-left text-[20px] font-bold text-[#1F2937] hover:text-[#164E3F] transition-colors cursor-pointer leading-snug"
                >
                  {nextTopic.title}
                </button>

                {nextTopic.strategyNotes && (
                  <p className="text-[14.5px] text-[#5E687B] leading-relaxed line-clamp-2 max-w-[68ch]">
                    {nextTopic.strategyNotes}
                  </p>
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
                trackClass="bg-[#E5E8EE]"
                heightClass="h-2"
              />

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <TactileButton
                  variant="primary"
                  size="md"
                  onClick={() => openLogModal({ topicId: nextTopic.id })}
                >
                  <Plus className="w-4 h-4" />
                  Registrar ({formatMinutes(settings.defaultBlockMinutes)})
                </TactileButton>
                <TactileButton
                  variant="secondary"
                  size="md"
                  onClick={handleSkipNext}
                >
                  <SkipForward className="w-4 h-4" />
                  Pular
                </TactileButton>
                <TactileButton
                  variant="ghost"
                  size="md"
                  onClick={() => openTopicDrawer(nextTopic.id)}
                  className="ml-auto"
                >
                  Detalhes
                </TactileButton>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-[#F6F7F9] text-[15px] text-[#5E687B]">
              Todos os assuntos desta onda foram concluídos.
            </div>
          )}
        </section>

        {/* Reviews Today */}
        <section className="lg:col-span-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#2B3445]">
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
                Ao registrar um estudo, a revisão de 24h aparece aqui automaticamente.
              </p>
              {reviews.next7Days.length > 0 && (
                <div className="pt-2 text-[13.5px] text-[#6E7789] tabular-nums">
                  Próxima: <strong className="text-[#2B3445]">{reviews.next7Days[0].code}</strong> em{" "}
                  {formatShortDateBR(reviews.next7Days[0].nextReviewAt!)}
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
                    className="px-4 py-3.5 rounded-xl bg-[#F6F7F9] border border-transparent surface-interactive flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[13px]">
                        <span className="font-semibold text-[#144A3C]">
                          {t.code}
                        </span>
                        <ReviewStageBadge stage={t.reviewStage} />
                        {delta < 0 && (
                          <span className="text-xs font-medium text-[#B83B4E]">
                            {Math.abs(delta)}d atrás
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => openTopicDrawer(t.id)}
                        className="text-[15px] font-medium text-[#1F2937] hover:text-[#164E3F] truncate block max-w-full text-left mt-0.5 cursor-pointer"
                      >
                        {t.title}
                      </button>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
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
                        title="Marcar como dominado"
                        onClick={() => handleQuickMaster(t.id, t.code)}
                        className="p-2 rounded-lg text-[#8C95A6] hover:text-[#2F7A5E] hover:bg-[#EEF8F4] cursor-pointer"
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

      {/* Progressive Disclosure Analytics */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-[16px] font-bold text-[#2B3445]">
            Acompanhamento
          </h2>
          <SegmentedControl
            layoutId="dashboard-analytics-tab"
            value={analyticsTab}
            onChange={setAnalyticsTab}
            options={[
              { value: "rhythm", label: "Ritmo (7 dias)" },
              { value: "accuracy", label: "Acerto por disciplina" },
              { value: "waves", label: "Progresso por onda" },
            ]}
          />
        </div>

        {analyticsTab === "rhythm" && (
          <div className="p-5 rounded-2xl border border-[#E5E8EE] bg-white card-hover">
            <div className="flex items-center justify-between text-xs text-[#6E7789] mb-4">
              <span>Horas líquidas por dia</span>
              <span className="tabular-nums">
                Média por dia ativo: {formatMinutes(metrics.avgMinutesPerActiveDay)}
              </span>
            </div>
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metrics.last7Days}
                  margin={{ top: 6, right: 8, left: -24, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#F1F3F7"
                  />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fontSize: 12, fill: "#6E7789" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#8C95A6" }}
                    axisLine={false}
                    tickLine={false}
                    unit="h"
                  />
                  <Tooltip
                    cursor={{ fill: "#F6F7F9" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload;
                      return (
                        <div className="bg-white border border-[#ECEEF2] rounded-xl px-3 py-2 shadow-sm text-xs space-y-0.5">
                          <div className="font-semibold text-[#2B3445]">
                            {row.dayLabel}, {row.shortDate}
                          </div>
                          <div className="text-[#144A3C] font-medium tabular-nums">
                            {row.hours}h • {row.questions} questões
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="hours" radius={[6, 6, 2, 2]} maxBarSize={28}>
                    {metrics.last7Days.map((entry) => (
                      <Cell
                        key={entry.dateKey}
                        fill={
                          entry.dateKey === todayKey
                            ? "#164E3F"
                            : entry.hours > 0
                            ? "#8AC4B2"
                            : "#EFF2F5"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {analyticsTab === "accuracy" && (
          <div className="p-5 rounded-2xl border border-[#E5E8EE] bg-white card-hover">
            {disciplineChartData.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm font-semibold text-[#2B3445]">
                  Nenhuma questão registrada ainda
                </p>
                <p className="text-xs text-[#6E7789] max-w-sm mx-auto">
                  Ao lançar questões feitas e acertos em uma sessão, o comparativo por disciplina aparece aqui.
                </p>
                <div className="pt-2">
                  <TactileButton
                    variant="soft"
                    size="xs"
                    onClick={() => openLogModal({ sessionType: "questoes" })}
                  >
                    Registrar questões
                  </TactileButton>
                </div>
              </div>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={disciplineChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="#F1F3F7"
                    />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fontSize: 11, fill: "#8C95A6" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortLabel"
                      width={130}
                      tick={{ fontSize: 12, fill: "#5E687B" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <ReferenceLine
                      x={settings.accuracyTarget}
                      stroke="#164E3F"
                      strokeDasharray="3 3"
                    />
                    <Tooltip
                      cursor={{ fill: "#F6F7F9" }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-white border border-[#ECEEF2] rounded-xl px-3 py-2 shadow-sm text-xs space-y-0.5">
                            <div className="font-semibold text-[#1F2937]">
                              {d.discipline}
                            </div>
                            {d.recentAccuracy30d !== null && (
                              <div className="text-[#144A3C] font-medium tabular-nums">
                                30d: {d.recentAccuracy30d}% ({d.recentCorrect30d}/{d.recentQuestions30d})
                              </div>
                            )}
                            {d.historicalAccuracy !== null && (
                              <div className="text-[#556070] tabular-nums">
                                Geral: {d.historicalAccuracy}% ({d.questionsCorrect}/{d.questionsDone})
                              </div>
                            )}
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="accuracy" radius={[0, 6, 6, 0]} maxBarSize={18}>
                      {disciplineChartData.map((entry) => (
                        <Cell
                          key={entry.discipline}
                          fill={entry.belowTarget ? "#C85263" : "#2A7B65"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {analyticsTab === "waves" && (
          <div className="space-y-2.5">
            {metrics.waveProgress.map((w) => (
              <div
                key={w.wave}
                className="px-4 py-3.5 rounded-xl bg-[#F6F7F9] border border-transparent surface-interactive flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-[#2B3445]">
                      {w.wave}
                    </span>
                    <span className="text-xs text-[#6E7789] tabular-nums">
                      {w.progressPct}% concluído
                    </span>
                  </div>
                  <AnimatedProgressBar
                    percent={w.progressPct}
                    trackClass="bg-[#E5E8EE]"
                    heightClass="h-1"
                  />
                </div>
                <div className="flex items-center gap-3 text-xs text-[#6E7789] tabular-nums shrink-0">
                  <span>
                    {formatHours(w.studiedHours)} / {formatHours(w.estimatedHours)}
                  </span>
                  {w.questionsDone > 0 && (
                    <AccuracyPill
                      done={w.questionsDone}
                      correct={Math.round(((w.accuracy ?? 0) / 100) * w.questionsDone)}
                      target={settings.accuracyTarget}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </PageTransition>
  );
}
