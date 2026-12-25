"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, AlertTriangle } from "lucide-react";
import { useStudy } from "./StudyProvider";
import { getExamWaves } from "@/lib/study-engine";
import { ModalShell, TactileButton } from "./ui/MotionPrimitives";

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
  const { allWaves } = useMemo(() => getExamWaves(topics), [topics]);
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
    <ModalShell
      open={open}
      onClose={onClose}
      maxWidthClass="max-w-lg"
      zIndexClass="z-50"
      title="Novo assunto"
      subtitle="Adicione uma aula ou tópico manualmente ao edital ativo."
    >
      <form
        onSubmit={handleSubmit}
        className="flex-1 min-h-0 overflow-hidden flex flex-col"
      >
        <div className="p-4 sm:p-6 space-y-4 flex-1 min-h-0 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                <div className="sm:col-span-2">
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
                <div className="col-span-2 sm:col-span-1">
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
        </div>

        <div className="px-4 sm:px-6 py-3.5 sm:py-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-[#ECEEF2] bg-[#FAFBFD] flex items-center justify-end gap-2 sm:gap-2.5 shrink-0">
          <TactileButton
            type="button"
            variant="secondary"
            size="md"
            onClick={onClose}
            className="flex-1 sm:flex-none"
          >
            Cancelar
          </TactileButton>
          <TactileButton
            type="submit"
            variant="primary"
            size="md"
            disabled={saving}
            className="flex-1 sm:flex-none"
          >
            {saving ? "Adicionando..." : "Adicionar"}
          </TactileButton>
        </div>
      </form>
    </ModalShell>
  );
}
