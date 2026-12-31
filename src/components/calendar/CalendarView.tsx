"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "../StudyProvider";
import {
  addDays,
  buildDisciplineCycle,
  formatHours,
  formatMinutes,
  formatShortDateBR,
  getAccuracy,
  getWeekStart,
  parseDateKey,
  toDateKey,
} from "@/lib/study-engine";
import {
  PageHeader,
  PageTransition,
  SegmentedControl,
  TactileButton,
} from "../ui/MotionPrimitives";
import { ReviewStageBadge, SessionTypeBadge } from "../ui/Badges";

type CalendarMode = "week" | "month";

const WEEKDAY_NAMES = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export function CalendarView() {
  const {
    topics,
    sessions,
    settings,
    openLogModal,
    openEditSessionModal,
    openTopicDrawer,
    removeSession,
  } = useStudy();

  const todayKey = toDateKey();
  const [mode, setMode] = useState<CalendarMode>("week");
  const [anchorDate, setAnchorDate] = useState<string>(todayKey);
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);

  const topicMap = useMemo(
    () => new Map(topics.map((t) => [t.id, t])),
    [topics]
  );

  const sessionsByDay = useMemo(() => {
    const map = new Map<string, typeof sessions>();
    for (const s of sessions) {
      const list = map.get(s.studyDate) ?? [];
      list.push(s);
      map.set(s.studyDate, list);
    }
    return map;
  }, [sessions]);

  const reviewsByDay = useMemo(() => {
    const map = new Map<string, typeof topics>();
    for (const t of topics) {
      if (t.status === "Descartada" || t.status === "Dominada" || !t.nextReviewAt)
        continue;
      const list = map.get(t.nextReviewAt) ?? [];
      list.push(t);
      map.set(t.nextReviewAt, list);
    }
    return map;
  }, [topics]);

  const cycleQueue = useMemo(
    () => buildDisciplineCycle(topics, sessions, settings).blocks.map((b) => b.topic),
    [topics, settings, sessions]
  );

  const weekStart = getWeekStart(anchorDate);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const currentWeekStart = getWeekStart(todayKey);
  const currentWeekEnd = addDays(currentWeekStart, 6);
  const currentWeekMinutes = useMemo(() => {
    return sessions
      .filter(
        (s) => s.studyDate >= currentWeekStart && s.studyDate <= currentWeekEnd
      )
      .reduce((acc, s) => acc + s.durationMinutes, 0);
  }, [sessions, currentWeekStart, currentWeekEnd]);

  const remainingDaysInWeek = useMemo(() => {
    let count = 0;
    for (let i = 0; i < 7; i++) {
      if (addDays(currentWeekStart, i) >= todayKey) count++;
    }
    return Math.max(1, count);
  }, [currentWeekStart, todayKey]);

  const remainingGoalHours = Math.max(
    0,
    settings.weeklyGoalHours - currentWeekMinutes / 60
  );
  const dynamicDailySuggestionHours =
    Math.round((remainingGoalHours / remainingDaysInWeek) * 10) / 10;

  const monthGridDays = useMemo(() => {
    const anchor = parseDateKey(anchorDate);
    const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1, 12);
    const gridStart = getWeekStart(toDateKey(firstOfMonth));
    return Array.from({ length: 42 }, (_, i) => {
      const dateKey = addDays(gridStart, i);
      const d = parseDateKey(dateKey);
      return {
        dateKey,
        dayNumber: d.getDate(),
        inCurrentMonth: d.getMonth() === anchor.getMonth(),
      };
    });
  }, [anchorDate]);

  const headerTitle = useMemo(() => {
    if (mode === "week") {
      return `${formatShortDateBR(weekStart)} – ${formatShortDateBR(
        addDays(weekStart, 6)
      )}`;
    }
    const d = parseDateKey(anchorDate);
    const str = d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    return str.charAt(0).toUpperCase() + str.slice(1);
  }, [mode, weekStart, anchorDate]);

  function shiftPeriod(dir: -1 | 1) {
    if (mode === "week") {
      const nextAnchor = addDays(anchorDate, dir * 7);
      setAnchorDate(nextAnchor);
      setSelectedDay(nextAnchor);
    } else {
      const d = parseDateKey(anchorDate);
      d.setMonth(d.getMonth() + dir);
      const nextAnchor = toDateKey(d);
      setAnchorDate(nextAnchor);
      setSelectedDay(nextAnchor);
    }
  }

  const selectedDaySessions = sessionsByDay.get(selectedDay) ?? [];
  const selectedDayReviews = reviewsByDay.get(selectedDay) ?? [];
  const selectedDayMinutes = selectedDaySessions.reduce(
    (a, s) => a + s.durationMinutes,
    0
  );
  const selectedDayIndex = weekDays.indexOf(selectedDay);
  const selectedDayProjectedTopic =
    selectedDay > todayKey &&
    remainingGoalHours > 0 &&
    cycleQueue.length > 0
      ? cycleQueue[
          (selectedDayIndex >= 0 ? selectedDayIndex : 0) % cycleQueue.length
        ]
      : null;

  return (
    <PageTransition className="space-y-7">
      {/* Separated Header Band */}
      <PageHeader
        title="Calendário"
        subtitle={
          remainingGoalHours > 0
            ? `Faltam ${formatHours(remainingGoalHours)} na semana (~${formatHours(
                dynamicDailySuggestionHours
              )}/dia nos próximos ${remainingDaysInWeek}d)`
            : "Meta semanal concluída."
        }
        actions={
          <>
            <SegmentedControl
              layoutId="calendar-mode-toggle"
              value={mode}
              onChange={setMode}
              options={[
                { value: "week", label: "Semanal" },
                { value: "month", label: "Mensal" },
              ]}
            />
            <TactileButton
              variant="primary"
              size="md"
              onClick={() => openLogModal({ studyDate: selectedDay })}
            >
              <Plus className="w-4 h-4" />
              Registrar
            </TactileButton>
          </>
        }
      />

      {/* Period Navigation */}
      <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2.5 sm:gap-3">
        <div className="inline-flex items-center rounded-xl bg-[#F6F7F9] p-1">
          <button
            type="button"
            onClick={() => shiftPeriod(-1)}
            aria-label="Anterior"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#5E687B] hover:bg-white cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAnchorDate(todayKey);
              setSelectedDay(todayKey);
            }}
            className="px-3 h-9 text-[13.5px] font-medium text-[#2B3445] hover:bg-white rounded-lg cursor-pointer"
          >
            Hoje
          </button>
          <button
            type="button"
            onClick={() => shiftPeriod(1)}
            aria-label="Próximo"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#5E687B] hover:bg-white cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <h2 className="text-[15.5px] sm:text-[17px] font-bold text-[#2B3445]">
          {headerTitle}
        </h2>
      </div>

      {mode === "week" ? (
        <>
          {/* Mobile Weekly Strip + Focused Day Panel (< md) */}
          <div className="md:hidden space-y-4">
            <div className="grid grid-cols-7 gap-1 p-1.5 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2]">
              {weekDays.map((dateKey, idx) => {
                const d = parseDateKey(dateKey);
                const isToday = dateKey === todayKey;
                const isSelected = dateKey === selectedDay;
                const hasSessions = (sessionsByDay.get(dateKey)?.length ?? 0) > 0;
                const hasReviews = (reviewsByDay.get(dateKey)?.length ?? 0) > 0;

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => setSelectedDay(dateKey)}
                    aria-pressed={isSelected}
                    className={clsx(
                      "min-h-[60px] py-2 px-1 rounded-xl flex flex-col items-center justify-between transition-colors cursor-pointer",
                      isSelected
                        ? "bg-[#164E3F] text-white shadow-[0_2px_8px_rgba(22,78,63,0.22)]"
                        : isToday
                        ? "bg-[#EDF7F3] text-[#144A3C] border border-[#B4D9CC]"
                        : "bg-transparent text-[#2B3445] active:bg-white"
                    )}
                  >
                    <span
                      className={clsx(
                        "text-[10.5px] font-medium",
                        isSelected ? "text-[#C8E4DA]" : "text-[#6E7789]"
                      )}
                    >
                      {WEEKDAY_NAMES[idx]}
                    </span>
                    <span className="text-[14px] font-bold tabular-nums leading-none">
                      {d.getDate()}
                    </span>
                    <span className="flex items-center gap-0.5 h-1.5">
                      {hasSessions && (
                        <span
                          className={clsx(
                            "w-1.5 h-1.5 rounded-full",
                            isSelected ? "bg-[#6EE7B7]" : "bg-[#164E3F]"
                          )}
                        />
                      )}
                      {hasReviews && (
                        <span
                          className={clsx(
                            "w-1.5 h-1.5 rounded-full",
                            isSelected ? "bg-white" : "bg-[#2A7B65]"
                          )}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-4 rounded-2xl bg-white border border-[#E5E8EE] surface-elevated space-y-3.5">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#ECEEF2]">
                <div>
                  <h3 className="text-[15px] font-bold text-[#0F1419] flex items-center gap-2">
                    <span>{formatShortDateBR(selectedDay)}</span>
                    {selectedDay === todayKey && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#EDF7F3] text-[#144A3C]">
                        Hoje
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-[#6E7789] tabular-nums mt-0.5">
                    {formatMinutes(selectedDayMinutes)} estudados
                  </p>
                </div>
                <TactileButton
                  variant="soft"
                  size="sm"
                  onClick={() => openLogModal({ studyDate: selectedDay })}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Registrar
                </TactileButton>
              </div>

              <div className="space-y-2">
                {selectedDaySessions.map((s) => {
                  const topic = topicMap.get(s.topicId);
                  return (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-[#F6F7F9] flex items-start justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap text-xs">
                          <button
                            type="button"
                            onClick={() => topic && openTopicDrawer(topic.id)}
                            className="font-mono font-semibold text-[#144A3C] hover:underline cursor-pointer"
                          >
                            {topic?.code ?? "—"}
                          </button>
                          <SessionTypeBadge type={s.sessionType} />
                          <span className="tabular-nums text-[#6E7789]">
                            {formatMinutes(s.durationMinutes)}
                          </span>
                        </div>
                        <div className="text-[13.5px] font-medium text-[#2B3445] break-words">
                          {topic?.title}
                        </div>
                        {s.questionsDone > 0 && (
                          <div className="text-[11.5px] font-mono tabular-nums text-[#5E687B]">
                            {s.questionsCorrect}/{s.questionsDone} (
                            {getAccuracy(s.questionsDone, s.questionsCorrect)}%)
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditSessionModal(s)}
                          aria-label="Editar sessão"
                          title="Editar sessão"
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-[#8C95A6] hover:text-[#164E3F] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSession(s.id)}
                          aria-label="Remover sessão"
                          title="Remover sessão"
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-[#8C95A6] hover:text-[#9F3D52] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {selectedDayReviews.map((t) => (
                  <div
                    key={`mrev-${t.id}`}
                    className="p-3 rounded-xl bg-[#EDF7F3] border border-[#C5E2D7] flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#144A3C]">
                          <RotateCcw className="w-3 h-3" />
                          {t.code}
                        </span>
                        <ReviewStageBadge stage={t.reviewStage} />
                      </div>
                      <div className="text-[13.5px] font-medium text-[#2B3445] truncate">
                        {t.title}
                      </div>
                    </div>
                    <TactileButton
                      variant="primary"
                      size="xs"
                      onClick={() =>
                        openLogModal({
                          topicId: t.id,
                          studyDate: selectedDay,
                          sessionType: "revisao",
                        })
                      }
                    >
                      Revisar
                    </TactileButton>
                  </div>
                ))}

                {selectedDaySessions.length === 0 &&
                  selectedDayReviews.length === 0 && (
                    selectedDayProjectedTopic ? (
                      <div className="p-3 rounded-xl border border-dashed border-[#DCE2EA] space-y-1">
                        <div className="text-xs font-medium text-[#6E7789]">
                          Sugestão do ciclo (~{formatHours(dynamicDailySuggestionHours)})
                        </div>
                        <div className="text-[13.5px] font-semibold text-[#2B3445]">
                          {selectedDayProjectedTopic.code} —{" "}
                          {selectedDayProjectedTopic.title}
                        </div>
                      </div>
                    ) : (
                      <p className="text-[13px] text-[#8C95A6] py-2">
                        Nenhum estudo ou revisão registrada neste dia.
                      </p>
                    )
                  )}
              </div>
            </div>
          </div>

          {/* Desktop 7-Column Weekly Grid (md+) */}
          <div className="hidden md:grid md:grid-cols-7 gap-2.5">
          {weekDays.map((dateKey, idx) => {
            const d = parseDateKey(dateKey);
            const isToday = dateKey === todayKey;
            const daySessions = sessionsByDay.get(dateKey) ?? [];
            const dayReviews = reviewsByDay.get(dateKey) ?? [];
            const dayMinutes = daySessions.reduce(
              (a, s) => a + s.durationMinutes,
              0
            );
            const isFuture = dateKey > todayKey;
            const projectedTopic =
              isFuture && remainingGoalHours > 0 && cycleQueue.length > 0
                ? cycleQueue[idx % cycleQueue.length]
                : null;

            return (
              <div
                key={dateKey}
                onClick={() => setSelectedDay(dateKey)}
                className={clsx(
                  "rounded-2xl border p-3 min-h-[240px] flex flex-col justify-between cursor-pointer",
                  isToday
                    ? "bg-white border-[#B4D9CC] card-hover-accent"
                    : "bg-white border-[#E5E8EE] card-hover"
                )}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-[#F1F3F7]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-[#6E7789]">
                        {WEEKDAY_NAMES[idx]}
                      </span>
                      <span
                        className={clsx(
                          "w-6 h-6 rounded-full text-xs font-semibold tabular-nums flex items-center justify-center",
                          isToday
                            ? "bg-[#164E3F] text-white"
                            : "text-[#1F2937]"
                        )}
                      >
                        {d.getDate()}
                      </span>
                    </div>
                    {dayMinutes > 0 && (
                      <span className="text-[11px] font-semibold tabular-nums text-[#144A3C]">
                        {formatMinutes(dayMinutes)}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {daySessions.map((s) => {
                      const topic = topicMap.get(s.topicId);
                      return (
                        <div
                          key={s.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (topic) openTopicDrawer(topic.id);
                          }}
                          className="group p-2 rounded-xl bg-[#F6F7F9] hover:bg-[#EFF2F5] space-y-0.5 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-1 text-[11px]">
                            <span className="font-mono font-semibold text-[#2B3445] truncate">
                              {topic?.code ?? "—"}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="font-mono tabular-nums text-[#6E7789]">
                                {formatMinutes(s.durationMinutes)}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditSessionModal(s);
                                }}
                                aria-label="Editar sessão"
                                title="Editar sessão"
                                className="p-0.5 rounded text-[#8C95A6] hover:text-[#164E3F] opacity-70 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          <div className="text-[11px] text-[#5E687B] line-clamp-2">
                            {topic?.title}
                          </div>
                        </div>
                      );
                    })}

                    {dayReviews.map((t) => (
                      <div
                        key={`rev-${t.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openLogModal({
                            topicId: t.id,
                            studyDate: dateKey,
                            sessionType: "revisao",
                          });
                        }}
                        className="p-2 rounded-xl bg-[#EDF7F3] hover:bg-[#DEF0E9] space-y-0.5 transition-colors"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#144A3C]">
                            <RotateCcw className="w-2.5 h-2.5" />
                            {t.code}
                          </span>
                          <ReviewStageBadge stage={t.reviewStage} />
                        </div>
                        <div className="text-[11px] text-[#356355] line-clamp-1">
                          {t.title}
                        </div>
                      </div>
                    ))}

                    {daySessions.length === 0 &&
                      dayReviews.length === 0 &&
                      projectedTopic && (
                        <div className="p-2 rounded-xl border border-dashed border-[#E6E9EF] space-y-0.5 opacity-75">
                          <div className="text-[10px] text-[#8C95A6]">
                            Ciclo (~{formatHours(dynamicDailySuggestionHours)})
                          </div>
                          <div className="text-[11px] text-[#5E687B] line-clamp-1">
                            {projectedTopic.code} — {projectedTopic.title}
                          </div>
                        </div>
                      )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openLogModal({ studyDate: dateKey });
                  }}
                  className="mt-3 w-full py-1 rounded-lg text-[11px] font-medium text-[#8490A0] hover:text-[#144A3C] hover:bg-[#EDF7F3] transition-colors cursor-pointer"
                >
                  + Registrar
                </button>
              </div>
            );
          })}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
          <div className="lg:col-span-8 p-2.5 sm:p-4 rounded-2xl border border-[#ECEEF2] bg-white">
            <div className="grid grid-cols-7 mb-1.5 sm:mb-2">
              {WEEKDAY_NAMES.map((name) => (
                <div
                  key={name}
                  className="text-center text-[11px] sm:text-xs font-medium text-[#8C95A6] py-1"
                >
                  {name}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {monthGridDays.map((cell) => {
                const daySessions = sessionsByDay.get(cell.dateKey) ?? [];
                const dayReviews = reviewsByDay.get(cell.dateKey) ?? [];
                const mins = daySessions.reduce(
                  (a, s) => a + s.durationMinutes,
                  0
                );
                const isToday = cell.dateKey === todayKey;
                const isSelected = cell.dateKey === selectedDay;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => setSelectedDay(cell.dateKey)}
                    className={clsx(
                      "min-h-[50px] sm:min-h-[72px] p-1 sm:p-1.5 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer",
                      !cell.inCurrentMonth && "opacity-35",
                      isSelected
                        ? "border-[#164E3F] bg-[#EDF7F3]/60"
                        : "border-[#F1F3F7] bg-white hover:bg-[#F6F7F9]"
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={clsx(
                          "text-[11.5px] sm:text-xs font-semibold tabular-nums w-5 h-5 rounded-full flex items-center justify-center",
                          isToday
                            ? "bg-[#164E3F] text-white"
                            : "text-[#1F2937]"
                        )}
                      >
                        {cell.dayNumber}
                      </span>
                      {mins > 0 && (
                        <span className="hidden sm:inline text-[10px] font-semibold tabular-nums text-[#144A3C]">
                          {formatHours(mins / 60)}
                        </span>
                      )}
                    </div>

                    {/* Compact indicators on mobile (< sm) */}
                    <div className="sm:hidden flex items-center gap-1 mt-1 pl-0.5">
                      {daySessions.length > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#164E3F]" />
                      )}
                      {dayReviews.length > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2A7B65]" />
                      )}
                    </div>

                    {/* Full chips on sm+ */}
                    <div className="hidden sm:block space-y-0.5 w-full mt-1">
                      {daySessions.slice(0, 1).map((s) => (
                        <div
                          key={s.id}
                          className="text-[10px] truncate px-1.5 py-0.5 rounded bg-[#F2F4F7] text-[#1F2937]"
                        >
                          {topicMap.get(s.topicId)?.code ?? "Estudo"}
                        </div>
                      ))}
                      {dayReviews.length > 0 && (
                        <div className="text-[10px] truncate px-1.5 py-0.5 rounded bg-[#EDF7F3] text-[#144A3C]">
                          {dayReviews.length} rev.
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Day Details */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-[#F6F7F9] space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-bold text-[#2B3445]">
                  {formatShortDateBR(selectedDay)}
                </h3>
                <p className="text-xs text-[#6E7789] tabular-nums">
                  {formatMinutes(selectedDayMinutes)} estudados
                </p>
              </div>
              <TactileButton
                variant="soft"
                size="xs"
                onClick={() => openLogModal({ studyDate: selectedDay })}
              >
                <Plus className="w-3 h-3" /> Lançar
              </TactileButton>
            </div>

            <div className="space-y-2">
              {selectedDaySessions.length === 0 ? (
                <p className="text-xs text-[#8C95A6]">
                  Nenhum estudo lançado neste dia.
                </p>
              ) : (
                selectedDaySessions.map((s) => {
                  const topic = topicMap.get(s.topicId);
                  return (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-white flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs">
                          <button
                            type="button"
                            onClick={() => topic && openTopicDrawer(topic.id)}
                            className="font-semibold text-[#144A3C] hover:underline cursor-pointer"
                          >
                            {topic?.code}
                          </button>
                          <SessionTypeBadge type={s.sessionType} />
                          <span className="tabular-nums text-[#6E7789]">
                            {formatMinutes(s.durationMinutes)}
                          </span>
                        </div>
                        <div className="text-xs text-[#2B3445]">
                          {topic?.title}
                        </div>
                        {s.questionsDone > 0 && (
                          <div className="text-[11px] tabular-nums text-[#5E687B]">
                            {s.questionsCorrect}/{s.questionsDone} (
                            {getAccuracy(s.questionsDone, s.questionsCorrect)}%)
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditSessionModal(s)}
                          aria-label="Editar sessão"
                          title="Editar sessão"
                          className="p-1.5 rounded-lg text-[#8C95A6] hover:text-[#164E3F] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSession(s.id)}
                          aria-label="Remover sessão"
                          title="Remover sessão"
                          className="p-1.5 rounded-lg text-[#8C95A6] hover:text-[#9F3D52] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {selectedDayReviews.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-[#E5E8EE]">
                <div className="text-xs font-semibold text-[#5E687B]">
                  Revisões agendadas
                </div>
                {selectedDayReviews.map((t) => (
                  <div
                    key={t.id}
                    className="p-2.5 rounded-xl bg-[#EDF7F3] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#144A3C]">
                        {t.code}
                      </div>
                      <div className="text-xs text-[#2B3445] truncate">
                        {t.title}
                      </div>
                    </div>
                    <TactileButton
                      variant="primary"
                      size="xs"
                      onClick={() =>
                        openLogModal({
                          topicId: t.id,
                          studyDate: selectedDay,
                          sessionType: "revisao",
                        })
                      }
                    >
                      Revisar
                    </TactileButton>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </PageTransition>
  );
}
