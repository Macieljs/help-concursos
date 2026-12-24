"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus,
  Search,
  Eye,
  EyeOff,
  Check,
  RotateCcw,
  Trash2,
  ExternalLink,
  Hash,
  X,
} from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "../StudyProvider";
import { ERROR_CAUSE_LABELS, ErrorCause } from "@/lib/types";
import { formatShortDateBR } from "@/lib/study-engine";
import {
  PageHeader,
  PageTransition,
  SegmentedControl,
  TactileButton,
  TRANSITION_FAST,
} from "../ui/MotionPrimitives";

type StatusFilter = "open" | "resolved" | "all";

export function ErrorsView() {
  const {
    topics,
    errorNotes,
    openErrorModal,
    openTopicDrawer,
    patchErrorNote,
    removeErrorNote,
    notify,
  } = useStudy();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("open");
  const [causeFilter, setCauseFilter] = useState<ErrorCause | "all">("all");
  const [search, setSearch] = useState("");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const topicMap = useMemo(
    () => new Map(topics.map((t) => [t.id, t])),
    [topics]
  );

  const stats = useMemo(() => {
    const openCount = errorNotes.filter((e) => !e.resolved).length;
    const resolvedCount = errorNotes.filter((e) => e.resolved).length;
    const totalReviews = errorNotes.reduce((a, e) => a + e.reviewedCount, 0);
    return { openCount, resolvedCount, totalReviews };
  }, [errorNotes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return errorNotes.filter((e) => {
      if (statusFilter === "open" && e.resolved) return false;
      if (statusFilter === "resolved" && !e.resolved) return false;
      if (causeFilter !== "all" && e.cause !== causeFilter) return false;
      if (q) {
        const topic = topicMap.get(e.topicId);
        const hay = `${e.questionSummary} ${e.correction} ${e.questionUrl ?? ""} ${
          topic?.code ?? ""
        } ${topic?.title ?? ""} ${topic?.discipline ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [errorNotes, statusFilter, causeFilter, search, topicMap]);

  function toggleReveal(id: string) {
    setRevealed((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleReviewIncrement(id: string) {
    await patchErrorNote(id, { incrementReview: true });
    notify("Revisão do erro contabilizada (+1).", "success");
  }

  async function handleToggleResolved(id: string, nextResolved: boolean) {
    await patchErrorNote(id, { resolved: nextResolved });
    notify(
      nextResolved ? "Erro marcado como dominado!" : "Erro reaberto para revisão.",
      nextResolved ? "success" : "info"
    );
  }

  return (
    <PageTransition className="space-y-8">
      {/* Separated Header Band */}
      <PageHeader
        title="Caderno de erros"
        subtitle="Registre pegadinhas da banca e teste sua memória ativa durante as revisões."
        actions={
          <TactileButton
            variant="primary"
            size="md"
            onClick={() => openErrorModal()}
          >
            <Plus className="w-4 h-4" />
            Anotar erro
          </TactileButton>
        }
      />

      {/* Highlighted Summary Boxes */}
      <div className="grid grid-cols-3 gap-4 tabular-nums">
        <div className="p-4 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover">
          <div className="text-[13px] font-medium text-[#556070]">Em aberto</div>
          <div className="text-[26px] font-bold text-[#1F2937] mt-1 leading-none">
            {stats.openCount}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover">
          <div className="text-[13px] font-medium text-[#556070]">Dominados</div>
          <div className="text-[26px] font-bold text-[#164E3F] mt-1 leading-none">
            {stats.resolvedCount}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover">
          <div className="text-[13px] font-medium text-[#556070]">Revisões ativas</div>
          <div className="text-[26px] font-bold text-[#1F2937] mt-1 leading-none">
            {stats.totalReviews}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            layoutId="errors-status-filter"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "open", label: "Em aberto" },
              { value: "resolved", label: "Dominados" },
              { value: "all", label: "Todos" },
            ]}
          />

          <div className="flex flex-wrap items-center gap-1">
            {(["all", "pegadinha_banca", "lacuna_teorica", "esquecimento", "falta_atencao"] as const).map(
              (c) => {
                const active = causeFilter === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCauseFilter(c)}
                    className={clsx(
                      "px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-[#EDF7F3] text-[#144A3C]"
                        : "text-[#556070] hover:bg-[#F6F7F9]"
                    )}
                  >
                    {c === "all" ? "Todas causas" : ERROR_CAUSE_LABELS[c]}
                  </button>
                );
              }
            )}
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#8C95A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar erro ou regra..."
            className="w-full pl-9 pr-3.5 py-2 text-[14px] bg-[#F6F7F9] rounded-xl focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#164E3F]"
          />
        </div>
      </div>

      {/* Active Recall Error Cards */}
      {errorNotes.length === 0 ? (
        <div className="p-9 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] text-center space-y-3">
          <div className="text-[16px] font-bold text-[#2B3445]">
            Seu caderno de erros está vazio
          </div>
          <p className="text-[14px] text-[#5E687B] max-w-md mx-auto">
            Errou uma questão? Anote em 10 segundos o que caiu e a regra correta — cada erro fica ligado ao assunto e aparece pronto nas suas revisões.
          </p>
          <div className="pt-1">
            <TactileButton
              variant="primary"
              size="md"
              onClick={() => openErrorModal()}
            >
              <Plus className="w-4 h-4" />
              Anotar primeiro erro
            </TactileButton>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#F6F7F9] text-center space-y-3">
          <div className="text-[15px] font-semibold text-[#2B3445]">
            Nenhum erro encontrado com esses filtros
          </div>
          <TactileButton
            variant="secondary"
            size="sm"
            onClick={() => {
              setSearch("");
              setCauseFilter("all");
              setStatusFilter("all");
            }}
          >
            Limpar filtros
          </TactileButton>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((note) => {
            const topic = topicMap.get(note.topicId);
            const isRevealed = Boolean(revealed[note.id]) || note.resolved;
            return (
              <motion.div
                key={note.id}
                layout
                transition={TRANSITION_FAST}
                className="p-5 rounded-2xl bg-white border border-[#E5E8EE] surface-elevated card-hover space-y-3.5"
              >
                {/* Top Metadata */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <div className="flex flex-wrap items-center gap-2">
                    {topic && (
                      <button
                        type="button"
                        onClick={() => openTopicDrawer(topic.id)}
                        className="inline-flex items-center gap-2 hover:underline cursor-pointer"
                      >
                        <span className="font-mono font-semibold text-[#144A3C]">
                          {topic.code}
                        </span>
                        <span className="font-semibold text-[#4B5563]">
                          {topic.title}
                        </span>
                      </button>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F6F7F9] text-[#5E687B] text-xs font-medium">
                      {ERROR_CAUSE_LABELS[note.cause]}
                    </span>
                    {note.questionUrl &&
                      (/^https?:\/\//i.test(note.questionUrl) ? (
                        <a
                          href={note.questionUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EDF7F3] text-[#144A3C] text-xs font-mono font-semibold hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Abrir questão
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F3F5F7] text-[#4B5563] text-xs font-mono font-semibold">
                          <Hash className="w-3 h-3" />
                          {note.questionUrl}
                        </span>
                      ))}
                  </div>
                  <span className="font-mono text-xs text-[#6B7280] tabular-nums flex items-center gap-2.5">
                    <span>{formatShortDateBR(note.createdAt.slice(0, 10))}</span>
                    <span>
                      {note.reviewedCount}{" "}
                      {note.reviewedCount === 1 ? "revisão" : "revisões"}
                    </span>
                  </span>
                </div>

                {/* Question / Mistake Prompt */}
                <div className="text-[15.5px] font-bold tracking-[-0.015em] text-[#0F1419] leading-relaxed">
                  {note.questionSummary}
                </div>

                {/* Attached Screenshot Thumbnail */}
                {note.imageData && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setLightboxImage(note.imageData)}
                      className="group relative rounded-xl border border-[#E2E6EE] overflow-hidden bg-[#F8F9FB] p-1.5 hover:border-[#164E3F] transition-colors cursor-zoom-in"
                      title="Clique para ampliar o print"
                    >
                      <img
                        src={note.imageData}
                        alt="Print da questão"
                        className="max-h-44 max-w-full rounded-lg object-contain"
                      />
                    </button>
                  </div>
                )}

                {/* Active Recall Correction Reveal */}
                <AnimatePresence initial={false}>
                  {isRevealed && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={TRANSITION_FAST}
                      className="overflow-hidden"
                    >
                      <div className="p-4 rounded-xl bg-[#EDF7F3] border border-[#C5E2D7] text-[14.5px] text-[#1F2937] leading-relaxed">
                        <span className="text-xs font-bold uppercase tracking-wide text-[#144A3C] block mb-1">
                          Regra / Correção
                        </span>
                        {note.correction}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!note.resolved && (
                      <TactileButton
                        variant="secondary"
                        size="sm"
                        onClick={() => toggleReveal(note.id)}
                      >
                        {isRevealed ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            Ocultar regra
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            Ver regra / correção
                          </>
                        )}
                      </TactileButton>
                    )}

                    {!note.resolved && (
                      <TactileButton
                        variant="soft"
                        size="sm"
                        onClick={() => handleReviewIncrement(note.id)}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Revisei (+1)
                      </TactileButton>
                    )}

                    <TactileButton
                      variant={note.resolved ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() =>
                        handleToggleResolved(note.id, !note.resolved)
                      }
                    >
                      <Check className="w-3.5 h-3.5 text-[#2F7A5E]" />
                      {note.resolved ? "Reabrir erro" : "Dominado"}
                    </TactileButton>
                  </div>

                  {confirmDeleteId === note.id ? (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-[#9F3D52]">
                        Excluir?
                      </span>
                      <TactileButton
                        variant="danger"
                        size="xs"
                        onClick={() => {
                          removeErrorNote(note.id);
                          setConfirmDeleteId(null);
                        }}
                      >
                        Sim
                      </TactileButton>
                      <TactileButton
                        variant="ghost"
                        size="xs"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Não
                      </TactileButton>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(note.id)}
                      aria-label="Excluir erro"
                      className="p-2 rounded-lg text-[#8C95A6] hover:text-[#9F3D52] hover:bg-[#FDF3F5] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Lightbox for full-size screenshot inspection */}
      <AnimatePresence>
        {lightboxImage && (
          <div
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-[70] bg-[#0F1419]/80 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-8 cursor-zoom-out"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Fechar imagem"
              className="fixed top-5 right-5 p-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.img
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={TRANSITION_FAST}
              src={lightboxImage}
              alt="Print ampliado da questão"
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[88vh] rounded-2xl shadow-2xl bg-white p-2 cursor-default"
            />
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
