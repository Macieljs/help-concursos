"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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
import { ERROR_CAUSE_LABELS, ErrorCause } from "@/lib/types";
import {
  formatHours,
  formatMinutes,
  getDashboardMetrics,
  groupReviews,
  toDateKey,
} from "@/lib/study-engine";
import { AccuracyPill } from "../ui/Badges";
import {
  AnimatedProgressBar,
  PageHeader,
  PageTransition,
  SegmentedControl,
  TactileButton,
} from "../ui/MotionPrimitives";

type AnalyticsTab = "rhythm" | "accuracy" | "waves";

export function PerformanceView() {
  const { activeExam, topics, sessions, settings, errorNotes, openLogModal } =
    useStudy();

  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>("rhythm");
  const [isCompact, setIsCompact] = useState(false);
  const todayKey = toDateKey();

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsCompact(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const metrics = useMemo(
    () => getDashboardMetrics(topics, sessions, settings, todayKey),
    [topics, sessions, settings, todayKey]
  );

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

  const errorCauseBreakdown = useMemo(() => {
    const counts = new Map<ErrorCause, number>();
    for (const note of errorNotes) {
      if (note.resolved) continue;
      counts.set(note.cause, (counts.get(note.cause) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([cause, count]) => ({
        cause,
        label: ERROR_CAUSE_LABELS[cause],
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [errorNotes]);

  const syllabusPct = metrics.syllabusCompletionPct;
  const displayAccuracy = metrics.recentAccuracy30d ?? metrics.overallAccuracy;

  return (
    <PageTransition className="space-y-9">
      <PageHeader
        title="Meu desempenho"
        subtitle={`${activeExam.name} (${activeExam.board}) — ${metrics.streak} ${
          metrics.streak === 1 ? "dia seguido" : "dias seguidos"
        }, ${formatHours(metrics.totalHours)} acumuladas`}
        actions={
          <Link href="/">
            <TactileButton variant="secondary" size="sm">
              <ArrowLeft className="w-4 h-4" />
              Voltar ao foco
            </TactileButton>
          </Link>
        }
      />

      {/* Detailed KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover space-y-2.5 sm:space-y-3">
          <div className="flex items-center justify-between gap-1 text-[12px] sm:text-[13px] font-semibold text-[#4B5563]">
            <span className="truncate">Horas na semana</span>
            <span className="font-mono tabular-nums text-[11px] sm:text-xs font-semibold text-[#144A3C] shrink-0">
              {metrics.weeklyGoalPct}%
            </span>
          </div>
          <div className="flex items-baseline gap-1.5 tabular-nums flex-wrap">
            <span className="text-[22px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#0F1419] leading-none">
              {formatHours(metrics.weekHours)}
            </span>
            <span className="font-mono text-[12px] sm:text-[13px] text-[#6B7280]">
              / {settings.weeklyGoalHours}h
            </span>
          </div>
          <AnimatedProgressBar
            percent={metrics.weeklyGoalPct}
            heightClass="h-1.5"
          />
        </div>

        <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover space-y-2.5 sm:space-y-3">
          <div className="flex items-center justify-between gap-1 text-[12px] sm:text-[13px] font-semibold text-[#4B5563]">
            <span className="truncate">Acerto 30d</span>
            <span className="font-mono tabular-nums text-[11px] sm:text-xs text-[#6B7280] shrink-0">
              Meta {settings.accuracyTarget}%
            </span>
          </div>
          <div className="flex items-baseline gap-1.5 sm:gap-2 tabular-nums flex-wrap">
            <span className="text-[22px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#0F1419] leading-none">
              {displayAccuracy !== null ? `${displayAccuracy}%` : "—"}
            </span>
            <span className="font-mono text-[11.5px] sm:text-[12.5px] text-[#6B7280]">
              {metrics.recentQuestions30d > 0
                ? `${metrics.recentQuestions30d}q`
                : `${metrics.totalQuestions}q`}
              {metrics.overallAccuracy !== null &&
              metrics.totalQuestions > metrics.recentQuestions30d
                ? ` / Geral ${metrics.overallAccuracy}%`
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
          className="p-3.5 sm:p-5 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover space-y-2.5 sm:space-y-3 block"
        >
          <div className="flex items-center justify-between gap-1 text-[12px] sm:text-[13px] font-semibold text-[#4B5563]">
            <span className="truncate">Edital concluído</span>
            <span className="font-mono tabular-nums text-[11px] sm:text-xs text-[#6B7280] shrink-0">
              {metrics.completedTopics}/{metrics.activeTopicsCount}
            </span>
          </div>
          <div className="flex items-baseline gap-1.5 sm:gap-2 tabular-nums flex-wrap">
            <span className="text-[22px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#0F1419] leading-none">
              {syllabusPct}%
            </span>
            <span className="font-mono text-[11px] sm:text-[12px] text-[#6B7280]">
              {formatHours(metrics.theoryHours)} teo /{" "}
              {formatHours(metrics.practiceHours)} prát
            </span>
          </div>
          <AnimatedProgressBar
            percent={syllabusPct}
            colorClass="bg-[#0F1419]"
            heightClass="h-1.5"
          />
        </Link>

        <Link
          href="/revisoes"
          className={`p-3.5 sm:p-5 rounded-2xl border space-y-2.5 sm:space-y-3 block ${
            dueReviews.length > 0
              ? "bg-[#EDF7F3] border-[#C5E2D7] card-hover-accent"
              : "bg-white border-[#E2E6EE] surface-elevated card-hover"
          }`}
        >
          <div className="flex items-center justify-between gap-1 text-[12px] sm:text-[13px] font-semibold text-[#4B5563]">
            <span className={dueReviews.length > 0 ? "text-[#144A3C] truncate" : "truncate"}>
              Revisões hoje
            </span>
            <span className="font-mono tabular-nums text-[11px] sm:text-xs text-[#4B5563] shrink-0">
              {reviews.mastered.length} dom.
            </span>
          </div>
          <div className="flex items-baseline gap-1.5 sm:gap-2 tabular-nums flex-wrap">
            <span className="text-[22px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#164E3F] leading-none">
              {dueReviews.length}
            </span>
            <span className="font-mono text-[11.5px] sm:text-[12.5px] text-[#356355]">
              +{reviews.next7Days.length} próx. 7d
            </span>
          </div>
          <div className="text-[11.5px] sm:text-xs font-bold text-[#144A3C]">
            {dueReviews.length > 0 ? "Abrir revisão →" : "Tudo em dia →"}
          </div>
        </Link>
      </div>

      {/* Charts & Breakdown */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#0F1419]">
            Evolução e indicadores
          </h2>
          <SegmentedControl
            layoutId="performance-analytics-tab"
            value={analyticsTab}
            onChange={setAnalyticsTab}
            options={[
              { value: "rhythm", label: "Ritmo (7d)" },
              { value: "accuracy", label: "Disciplinas" },
              { value: "waves", label: "Ondas" },
            ]}
          />
        </div>

        {analyticsTab === "rhythm" && (
          <div className="p-4 sm:p-5 rounded-2xl border border-[#E5E8EE] bg-white card-hover">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[#6E7789] mb-4">
              <span>Horas líquidas por dia</span>
              <span className="font-mono tabular-nums">
                Média/dia ativo: {formatMinutes(metrics.avgMinutesPerActiveDay)}
              </span>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metrics.last7Days}
                  margin={{ top: 6, right: 8, left: -24, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--chart-grid)"
                  />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fontSize: 12, fill: "var(--chart-axis)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--chart-axis-muted)" }}
                    axisLine={false}
                    tickLine={false}
                    unit="h"
                  />
                  <Tooltip
                    cursor={{ fill: "var(--chart-cursor)" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload;
                      return (
                        <div className="bg-white border border-[#ECEEF2] rounded-xl px-3 py-2 shadow-sm text-xs space-y-0.5">
                          <div className="font-semibold text-[#2B3445]">
                            {row.dayLabel}, {row.shortDate}
                          </div>
                          <div className="text-[#144A3C] font-medium tabular-nums">
                            {row.hours}h, {row.questions} questões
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
                            ? "var(--chart-bar-today)"
                            : entry.hours > 0
                            ? "var(--chart-bar-active)"
                            : "var(--chart-bar-empty)"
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
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={disciplineChartData}
                    layout="vertical"
                    margin={{ top: 4, right: isCompact ? 10 : 16, left: isCompact ? 0 : 8, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="var(--chart-grid)"
                    />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fontSize: 11, fill: "var(--chart-axis-muted)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortLabel"
                      width={isCompact ? 92 : 130}
                      tick={{ fontSize: isCompact ? 11 : 12, fill: "var(--chart-axis)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <ReferenceLine
                      x={settings.accuracyTarget}
                      stroke="var(--chart-ref)"
                      strokeDasharray="3 3"
                    />
                    <Tooltip
                      cursor={{ fill: "var(--chart-cursor)" }}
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
                          fill={
                            entry.belowTarget
                              ? "var(--chart-bar-danger)"
                              : "var(--chart-bar-ok)"
                          }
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
                    <span className="font-mono text-xs text-[#6E7789] tabular-nums">
                      {w.finishedCount}/{w.totalCount} aulas ({w.progressPct}%)
                    </span>
                  </div>
                  <AnimatedProgressBar
                    percent={w.progressPct}
                    trackClass="bg-[#E5E8EE]"
                    heightClass="h-1.5"
                  />
                </div>
                <div className="flex items-center gap-3 font-mono text-xs text-[#6E7789] tabular-nums shrink-0">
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

      {/* Error Pattern Insight */}
      {errorCauseBreakdown.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#0F1419]">
              Principais causas de erro em aberto
            </h2>
            <Link
              href="/erros"
              className="text-[13.5px] font-medium text-[#556070] hover:text-[#164E3F]"
            >
              Abrir caderno →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {errorCauseBreakdown.map((item) => (
              <Link
                key={item.cause}
                href="/erros"
                className="p-4 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover flex items-center justify-between gap-2"
              >
                <span className="text-[13.5px] font-medium text-[#4B5563] truncate">
                  {item.label}
                </span>
                <span className="font-mono text-[18px] font-extrabold text-[#0F1419] tabular-nums">
                  {item.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </PageTransition>
  );
}
