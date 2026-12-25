"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { clsx } from "clsx";
import { CycleBlock } from "@/lib/study-engine";
import { EASE_CALM } from "../ui/MotionPrimitives";

interface CycleWheelProps {
  roundNumber: number;
  completedCount: number;
  blocks: CycleBlock[];
  activeDiscipline: string | null;
  onSelectBlock: (block: CycleBlock) => void;
}

/**
 * Authored SVG segmented ring representing the current Discipline Study Round (Volta do Ciclo).
 * Each arc is clickable and smoothly animates state changes at 60fps.
 */
export function CycleWheel({
  roundNumber,
  completedCount,
  blocks,
  activeDiscipline,
  onSelectBlock,
}: CycleWheelProps) {
  const total = Math.max(1, blocks.length);
  const size = 216;
  const center = size / 2;
  const radius = 84;
  const strokeWidth = 13;
  const activeStrokeWidth = 15;
  const circumference = 2 * Math.PI * radius;
  const slotLength = circumference / total;
  // Account for strokeLinecap="round" extending strokeWidth/2 beyond each end of a dash
  const visualGapPx = total <= 8 ? 8 : total <= 14 ? 5 : 3;
  const neededGapPx = total > 1 ? activeStrokeWidth + visualGapPx : 0;
  const gapPx = total > 1 ? Math.min(neededGapPx, slotLength * 0.72) : 0;
  const segmentLength = Math.max(4, slotLength - gapPx);
  const startOffsetDeg = total > 1 ? ((gapPx / 2) / circumference) * 360 : 0;

  return (
    <div className="flex flex-col sm:flex-row lg:flex-col items-center gap-4 sm:gap-5">
      {/* SVG Segmented Ring */}
      <div className="relative w-[184px] h-[184px] sm:w-[216px] sm:h-[216px] shrink-0 select-none">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full h-full -rotate-90 overflow-visible"
          role="img"
          aria-label={`Volta ${roundNumber}: ${completedCount} de ${blocks.length} blocos concluídos`}
        >
          {blocks.map((block, index) => {
            const isActive = block.discipline === activeDiscipline;
            const isDone = block.completedInRound;
            const rotationDeg = (index / total) * 360 + startOffsetDeg;

            const strokeColor = isDone
              ? "var(--wheel-done)"
              : isActive
              ? "var(--wheel-active)"
              : "var(--wheel-track)";

            return (
              <motion.circle
                key={block.discipline}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={strokeColor}
                strokeWidth={isActive ? activeStrokeWidth : strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${segmentLength} ${circumference}`}
                transform={`rotate(${rotationDeg} ${center} ${center})`}
                initial={{ opacity: 0.4, strokeDashoffset: segmentLength }}
                animate={{ opacity: 1, strokeDashoffset: 0 }}
                transition={{
                  duration: 0.42,
                  delay: Math.min(index * 0.035, 0.2),
                  ease: EASE_CALM,
                }}
                onClick={() => onSelectBlock(block)}
                className="cursor-pointer transition-[stroke,stroke-width] duration-200 hover:opacity-90"
              />
            );
          })}
        </svg>

        {/* Center Counter */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="font-mono text-[11.5px] font-semibold uppercase tracking-wider text-[#144A3C]">
            Volta {roundNumber}
          </span>
          <div className="text-[32px] font-extrabold tracking-[-0.03em] tabular-nums text-[#0F1419] leading-tight mt-0.5">
            {completedCount}
            <span className="font-mono text-[18px] font-medium text-[#8490A0]">
              /{blocks.length}
            </span>
          </div>
          <span className="text-[12px] text-[#556070] mt-0.5">
            blocos feitos
          </span>
        </div>
      </div>

      {/* Interactive Round Legend Pills */}
      <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1.5">
        {blocks.map((block) => {
          const isActive = block.discipline === activeDiscipline;
          const isDone = block.completedInRound;
          return (
            <button
              key={block.discipline}
              type="button"
              onClick={() => onSelectBlock(block)}
              className={clsx(
                "px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 rounded-xl text-left flex items-center gap-2 transition-all cursor-pointer text-[12.5px] font-medium truncate border",
                isActive
                  ? "bg-[#EDF7F3] border-[#B4D9CC] text-[#144A3C]"
                  : isDone
                  ? "bg-white border-[#E6E9F0] text-[#556070]"
                  : "bg-[#F6F7F9] border-transparent text-[#556070] hover:bg-[#EFF2F5]"
              )}
              title={`${block.discipline} — ${block.topic.title}`}
            >
              <span
                className={clsx(
                  "w-4 h-4 rounded-full shrink-0 flex items-center justify-center",
                  isDone
                    ? "bg-[#164E3F] text-white"
                    : isActive
                    ? "bg-[#349277]/20 border-2 border-[#164E3F]"
                    : "bg-[#DCE0E8]"
                )}
              >
                {isDone && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
              <span className="truncate">{block.shortDiscipline}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
