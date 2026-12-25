"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ImagePlus, Link2, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "./StudyProvider";
import { ERROR_CAUSE_LABELS, ErrorCause } from "@/lib/types";
import {
  ModalShell,
  TactileButton,
  TopicCombobox,
} from "./ui/MotionPrimitives";

const CAUSES: ErrorCause[] = [
  "pegadinha_banca",
  "lacuna_teorica",
  "esquecimento",
  "falta_atencao",
];

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Arquivo de imagem inválido."));
      img.onload = () => {
        const maxW = 1200;
        const maxH = 900;
        let { width, height } = img;
        const ratio = Math.min(1, maxW / width, maxH / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas indisponível no navegador."));
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL("image/webp", 0.8);
        if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > 450_000) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.78);
        }
        if (dataUrl.length > 550_000) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.62);
        }
        if (dataUrl.length > 580_000) {
          reject(new Error("Print muito grande mesmo após compressão. Recorte uma área menor."));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ErrorNoteModal() {
  const {
    topics,
    errorModalOpen,
    errorModalTopicId,
    editingErrorNote,
    closeErrorModal,
    addErrorNote,
    patchErrorNote,
    notify,
  } = useStudy();
  const isEditing = Boolean(editingErrorNote);

  const activeTopics = useMemo(
    () => topics.filter((t) => t.status !== "Descartada"),
    [topics]
  );

  const [topicId, setTopicId] = useState("");
  const [cause, setCause] = useState<ErrorCause>("pegadinha_banca");
  const [questionUrl, setQuestionUrl] = useState("");
  const [questionSummary, setQuestionSummary] = useState("");
  const [correction, setCorrection] = useState("");
  const [imageData, setImageData] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!errorModalOpen) return;
    if (editingErrorNote) {
      setTopicId(editingErrorNote.topicId);
      setCause(editingErrorNote.cause);
      setQuestionUrl(editingErrorNote.questionUrl || "");
      setQuestionSummary(editingErrorNote.questionSummary);
      setCorrection(editingErrorNote.correction);
      setImageData(editingErrorNote.imageData ?? null);
    } else {
      setTopicId(errorModalTopicId || activeTopics[0]?.id || "");
      setCause("pegadinha_banca");
      setQuestionUrl("");
      setQuestionSummary("");
      setCorrection("");
      setImageData(null);
    }
    setFormError(null);
  }, [errorModalOpen, errorModalTopicId, editingErrorNote, activeTopics]);

  async function processImageFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setFormError("Envie apenas arquivos de imagem (PNG, JPG ou WebP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFormError("A imagem selecionada excede 10MB.");
      return;
    }
    setFormError(null);
    setCompressing(true);
    try {
      const compressed = await compressImageFile(file);
      setImageData(compressed);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Não foi possível processar o print."
      );
    } finally {
      setCompressing(false);
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void processImageFile(file);
          return;
        }
      }
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await processImageFile(file);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!topicId) {
      setFormError("Selecione o assunto da questão.");
      return;
    }
    if (!questionSummary.trim()) {
      setFormError("Descreva brevemente o erro ou o enunciado da questão.");
      return;
    }
    if (!correction.trim()) {
      setFormError("Escreva a regra ou correção para lembrar na revisão.");
      return;
    }

    setSaving(true);
    try {
      if (editingErrorNote) {
        const canChangeTopic = activeTopics.some((t) => t.id === topicId);
        await patchErrorNote(editingErrorNote.id, {
          ...(canChangeTopic ? { topicId } : {}),
          cause,
          questionUrl: questionUrl.trim(),
          questionSummary: questionSummary.trim(),
          correction: correction.trim(),
          imageData,
        });
        notify("Registro do caderno atualizado!", "success");
      } else {
        await addErrorNote({
          topicId,
          cause,
          questionUrl: questionUrl.trim(),
          questionSummary: questionSummary.trim(),
          correction: correction.trim(),
          imageData,
        });
      }
      closeErrorModal();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Não foi possível salvar o erro."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      open={errorModalOpen}
      onClose={closeErrorModal}
      onPaste={handlePaste}
      maxWidthClass="max-w-5xl"
      title={
        isEditing
          ? "Editar registro no Caderno de Erros"
          : "Novo registro no Caderno de Erros"
      }
      subtitle={
        isEditing
          ? "Atualize a descrição, regra, link ou print. Você também pode colar um novo print com Ctrl+V."
          : "Fica vinculado ao assunto para revisão ativa. Dica: cole um print com Ctrl+V em qualquer lugar desta janela."
      }
    >
      <form
        onSubmit={handleSubmit}
        className="flex-1 min-h-0 overflow-hidden flex flex-col"
      >
              <div className="p-4 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 flex-1 min-h-0 overflow-y-auto">
                {/* Left: Assunto + Causa + Link/ID + Print */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Assunto
                    </label>
                    {!isEditing || activeTopics.some((t) => t.id === topicId) ? (
                      <TopicCombobox
                        topics={activeTopics}
                        value={topicId}
                        onChange={setTopicId}
                      />
                    ) : (
                      <div className="px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-[#DCE1EA] text-[13px] text-[#556070]">
                        Assunto vinculado a outro concurso (mantido ao salvar)
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Causa do erro
                    </label>
                    <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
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

                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold text-[#2B3445] flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-[#556070]" />
                      Link ou código da questão (opcional)
                    </label>
                    <input
                      type="text"
                      value={questionUrl}
                      onChange={(e) => setQuestionUrl(e.target.value)}
                      placeholder="Ex: https://tecconcursos.com.br/... ou Q2319481"
                      className="w-full px-3.5 py-2.5 text-[13.5px] font-mono bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F]"
                    />
                  </div>

                  {/* Screenshot / Print Upload or Ctrl+V */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[13px] font-semibold text-[#2B3445]">
                        Print da questão / código (opcional)
                      </label>
                      {imageData && (
                        <button
                          type="button"
                          onClick={() => setImageData(null)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#B83B4E] hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Remover print
                        </button>
                      )}
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    {imageData ? (
                      <div className="rounded-xl border border-[#DCE1EA] bg-[#F8F9FB] p-2">
                        <img
                          src={imageData}
                          alt="Preview do print da questão"
                          className="max-h-36 w-full object-contain rounded-lg"
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        disabled={compressing}
                        className="w-full px-4 py-3 rounded-xl border border-dashed border-[#C7D1DE] hover:border-[#164E3F] bg-[#F8F9FB] hover:bg-[#F4FAF7] text-[13px] text-[#556070] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <ImagePlus className="w-4 h-4 text-[#164E3F]" />
                        {compressing
                          ? "Comprimindo print..."
                          : "Anexar imagem ou colar print (Ctrl+V)"}
                      </button>
                    )}
                  </div>
                </div>

                {/* Right: Erro + Regra / Correção */}
                <div className="lg:col-span-6 space-y-4 flex flex-col">
                  <div className="space-y-1.5">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      O que a questão cobrou / onde errei
                    </label>
                    <textarea
                      rows={4}
                      value={questionSummary}
                      onChange={(e) => setQuestionSummary(e.target.value)}
                      placeholder="Ex: Marquei que método static em Java sofre sobrescrita (override) na subclasse..."
                      className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#DCE1EA] rounded-xl focus:outline-none focus:border-[#164E3F] resize-none"
                    />
                  </div>

                  <div className="space-y-1.5 flex-1 flex flex-col">
                    <label className="text-[13.5px] font-semibold text-[#2B3445]">
                      Regra / Correção para lembrar na revisão
                    </label>
                    <textarea
                      rows={5}
                      value={correction}
                      onChange={(e) => setCorrection(e.target.value)}
                      placeholder="Ex: Métodos static pertencem à classe — não há polimorfismo, ocorre method hiding!"
                      className="w-full flex-1 min-h-[120px] px-3.5 py-2.5 text-[14px] bg-[#F6F7F9] border border-[#DCE1EA] rounded-xl focus:outline-none focus:bg-white focus:border-[#164E3F] resize-none"
                    />
                  </div>
                </div>
              </div>

              {formError && (
                <div className="px-4 sm:px-7 pb-3 shrink-0">
                  <div
                    role="alert"
                    className="px-4 py-2.5 rounded-xl bg-[#FDF3F5] border border-[#F5D5DC] text-[13px] font-medium text-[#9F3D52] flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                </div>
              )}

              <div className="px-4 sm:px-7 py-3.5 sm:py-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-[#E2E6EE] bg-[#F6F7F9] flex items-center justify-end gap-2 sm:gap-2.5 shrink-0">
                <TactileButton
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={closeErrorModal}
                  className="flex-1 sm:flex-none"
                >
                  Cancelar
                </TactileButton>
                <TactileButton
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={saving || compressing}
                  className="flex-1 sm:flex-none"
                >
                  {saving
                    ? "Salvando..."
                    : isEditing
                    ? "Salvar alterações"
                    : "Salvar no caderno"}
                </TactileButton>
              </div>
      </form>
    </ModalShell>
  );
}
