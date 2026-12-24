"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Upload, Download, AlertCircle, FileSpreadsheet } from "lucide-react";
import { useStudy } from "./StudyProvider";
import { getCSVTemplate, parseTopicsFromCSV } from "@/lib/csv";
import {
  EASE_CALM,
  TactileButton,
  TRANSITION_FAST,
} from "./ui/MotionPrimitives";

export function NewExamModal() {
  const {
    examModalOpen,
    editingExam,
    activeExam,
    closeExamModal,
    createExam,
    updateExam,
    importCSV,
    notify,
  } = useStudy();
  const isEditing = Boolean(editingExam);

  const [name, setName] = useState("");
  const [board, setBoard] = useState("");
  const [examDate, setExamDate] = useState("");
  const [csvFile, setCsvFile] = useState<{
    fileName: string;
    text: string;
    count: number;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!examModalOpen) return;
    if (editingExam) {
      setName(editingExam.name);
      setBoard(editingExam.board);
      setExamDate(editingExam.examDate || "");
    } else {
      setName("");
      setBoard("");
      setExamDate("");
    }
    setCsvFile(null);
    setFormError(null);
  }, [examModalOpen, editingExam]);

  function handleDownloadTemplate() {
    const csv = getCSVTemplate();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modelo-edital-help-concursos.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("Modelo CSV baixado!", "info");
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    try {
      if (file.size > 2 * 1024 * 1024) {
        setFormError("O arquivo CSV excede o limite de 2MB.");
        return;
      }
      const text = await file.text();
      const parsed = parseTopicsFromCSV(text);
      if (parsed.length === 0) {
        setFormError(
          "Nenhum assunto reconhecido no CSV. Baixe o modelo para ver o formato esperado."
        );
        return;
      }
      setCsvFile({ fileName: file.name, text, count: parsed.length });
    } catch {
      setFormError("Não foi possível ler o arquivo selecionado.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError("Informe o nome do concurso (ex.: Serpro TI, Banco do Brasil).");
      return;
    }
    setSaving(true);
    try {
      if (editingExam) {
        await updateExam(editingExam.id, {
          name: name.trim(),
          board: board.trim() || "Banca",
          examDate: examDate || null,
        });
        if (csvFile?.text && editingExam.id === activeExam.id) {
          await importCSV(csvFile.text, "merge");
        }
      } else {
        await createExam({
          name: name.trim(),
          board: board.trim() || "Banca",
          examDate: examDate || null,
          csvText: csvFile?.text,
        });
      }
      closeExamModal();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : isEditing
          ? "Não foi possível atualizar o concurso."
          : "Não foi possível criar o concurso."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {examModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FAST}
            onClick={closeExamModal}
            className="fixed inset-0 bg-[#1B2230]/55 backdrop-blur-[4px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.22, ease: EASE_CALM }}
            className="relative z-10 w-full max-w-3xl bg-white rounded-2xl border-2 border-[#164E3F]/65 ring-4 ring-[#1B2230]/10 shadow-[0_32px_90px_rgba(24,31,45,0.36),0_10px_28px_rgba(24,31,45,0.18)] max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-7 py-4 border-b border-[#0F3D31] bg-[#164E3F] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-[18px] font-bold text-white">
                  {isEditing ? "Editar concurso" : "Novo concurso"}
                </h2>
                <p className="text-[13px] text-[#C8E4DA]">
                  {isEditing
                    ? "Atualize o nome, a banca organizadora ou a data prevista da prova."
                    : "Cada concurso tem seu próprio edital, ciclo de estudos, revisões, calendário e caderno de erros."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeExamModal}
                aria-label="Fechar"
                className="p-2 rounded-xl text-[#C8E4DA] hover:text-white hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto flex flex-col"
            >
              <div className="p-7 grid grid-cols-1 lg:grid-cols-12 gap-7">
                {/* Left: Exam Metadata */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Nome do concurso
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Serpro — Analista de TI"
                      className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Banca organizadora
                    </label>
                    <input
                      value={board}
                      onChange={(e) => setBoard(e.target.value)}
                      placeholder="Ex: Cebraspe, FGV, FCC, Cesgranrio"
                      className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Data prevista da prova (opcional)
                    </label>
                    <input
                      type="date"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                    />
                  </div>
                </div>

                {/* Right: Optional CSV Import */}
                <div className="lg:col-span-6 flex flex-col justify-between p-5 rounded-2xl bg-[#F6F7F9] border border-[#E5E8EE] space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-[14px] font-semibold text-[#2B3445]">
                      <FileSpreadsheet className="w-4 h-4 text-[#164E3F]" />
                      {isEditing
                        ? "Mesclar edital em CSV (opcional)"
                        : "Importar edital em CSV (opcional)"}
                    </div>
                    <p className="text-[13px] text-[#5E687B] leading-relaxed">
                      {isEditing
                        ? "Houve retificação no edital? Suba um CSV para adicionar ou atualizar assuntos sem perder suas horas e revisões."
                        : "Já tem o edital verticalizado em CSV? Suba agora para montar o ciclo e as ondas automaticamente — ou crie vazio e adicione depois."}
                    </p>
                  </div>

                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileSelect}
                    className="hidden"
                  />

                  {csvFile ? (
                    <div className="p-3.5 rounded-xl bg-[#EDF7F3] border border-[#C5E2D7] flex items-center justify-between gap-2 text-[13px]">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#144A3C] truncate">
                          {csvFile.fileName}
                        </div>
                        <div className="text-xs text-[#3C6E5F]">
                          {csvFile.count} assuntos prontos para importar
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCsvFile(null)}
                        className="text-xs font-medium text-[#144A3C] hover:underline cursor-pointer shrink-0"
                      >
                        Remover
                      </button>
                    </div>
                  ) : (
                    <TactileButton
                      type="button"
                      variant="secondary"
                      size="md"
                      onClick={() => fileRef.current?.click()}
                      className="w-full"
                    >
                      <Upload className="w-4 h-4" />
                      Selecionar arquivo CSV
                    </TactileButton>
                  )}

                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#144A3C] hover:underline cursor-pointer w-fit"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Baixar modelo de CSV padrão
                  </button>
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
                  onClick={closeExamModal}
                >
                  Cancelar
                </TactileButton>
                <TactileButton
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={saving}
                >
                  {saving
                    ? isEditing
                      ? "Salvando..."
                      : "Criando..."
                    : isEditing
                    ? "Salvar alterações"
                    : "Criar concurso"}
                </TactileButton>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
