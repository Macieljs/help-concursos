"use client";

import React from "react";
import { clsx } from "clsx";
import { REVIEW_STAGE_META, ReviewStage, SessionType, TopicStatus } from "@/lib/types";

/**
 * Clean semantic badges: Deep Forest Green for active/mastered, Coral-Red strictly for errors/below-target.
 */
export function PriorityBadge({ priority }: { priority: number }) {
  const labels: Record<number, { text: string; dot: string; textCls: string }> = {
    1: { text: "Crítica", dot: "bg-[#164E3F]", textCls: "text-[#144A3C]" },
    2: { text: "Alta", dot: "bg-[#2A7B65]", textCls: "text-[#556070]" },
    3: { text: "Média", dot: "bg-[#B2BCC9]", textCls: "text-[#556070]" },
    4: { text: "Baixa", dot: "bg-[#D1D8E2]", textCls: "text-[#8490A0]" },
    0: { text: "Ignorar", dot: "bg-[#D1D8E2]", textCls: "text-[#8490A0]" },
  };
  const item = labels[priority] ?? labels[2];
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap",
        item.textCls
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full shrink-0", item.dot)} />
      {item.text}
    </span>
  );
}

export function StatusBadge({ status }: { status: TopicStatus }) {
  const styles: Record<TopicStatus, string> = {
    "A Estudar": "bg-[#F3F5F7] text-[#556070]",
    "Em Andamento": "bg-[#EDF7F3] text-[#144A3C]",
    "Em Revisão": "bg-[#EEF4FA] text-[#28507A]",
    Dominada: "bg-[#E2F3EC] text-[#144A3C]",
    Descartada: "bg-[#F3F5F7] text-[#8490A0] line-through",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-full whitespace-nowrap",
        styles[status]
      )}
    >
      {status}
    </span>
  );
}

export function WaveBadge({ wave }: { wave: string }) {
  const label = wave.split(" - ")[0].replace(/\s*\(Toda Semana\)/i, "");
  return (
    <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-full bg-[#F3F5F7] text-[#556070] whitespace-nowrap">
      {label}
    </span>
  );
}

export function TriageBadge({ triage }: { triage: string }) {
  const isFull = triage.toLowerCase().includes("completo");
  const isQuick = triage.toLowerCase().includes("rápida");
  const short = isFull
    ? "Estudo completo"
    : isQuick
    ? "Revisão rápida"
    : "Cortada";

  return (
    <span className="inline-flex items-center text-xs text-[#556070] whitespace-nowrap">
      {short}
    </span>
  );
}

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
