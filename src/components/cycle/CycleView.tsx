"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus,
  SkipForward,
  ArrowUpToLine,
  SlidersHorizontal,
  Check,
  Bookmark,
} from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "../StudyProvider";
import {
  buildDisciplineCycle,
  CycleBlock,
  formatHours,
  formatMinutes,
  getExamWaves,
  shortenWave,
} from "@/lib/study-engine";
import {
  AnimatedProgressBar,
  EASE_CALM,
  PageHeader,
  PageTransition,
  SegmentedControl,
  TactileButton,
  TactileSwitch,
  TRANSITION_FAST,
} from "../ui/MotionPrimitives";
import { AccuracyPill } from "../ui/Badges";
import { CycleWheel } from "./CycleWheel";

export function CycleView() {
  const {
    activeExam,
    topics,
    sessions,
    settings,
    openLogModal,
    openTopicDrawer,
    patchTopic,
    saveSettings,
    notify,
  } = useStudy();

  const [showConfig, setShowConfig] = useState(false);
  const [focusedDiscipline, setFocusedDiscipline] = useState<string | null>(null);

  const { nonFixedWaves, hasFixed } = useMemo(() => getExamWaves(topics), [topics]);

  const waveTabs = useMemo(() => {
    const dynamic = nonFixedWaves.map((w) => ({
      value: w,
      label: shortenWave(w),
    }));
    if (dynamic.length === 0) {
      return [{ value: "Todas as Ondas", label: "Todos" }];
    }
    return [...dynamic, { value: "Todas as Ondas", label: "Todas" }];
  }, [nonFixedWaves]);

  const effectiveWave = waveTabs.some((t) => t.value === settings.activeWave)
    ? settings.activeWave
    : waveTabs[0]?.value ?? "Todas as Ondas";

  const cycle = useMemo(
    () => buildDisciplineCycle(topics, sessions, settings),
    [topics, sessions, settings]
  );

  // Keep focused block synced with activeBlock whenever round advances
  useEffect(() => {
    if (
      focusedDiscipline &&
      !cycle.blocks.some((b) => b.discipline === focusedDiscipline)
    ) {
      setFocusedDiscipline(null);
    }
  }, [cycle.blocks, focusedDiscipline]);

  const spotlightBlock: CycleBlock | null = useMemo(() => {
    if (focusedDiscipline) {
      const found = cycle.blocks.find((b) => b.discipline === focusedDiscipline);
      if (found) return found;
    }
    return cycle.activeBlock;
  }, [cycle, focusedDiscipline]);

  async function handleSkip(block: CycleBlock) {
    await patchTopic(block.topic.id, { cycleAction: "send-to-end" });
    setFocusedDiscipline(null);
    notify(`${block.shortDiscipline} movido para o final da volta.`);
  }

  async function handlePromote(block: CycleBlock) {
    await patchTopic(block.topic.id, { cycleAction: "promote-top" });
    setFocusedDiscipline(null);
    notify(`${block.shortDiscipline} priorizado como próximo da volta.`);
  }

  return (
    <PageTransition className="space-y-8">
      {/* Separated Header Band */}
      <PageHeader
        title="Ciclo de estudos"
        subtitle="Gira 1 bloco por disciplina — faça quantos blocos couberem no seu dia."
        actions={
          <TactileButton
            variant="secondary"
            size="md"
            onClick={() => setShowConfig((v) => !v)}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Metas
          </TactileButton>
        }
      />

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {waveTabs.length > 1 && (
          <SegmentedControl
            layoutId="cycle-wave-tabs"
            options={waveTabs}
            value={effectiveWave}
            onChange={(val) => {
              if (val === settings.activeWave) return;
              setFocusedDiscipline(null);
              saveSettings({ activeWave: val });
            }}
          />
        )}

        {hasFixed && (
          <TactileSwitch
            checked={settings.includeFixedSubjects}
            onChange={(next) => saveSettings({ includeFixedSubjects: next })}
            label="Intercalar matérias fixas"
          />
        )}
      </div>

      {/* Optional Goals */}
      <AnimatePresence>
        {showConfig && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={TRANSITION_FAST}
            className="p-5 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] grid grid-cols-1 sm:grid-cols-3 gap-4"
          >
            <div>
              <label className="text-[13px] font-semibold text-[#5E687B]">
                Meta semanal (h)
              </label>
              <input
                type="number"
                min={2}
                max={70}
                value={settings.weeklyGoalHours}
                onChange={(e) =>
                  saveSettings({
                    weeklyGoalHours: Math.max(1, Number(e.target.value) || 20),
                  })
                }
                className="mt-1.5 w-full px-3.5 py-2.5 text-[14px] tabular-nums bg-white border border-[#E2E6EE] rounded-xl focus:outline-none focus:border-[#164E3F]"
              />
            </div>
            <div>
              <label className="text-[13px] font-semibold text-[#5E687B]">
                Duração de cada bloco (min)
              </label>
              <input
                type="number"
                min={25}
                max={240}
                step={15}
                value={settings.defaultBlockMinutes}
                onChange={(e) =>
                  saveSettings({
                    defaultBlockMinutes: Math.max(
                      15,
                      Number(e.target.value) || 90
                    ),
                  })
                }
                className="mt-1.5 w-full px-3.5 py-2.5 text-[14px] tabular-nums bg-white border border-[#E2E6EE] rounded-xl focus:outline-none focus:border-[#164E3F]"
              />
            </div>
            <div>
              <label className="text-[13px] font-semibold text-[#5E687B]">
                Meta de acerto ({activeExam.board}) %
              </label>
              <input
                type="number"
                min={50}
                max={98}
                value={settings.accuracyTarget}
                onChange={(e) =>
                  saveSettings({
                    accuracyTarget: Math.max(50, Number(e.target.value) || 75),
                  })
                }
                className="mt-1.5 w-full px-3.5 py-2.5 text-[14px] tabular-nums bg-white border border-[#E2E6EE] rounded-xl focus:outline-none focus:border-[#164E3F]"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Cycle Stage: Interactive Wheel + Active Block Spotlight */}
      {spotlightBlock ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Cycle Wheel Panel */}
          <div className="lg:col-span-5 p-4 sm:p-6 rounded-2xl bg-white border border-[#E5E8EE] surface-elevated card-hover flex flex-col justify-center">
            <CycleWheel
              roundNumber={cycle.roundNumber}
              completedCount={cycle.completedCount}
              blocks={cycle.blocks}
              activeDiscipline={spotlightBlock.discipline}
              onSelectBlock={(block) => setFocusedDiscipline(block.discipline)}
            />
          </div>

          {/* Spotlight Block Card with smooth transition */}
          <div className="lg:col-span-7 flex">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${spotlightBlock.discipline}-${spotlightBlock.topic.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: EASE_CALM }}
                className="w-full p-5 sm:p-7 rounded-2xl bg-[#164E3F] border border-[#0F3D31] shadow-[0_14px_34px_rgba(22,78,63,0.18)] flex flex-col justify-between gap-4 sm:gap-5 text-white"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="inline-flex items-center gap-2 font-semibold text-[#E4F4EE]">
                      <span className="w-2 h-2 rounded-full bg-[#6EE7B7]" />
                      {spotlightBlock.completedInRound
                        ? `Concluído na Volta ${cycle.roundNumber}`
                        : `Foco atual (Volta ${cycle.roundNumber})`}
                    </span>
                    <span className="font-mono tabular-nums text-[#C8E4DA] flex items-center gap-2">
                      <span>{spotlightBlock.topic.code}</span>
                      <span>
                        {formatHours(spotlightBlock.topic.studiedHours)} /{" "}
                        {formatHours(spotlightBlock.topic.estimatedHours)}
                      </span>
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[13.5px] font-semibold text-[#A7D3C5]">
                      {spotlightBlock.discipline}
                    </div>
                    <button
                      type="button"
                      onClick={() => openTopicDrawer(spotlightBlock.topic.id)}
                      className="text-left text-[19px] sm:text-[22px] font-extrabold tracking-[-0.025em] text-white hover:text-[#D5EFE5] transition-colors cursor-pointer leading-snug break-words"
                    >
                      {spotlightBlock.topic.title}
                    </button>
                    {spotlightBlock.topic.strategyNotes && (
                      <p className="text-[14px] sm:text-[14.5px] text-[#C8E4DA] max-w-[65ch] leading-relaxed pt-0.5">
                        {spotlightBlock.topic.strategyNotes}
                      </p>
                    )}
                    {spotlightBlock.topic.progressBookmark && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/12 border border-white/15 text-xs font-medium text-[#E4F4EE] mt-1 max-w-full">
                        <Bookmark className="w-3.5 h-3.5 text-[#6EE7B7] shrink-0" />
                        <span className="truncate">
                          Onde parei:{" "}
                          <strong className="font-mono text-white">
                            {spotlightBlock.topic.progressBookmark}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <AnimatedProgressBar
                      percent={
                        spotlightBlock.topic.estimatedHours > 0
                          ? Math.round(
                              (spotlightBlock.topic.studiedHours /
                                spotlightBlock.topic.estimatedHours) *
                                100
                            )
                          : 0
                      }
                      colorClass="bg-[#6EE7B7]"
                      trackClass="bg-white/15"
                      heightClass="h-1.5"
                    />
                    <div className="flex items-center justify-between text-xs text-[#C8E4DA]">
                      <span>
                        {spotlightBlock.pendingTopicsCount} assuntos pendentes nesta disciplina
                      </span>
                      {spotlightBlock.topic.questionsDone > 0 && (
                        <span className="font-mono font-semibold px-2 py-0.5 rounded-full bg-white/15 text-white">
                          {Math.round(
                            (spotlightBlock.topic.questionsCorrect /
                              spotlightBlock.topic.questionsDone) *
                              100
                          )}
                          % acerto
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-3 border-t border-white/15">
                  <TactileButton
                    variant="onDark"
                    size="md"
                    onClick={() =>
                      openLogModal({ topicId: spotlightBlock.topic.id })
                    }
                    className="whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    Registrar ({formatMinutes(settings.defaultBlockMinutes)})
                  </TactileButton>
                  {!spotlightBlock.completedInRound && (
                    <TactileButton
                      variant="onDarkGhost"
                      size="md"
                      onClick={() => handleSkip(spotlightBlock)}
                    >
                      <SkipForward className="w-4 h-4" />
                      Pular
                    </TactileButton>
                  )}
                  <button
                    type="button"
                    onClick={() => openTopicDrawer(spotlightBlock.topic.id)}
                    className="ml-auto py-1.5 text-[13.5px] font-semibold text-[#C8E4DA] hover:text-white transition-colors cursor-pointer"
                  >
                    Detalhes →
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-[#F6F7F9] text-[15px] text-[#5E687B]">
          Nenhum assunto pendente nesta onda.
        </div>
      )}

      {/* Discipline Blocks of the Current Round */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-[13.5px] text-[#4B5563]">
          <span className="font-bold tracking-[-0.015em] text-[#0F1419]">
            Blocos da Volta {cycle.roundNumber} ({cycle.completedCount}/{cycle.totalCount})
          </span>
          <span className="font-mono text-xs">Cada bloco ~{formatMinutes(settings.defaultBlockMinutes)}</span>
        </div>

        <div className="space-y-2.5">
          {cycle.blocks.map((block, idx) => {
            const isSelected = block.discipline === spotlightBlock?.discipline;
            return (
              <motion.div
                key={block.discipline}
                layout
                transition={{ duration: 0.24, ease: EASE_CALM }}
                onClick={() => setFocusedDiscipline(block.discipline)}
                className={clsx(
                  "px-3.5 sm:px-5 py-3.5 sm:py-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 surface-interactive",
                  isSelected
                    ? "bg-[#EDF7F3]/75 border-[#C5E2D7]"
                    : block.completedInRound
                    ? "bg-white border-[#ECEEF2] opacity-80"
                    : "bg-[#F6F7F9] border-transparent hover:bg-white hover:border-[#B8DCD0]"
                )}
              >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <div
                    className={clsx(
                      "w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold tabular-nums shrink-0",
                      block.completedInRound
                        ? "bg-[#164E3F] text-white"
                        : isSelected
                        ? "bg-[#EDF7F3] text-[#144A3C] border-2 border-[#164E3F]"
                        : "bg-white text-[#556070] border border-[#DCE2EA]"
                    )}
                  >
                    {block.completedInRound ? (
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    ) : (
                      idx + 1
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-[#144A3C] truncate">
                        {block.shortDiscipline}
                      </span>
                      {block.isFixed && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-white text-[#6E7789] border border-[#E6E9EF]">
                          Fixa
                        </span>
                      )}
                    </div>
                    <div className="text-[15px] sm:text-[15.5px] font-bold tracking-[-0.015em] text-[#0F1419] truncate">
                      {block.topic.title}
                    </div>
                    <div className="font-mono text-[12px] sm:text-[12.5px] text-[#4B5563] truncate flex items-center gap-2.5">
                      <span>{block.topic.code}</span>
                      <span className="tabular-nums text-[#6B7280]">
                        {formatHours(block.topic.studiedHours)} /{" "}
                        {formatHours(block.topic.estimatedHours)}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center justify-end gap-2 shrink-0 pl-11 sm:pl-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {block.topic.questionsDone > 0 && (
                    <AccuracyPill
                      done={block.topic.questionsDone}
                      correct={block.topic.questionsCorrect}
                      target={settings.accuracyTarget}
                    />
                  )}
                  {!block.completedInRound && idx > 0 && (
                    <button
                      type="button"
                      onClick={() => handlePromote(block)}
                      aria-label="Priorizar este bloco agora"
                      title="Priorizar este bloco agora"
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-[#8C95A6] hover:text-[#2B3445] hover:bg-white cursor-pointer"
                    >
                      <ArrowUpToLine className="w-4 h-4" />
                    </button>
                  )}
                  <TactileButton
                    variant={block.completedInRound ? "secondary" : "soft"}
                    size="sm"
                    onClick={() => openLogModal({ topicId: block.topic.id })}
                  >
                    {block.completedInRound ? "Estudar mais" : "Estudar"}
                  </TactileButton>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </PageTransition>
  );
}
