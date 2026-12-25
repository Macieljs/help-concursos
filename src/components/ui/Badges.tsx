"use client";

import React from "react";
import { clsx } from "clsx";
import { REVIEW_STAGE_META, ReviewStage, SessionType } from "@/lib/types";

/**
 * Clean semantic badges: Deep Forest Green for active/mastered, Coral-Red strictly for errors/below-target.
 */
export function ReviewStageBadge({ stage }: { stage: ReviewStage }) {
  const meta = REVIEW_STAGE_META[stage];
  const cls =
    stage === 0
      ? "bg-[#F3F5F7] text-[#8490A0]"
      : stage === 5
      ? "bg-[#E2F3EC] text-[#144A3C]"
      : "bg-[#EDF7F3] text-[#144A3C]";
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2 py-0.5 text-[11px] font-semibold tabular-nums rounded-full whitespace-nowrap",
        cls
      )}
    >
      {meta.short}
    </span>
  );
}

export function SessionTypeBadge({ type }: { type: SessionType }) {
  const map: Record<SessionType, { label: string; cls: string }> = {
    teoria: { label: "Teoria", cls: "bg-[#F3F5F7] text-[#556070]" },
    revisao: { label: "Revisão", cls: "bg-[#EDF7F3] text-[#144A3C]" },
    questoes: { label: "Questões", cls: "bg-[#EEF4FA] text-[#28507A]" },
    simulado: { label: "Simulado", cls: "bg-[#F3F0FA] text-[#4C3B78]" },
  };
  const item = map[type] ?? map.teoria;
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-full whitespace-nowrap",
        item.cls
      )}
    >
      {item.label}
    </span>
  );
}

export function AccuracyPill({
  done,
  correct,
  target = 75,
}: {
  done: number;
  correct: number;
  target?: number;
}) {
  if (done <= 0) {
    return <span className="text-xs text-[#8490A0] tabular-nums">—</span>;
  }
  const pct = Math.round((correct / done) * 100);
  // True semantic separation: Forest Green = on-target, Coral-Red = below-target!
  const cls =
    pct >= target
      ? "bg-[#E6F5EE] text-[#144A3C]"
      : "bg-[#FDF2F4] text-[#B83B4E]";
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2 py-0.5 text-[11px] font-semibold tabular-nums rounded-full whitespace-nowrap",
        cls
      )}
    >
      {pct}%
    </span>
  );
}
