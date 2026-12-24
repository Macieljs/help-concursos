"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, AlertCircle, AlertTriangle } from "lucide-react";
import { useStudy } from "./StudyProvider";
import { getExamWaves } from "@/lib/study-engine";
import { TactileButton, TRANSITION_FAST } from "./ui/MotionPrimitives";

export function NewTopicModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { topics, addTopic } = useStudy();
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [block, setBlock] = useState("Conhecimentos Específicos");
  const [discipline, setDiscipline] = useState("");
  const [professor, setProfessor] = useState("");
  const [wave, setWave] = useState("Fase 1");
  const { allWaves } = getExamWaves(topics);
  const [targetWeek, setTargetWeek] = useState("Semana 1");
  const [priority, setPriority] = useState(1);
  const [triage, setTriage] = useState("🔴 Estudo Completo");
  const [estimatedHours, setEstimatedHours] = useState("3.0");
  const [pages, setPages] = useState("0");
  const [strategyNotes, setStrategyNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const duplicateCode =
    code.trim().length > 0 &&
    topics.some((t) => t.code.toLowerCase() === code.trim().toLowerCase());

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!title.trim()) {
      setFormError("Informe o nome do assunto.");
      return;
    }
    const hrs = Number.parseFloat(estimatedHours.replace(",", "."));
    if (!Number.isFinite(hrs) || hrs < 0 || hrs > 500) {
      setFormError("Horas estimadas inválidas (use entre 0 e 500h).");
      return;
    }
    setSaving(true);
    try {
      await addTopic({
        code: code.trim() || "EXTRA-01",
        title: title.trim(),
        block,
        discipline: discipline.trim() || "Geral TI",
        professor: professor.trim() || "A definir",
        wave,
        targetWeek,
        priority,
        triage,
        estimatedHours: hrs,
        pages: Math.max(0, Number.parseInt(pages, 10) || 0),
        strategyNotes,
      });
      setCode("");
      setTitle("");
      setDiscipline("");
      setStrategyNotes("");
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Não foi possível salvar o assunto."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#2B3445]/20 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={TRANSITION_FAST}
            className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-[#ECEEF2] shadow-[0_20px_50px_rgba(43,52,69,0.12)] overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#ECEEF2] flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[#2B3445]">
                Novo assunto
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-[#8C95A6] hover:bg-[#F6F7F9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#5E687B]">Código</label>
                  <input
                    required
                    placeholder="Ex: LAC-08"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-[13px] bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-[#5E687B]">
                    Aula / Assunto
                  </label>
                  <input
                    required
                    placeholder="Ex: Redes de Computadores (TCP/IP)"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-[13px] bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#5E687B]">Bloco</label>
                  <select
                    value={block}
                    onChange={(e) => setBlock(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-[13px] bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F]"
                  >
                    <option value="Conhecimentos Básicos">Conhecimentos Básicos</option>
                    <option value="Conhecimentos Específicos">Conhecimentos Específicos</option>
                    <option value="Lacuna (Buscar Material)">Lacuna (Buscar Material)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5E687B]">Disciplina</label>
                  <input
                    required
                    placeholder="Ex: Redes e Segurança"
                    value={discipline}
                    onChange={(e) => setDiscipline(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-[13px] bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#5E687B]">
                    Onda / Fase
                  </label>
                  <input
                    list="exam-wave-suggestions"
                    value={wave}
                    onChange={(e) => setWave(e.target.value)}
                    placeholder="Ex: Fase 1, Fixa (Toda Semana)"
                    className="mt-1 w-full px-3 py-2 text-[13px] bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F]"
                  />
                  <datalist id="exam-wave-suggestions">
                    {allWaves.map((w) => (
                      <option key={w} value={w} />
                    ))}
                    <option value="Fixa (Toda Semana)" />
                    <option value="Fase 1" />
                    <option value="Fase 2" />
                  </datalist>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5E687B]">Prioridade</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 text-[13px] bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F]"
                  >
                    <option value={1}>1 - Crítica</option>
                    <option value={2}>2 - Alta</option>
                    <option value={3}>3 - Média</option>
                    <option value={4}>4 - Baixa</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#5E687B]">Horas est.</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-[13px] tabular-nums bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5E687B]">Páginas</label>
                  <input
                    type="number"
                    min="0"
                    value={pages}
                    onChange={(e) => setPages(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-[13px] tabular-nums bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5E687B]">Triagem</label>
                  <select
                    value={triage}
                    onChange={(e) => setTriage(e.target.value)}
                    className="mt-1 w-full px-2.5 py-2 text-xs bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F]"
                  >
                    <option value="🔴 Estudo Completo">Estudo Completo</option>
                    <option value="🟡 Já vi (Revisão Rápida)">Revisão Rápida</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#5E687B]">Professor</label>
                  <input
                    placeholder="Opcional"
                    value={professor}
                    onChange={(e) => setProfessor(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-[13px] bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5E687B]">Semana alvo</label>
                  <input
                    value={targetWeek}
                    onChange={(e) => setTargetWeek(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-[13px] bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5E687B]">
                  Observações / Estratégia
                </label>
                <textarea
                  rows={2}
                  value={strategyNotes}
                  onChange={(e) => setStrategyNotes(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-[13px] bg-white border border-[#E6E9EF] rounded-xl focus:outline-none focus:border-[#164E3F] resize-none"
                />
              </div>

              {duplicateCode && (
                <div className="px-3.5 py-2 rounded-xl bg-[#FDF8EE] border border-[#F1DFC2] text-xs text-[#7A541D] flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Já existe um assunto com o código <strong>{code.trim()}</strong> no edital.
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl bg-[#FDF3F5] border border-[#F5D5DC] text-xs font-medium text-[#9F3D52] flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#ECEEF2]">
                <TactileButton type="button" variant="ghost" onClick={onClose}>
                  Cancelar
                </TactileButton>
                <TactileButton type="submit" variant="primary" disabled={saving}>
                  {saving ? "Adicionando..." : "Adicionar"}
                </TactileButton>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
