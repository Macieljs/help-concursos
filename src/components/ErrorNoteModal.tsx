"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, AlertCircle } from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "./StudyProvider";
import { ERROR_CAUSE_LABELS, ErrorCause } from "@/lib/types";
import {
  EASE_CALM,
  TactileButton,
  TopicCombobox,
  TRANSITION_FAST,
} from "./ui/MotionPrimitives";

const CAUSES: ErrorCause[] = [
  "pegadinha_banca",
  "lacuna_teorica",
  "esquecimento",
  "falta_atencao",
];

export function ErrorNoteModal() {
  const {
    topics,
    errorModalOpen,
    errorModalTopicId,
    closeErrorModal,
    addErrorNote,
  } = useStudy();

  const activeTopics = useMemo(
    () => topics.filter((t) => t.status !== "Descartada"),
    [topics]
  );

  const [topicId, setTopicId] = useState("");
  const [cause, setCause] = useState<ErrorCause>("pegadinha_banca");
  const [questionSummary, setQuestionSummary] = useState("");
  const [correction, setCorrection] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!errorModalOpen) return;
    setTopicId(errorModalTopicId || activeTopics[0]?.id || "");
    setCause("pegadinha_banca");
    setQuestionSummary("");
    setCorrection("");
    setFormError(null);
  }, [errorModalOpen, errorModalTopicId, activeTopics]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!topicId) {
      setFormError("Selecione o assunto relacionado.");
      return;
    }
    if (!questionSummary.trim()) {
      setFormError("Descreva o erro ou o que a questão cobrou.");
      return;
    }
    if (!correction.trim()) {
      setFormError("Escreva a regra ou correção para revisar depois.");
      return;
    }

    setSaving(true);
    try {
      await addErrorNote({
        topicId,
        cause,
        questionSummary,
        correction,
      });
      closeErrorModal();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar no caderno."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {errorModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FAST}
            onClick={closeErrorModal}
            className="fixed inset-0 bg-[#1B2230]/55 backdrop-blur-[4px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.22, ease: EASE_CALM }}
            className="relative z-10 w-full max-w-4xl bg-white rounded-2xl border-2 border-[#164E3F]/65 ring-4 ring-[#1B2230]/10 shadow-[0_32px_90px_rgba(24,31,45,0.36),0_10px_28px_rgba(24,31,45,0.18)] max-h-[92vh] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-7 py-4 border-b border-[#0F3D31] bg-[#164E3F] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-[18px] font-bold text-white">
                  Novo registro no Caderno de Erros
                </h2>
                <p className="text-[13px] text-[#C8E4DA]">
                  Fica vinculado ao assunto para você revisar exatamente onde a banca tentou te derrubar.
                </p>
              </div>
              <button
                type="button"
                onClick={closeErrorModal}
                aria-label="Fechar"
                className="p-2 rounded-xl text-[#C8E4DA] hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto flex flex-col"
            >
              <div className="p-7 grid grid-cols-1 lg:grid-cols-12 gap-7">
                {/* Left: Assunto, Causa & O que errei */}
                <div className="lg:col-span-6 space-y-5">
                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Assunto do Edital
                    </label>
                    <TopicCombobox
                      topics={activeTopics}
                      value={topicId}
                      onChange={setTopicId}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Causa do erro
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {CAUSES.map((c) => {
                        const active = cause === c;
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setCause(c)}
                            className={clsx(
                              "px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all cursor-pointer text-left",
                              active
                                ? "bg-[#EDF7F3] text-[#144A3C] border border-[#B4D9CC]"
                                : "bg-[#F6F7F9] text-[#556070] border border-transparent hover:bg-[#EFF2F5]"
                            )}
                          >
                            {ERROR_CAUSE_LABELS[c]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right: Erro + Regra / Correção */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      O que a questão cobrou / onde errei
                    </label>
                    <textarea
                      rows={3}
                      value={questionSummary}
                      onChange={(e) => setQuestionSummary(e.target.value)}
                      placeholder="Ex: Marquei que método static em Java sofre sobrescrita (override) na subclasse..."
                      className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F] resize-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Regra / Correção para lembrar na revisão
                    </label>
                    <textarea
                      rows={3}
                      value={correction}
                      onChange={(e) => setCorrection(e.target.value)}
                      placeholder="Ex: Métodos static pertencem à classe — não há polimorfismo, ocorre method hiding!"
                      className="w-full px-3.5 py-2.5 text-[14px] bg-[#F6F7F9] border border-[#DCE1EA] rounded-xl focus:outline-none focus:bg-white focus:border-[#164E3F] resize-none"
                    />
                  </div>
                </div>
              </div>

              {formError && (
                <div className="px-7 pb-3">
                  <div
                    role="alert"
                    className="px-4 py-2.5 rounded-xl bg-[#FDF3F5] border border-[#F5D5DC] text-[13px] font-medium text-[#9F3D52] flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                </div>
              )}

              <div className="px-7 py-4 border-t border-[#E2E6EE] bg-[#F6F7F9] flex items-center justify-end gap-2.5">
                <TactileButton
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={closeErrorModal}
                >
                  Cancelar
                </TactileButton>
                <TactileButton
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={saving}
                >
                  {saving ? "Salvando..." : "Salvar no caderno"}
                </TactileButton>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
