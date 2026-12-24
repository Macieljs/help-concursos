"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Check, Plus, Trash2, Pencil } from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "./StudyProvider";
import { TRANSITION_FAST } from "./ui/MotionPrimitives";

export function ExamSwitcher() {
  const { exams, activeExam, switchExam, openExamModal, deleteExam } = useStudy();
  const [open, setOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setConfirmDeleteId(null);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#ECEEF2] hover:border-[#D9DEE8] shadow-[0_1px_2px_rgba(43,52,69,0.03)] flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
      >
        <div className="min-w-0">
          <div className="text-[13.5px] font-bold text-[#2B3445] truncate">
            {activeExam.name}
          </div>
          <div className="text-[11.5px] text-[#6E7789] truncate flex items-center gap-2">
            <span>{activeExam.board}</span>
            {activeExam.examDate && (
              <span className="font-mono text-[11px]">
                {activeExam.examDate.split("-").reverse().join("/")}
              </span>
            )}
          </div>
        </div>
        <ChevronDown
          className={clsx(
            "w-4 h-4 text-[#8490A0] shrink-0 transition-transform duration-150",
            open && "rotate-180 text-[#164E3F]"
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={TRANSITION_FAST}
            className="absolute left-0 right-0 mt-1.5 z-40 bg-white border border-[#E2E6EE] rounded-2xl shadow-[0_14px_36px_rgba(43,52,69,0.14)] overflow-hidden p-1.5 space-y-1"
          >
            <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#8C95A6]">
              Meus concursos
            </div>

            <div className="max-h-56 overflow-y-auto space-y-0.5">
              {exams.map((exam) => {
                const isActive = exam.id === activeExam.id;
                const confirming = confirmDeleteId === exam.id;
                return (
                  <div
                    key={exam.id}
                    className={clsx(
                      "rounded-xl px-2.5 py-2 flex items-center justify-between gap-2 transition-colors",
                      isActive
                        ? "bg-[#EDF7F3] text-[#144A3C]"
                        : "hover:bg-[#F6F7F9] text-[#1F2937]"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        switchExam(exam.id);
                        setOpen(false);
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="text-[13px] font-semibold truncate">
                        {exam.name}
                      </div>
                      <div className="text-[11px] text-[#6E7789] truncate">
                        {exam.board}
                      </div>
                    </button>

                    {confirming ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            deleteExam(exam.id);
                            setConfirmDeleteId(null);
                            setOpen(false);
                          }}
                          className="px-2 py-0.5 rounded bg-[#BD4F65] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Sim
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-0.5 text-[11px] text-[#6E7789] cursor-pointer"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-0.5 shrink-0">
                        {isActive && (
                          <Check className="w-3.5 h-3.5 text-[#164E3F] mr-0.5" />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            openExamModal(exam);
                          }}
                          aria-label={`Editar ${exam.name}`}
                          title="Editar nome, banca ou data"
                          className="p-1 text-[#8490A0] hover:text-[#164E3F] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {exams.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(exam.id)}
                            aria-label={`Excluir ${exam.name}`}
                            className="p-1 text-[#8490A0] hover:text-[#B83B4E] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-1 border-t border-[#ECEEF2] space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openExamModal(activeExam);
                }}
                className="w-full px-2.5 py-2 rounded-xl text-[13px] font-medium text-[#4B5563] hover:text-[#0F1419] hover:bg-[#F3F6F5] flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Editar concurso atual
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openExamModal();
                }}
                className="w-full px-2.5 py-2 rounded-xl text-[13px] font-semibold text-[#144A3C] hover:bg-[#EDF7F3] flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Novo concurso
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
