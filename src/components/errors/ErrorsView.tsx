"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Download,
  FileText,
  Printer,
  FileCode2,
  Layers,
  Globe,
  Pencil,
} from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "../StudyProvider";
import {
  ERROR_CAUSE_LABELS,
  ErrorCause,
  ErrorNoteWithContext,
} from "@/lib/types";
import { formatShortDateBR } from "@/lib/study-engine";
import {
  exportErrorsToAnkiCSV,
  exportErrorsToMarkdown,
  exportErrorsToWordDoc,
  printErrorsAsPDF,
} from "@/lib/error-export";
import {
  PageHeader,
  PageTransition,
  SegmentedControl,
  TactileButton,
  TRANSITION_FAST,
} from "../ui/MotionPrimitives";

type StatusFilter = "open" | "resolved" | "all";
type ScopeFilter = "current" | "all";

export function ErrorsView() {
  const {
    activeExam,
    exams,
    topics,
    errorNotes,
    openErrorModal,
    openTopicDrawer,
    patchErrorNote,
    removeErrorNote,
    notify,
  } = useStudy();

  const [scope, setScope] = useState<ScopeFilter>("current");
  const [globalNotes, setGlobalNotes] = useState<ErrorNoteWithContext[]>([]);
  const [loadingGlobal, setLoadingGlobal] = useState(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("open");
  const [causeFilter, setCauseFilter] = useState<ErrorCause | "all">("all");
  const [search, setSearch] = useState("");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  const topicMap = useMemo(
    () => new Map(topics.map((t) => [t.id, t])),
    [topics]
  );

  const fetchGlobalNotes = useCallback(async () => {
    setLoadingGlobal(true);
    try {
      const res = await fetch("/api/errors?scope=all", { cache: "no-store" });
      if (!res.ok) throw new Error("Não foi possível carregar o acervo global.");
      const data = (await res.json()) as { errorNotes: ErrorNoteWithContext[] };
      setGlobalNotes(data.errorNotes ?? []);
    } catch {
      notify("Não foi possível carregar erros de todos os concursos.", "error");
      setScope("current");
    } finally {
      setLoadingGlobal(false);
    }
  }, [notify]);

  useEffect(() => {
    if (scope === "all") {
      void fetchGlobalNotes();
    }
  }, [scope, fetchGlobalNotes, errorNotes]);

  // Close export dropdown on outside click or Escape
  useEffect(() => {
    if (!exportMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExportMenuOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [exportMenuOpen]);

  // Unify current exam notes and global notes into one clean ErrorNoteWithContext shape
  const sourceNotes: ErrorNoteWithContext[] = useMemo(() => {
    if (scope === "all") return globalNotes;
    return errorNotes.map((n) => {
      const t = topicMap.get(n.topicId);
      return {
        ...n,
        examName: activeExam.name,
        examBoard: activeExam.board,
        topicCode: t?.code ?? "",
        topicTitle: t?.title ?? "Assunto",
        topicDiscipline: t?.discipline ?? "Geral",
      };
    });
  }, [scope, globalNotes, errorNotes, topicMap, activeExam]);

  const stats = useMemo(() => {
    const openCount = sourceNotes.filter((e) => !e.resolved).length;
    const resolvedCount = sourceNotes.filter((e) => e.resolved).length;
    const totalReviews = sourceNotes.reduce((a, e) => a + e.reviewedCount, 0);
    return { openCount, resolvedCount, totalReviews };
  }, [sourceNotes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceNotes.filter((e) => {
      if (statusFilter === "open" && e.resolved) return false;
      if (statusFilter === "resolved" && !e.resolved) return false;
      if (causeFilter !== "all" && e.cause !== causeFilter) return false;
      if (q) {
        const hay = `${e.questionSummary} ${e.correction} ${e.questionUrl ?? ""} ${
          e.topicCode
        } ${e.topicTitle} ${e.topicDiscipline} ${e.examName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sourceNotes, statusFilter, causeFilter, search]);

  function toggleReveal(id: string) {
    setRevealed((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleReviewIncrement(id: string) {
    await patchErrorNote(id, { incrementReview: true });
    if (scope === "all") {
      setGlobalNotes((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, reviewedCount: n.reviewedCount + 1 } : n
        )
      );
    }
    notify("Revisão do erro contabilizada (+1).", "success");
  }

  async function handleToggleResolved(id: string, nextResolved: boolean) {
    await patchErrorNote(id, { resolved: nextResolved });
    if (scope === "all") {
      setGlobalNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, resolved: nextResolved } : n))
      );
    }
    notify(
      nextResolved ? "Erro marcado como dominado!" : "Erro reaberto para revisão.",
      nextResolved ? "success" : "info"
    );
  }

  async function handleDelete(id: string) {
    await removeErrorNote(id);
    if (scope === "all") {
      setGlobalNotes((prev) => prev.filter((n) => n.id !== id));
    }
    setConfirmDeleteId(null);
  }

  function handleExport(format: "word" | "pdf" | "md" | "anki") {
    const targetNotes = filtered.length > 0 ? filtered : sourceNotes;
    if (targetNotes.length === 0) {
      notify("Nenhum erro para exportar ainda.", "info");
      setExportMenuOpen(false);
      return;
    }

    const meta = {
      title: scope === "all" ? "Acervo Geral de Concursos" : activeExam.name,
      subtitle:
        scope === "all"
          ? "Todos os concursos salvos"
          : activeExam.board,
      includeExamBadge: scope === "all",
    };

    if (format === "word") {
      exportErrorsToWordDoc(targetNotes, meta);
      notify("Caderno exportado para Word (.doc)!", "success");
    } else if (format === "pdf") {
      printErrorsAsPDF(targetNotes, meta);
    } else if (format === "md") {
      exportErrorsToMarkdown(targetNotes, meta);
      notify("Markdown (.md) exportado para Notion/Obsidian!", "success");
    } else {
      exportErrorsToAnkiCSV(targetNotes, meta);
      notify("Flashcards (.csv) exportados para o Anki!", "success");
    }
    setExportMenuOpen(false);
  }

  const exportCount = filtered.length > 0 ? filtered.length : sourceNotes.length;

  return (
    <PageTransition className="space-y-8">
      <PageHeader
        title="Caderno de erros"
        subtitle="Digitalize suas pegadinhas para revisar agora e levar seu acervo para outras provas."
        actions={
          <div className="flex items-center gap-2.5">
            {/* Export Dropdown */}
            <div ref={exportMenuRef} className="relative">
              <TactileButton
                variant="secondary"
                size="md"
                onClick={() => setExportMenuOpen((v) => !v)}
                disabled={sourceNotes.length === 0}
                aria-expanded={exportMenuOpen}
                title="Exportar seu caderno de erros"
              >
                <Download className="w-4 h-4" />
                Exportar
              </TactileButton>

              <AnimatePresence>
                {exportMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={TRANSITION_FAST}
                    className="absolute left-0 sm:left-auto sm:right-0 mt-2 z-40 w-64 max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-[#DCE2EA] shadow-[0_18px_48px_rgba(15,20,25,0.16)] p-1.5 space-y-0.5"
                  >
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                      Exportar {exportCount}{" "}
                      {exportCount === 1 ? "registro" : "registros"}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleExport("word")}
                      className="w-full px-3 py-2.5 rounded-xl hover:bg-[#F3F6F5] flex items-start gap-2.5 text-left transition-colors cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[#164E3F] shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[13.5px] font-semibold text-[#0F1419]">
                          Word (.doc)
                        </div>
                        <div className="text-[11.5px] text-[#6B7280]">
                          Abre no Word/Google Docs com prints
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport("pdf")}
                      className="w-full px-3 py-2.5 rounded-xl hover:bg-[#F3F6F5] flex items-start gap-2.5 text-left transition-colors cursor-pointer"
                    >
                      <Printer className="w-4 h-4 text-[#164E3F] shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[13.5px] font-semibold text-[#0F1419]">
                          PDF / Imprimir
                        </div>
                        <div className="text-[11.5px] text-[#6B7280]">
                          Apostila limpa para revisão ou véspera
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport("md")}
                      className="w-full px-3 py-2.5 rounded-xl hover:bg-[#F3F6F5] flex items-start gap-2.5 text-left transition-colors cursor-pointer"
                    >
                      <FileCode2 className="w-4 h-4 text-[#164E3F] shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[13.5px] font-semibold text-[#0F1419]">
                          Markdown (.md)
                        </div>
                        <div className="text-[11.5px] text-[#6B7280]">
                          Pronto para Notion ou Obsidian
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport("anki")}
                      className="w-full px-3 py-2.5 rounded-xl hover:bg-[#F3F6F5] flex items-start gap-2.5 text-left transition-colors cursor-pointer"
                    >
                      <Layers className="w-4 h-4 text-[#164E3F] shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[13.5px] font-semibold text-[#0F1419]">
                          Anki (.csv)
                        </div>
                        <div className="text-[11.5px] text-[#6B7280]">
                          Flashcards Frente e Verso com tags
                        </div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <TactileButton
              variant="primary"
              size="md"
              onClick={() => openErrorModal()}
            >
              <Plus className="w-4 h-4" />
              Anotar erro
            </TactileButton>
          </div>
        }
      />

      {/* Summary Boxes */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4 tabular-nums">
        <div className="p-3 sm:p-4 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover">
          <div className="text-[11.5px] sm:text-[13px] font-medium text-[#556070] leading-tight">
            Em aberto
          </div>
          <div className="text-[22px] sm:text-[26px] font-extrabold text-[#0F1419] mt-1 leading-none">
            {stats.openCount}
          </div>
        </div>
        <div className="p-3 sm:p-4 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover">
          <div className="text-[11.5px] sm:text-[13px] font-medium text-[#556070] leading-tight">
            Dominados
          </div>
          <div className="text-[22px] sm:text-[26px] font-extrabold text-[#164E3F] mt-1 leading-none">
            {stats.resolvedCount}
          </div>
        </div>
        <div className="p-3 sm:p-4 rounded-2xl bg-white border border-[#E2E6EE] surface-elevated card-hover">
          <div className="text-[11.5px] sm:text-[13px] font-medium text-[#556070] leading-tight">
            Revisões
          </div>
          <div className="text-[22px] sm:text-[26px] font-extrabold text-[#0F1419] mt-1 leading-none">
            {stats.totalReviews}
          </div>
        </div>
      </div>

      {/* Filters & Cross-Exam Global Scope */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {exams.length > 1 && (
              <SegmentedControl
                layoutId="errors-scope-filter"
                value={scope}
                onChange={setScope}
                options={[
                  { value: "current", label: activeExam.name },
                  { value: "all", label: "Todos os concursos" },
                ]}
              />
            )}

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
          </div>

          <div className="flex items-center gap-2 w-full lg:w-auto">
            {exams.length === 1 && (
              <button
                type="button"
                onClick={() =>
                  setScope((prev) => (prev === "all" ? "current" : "all"))
                }
                className={clsx(
                  "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0",
                  scope === "all"
                    ? "bg-[#EDF7F3] border-[#C5E2D7] text-[#144A3C]"
                    : "bg-white border-[#E2E6EE] text-[#556070] hover:bg-[#F6F7F9]"
                )}
                title="Exibir erros de todos os seus concursos juntos"
              >
                <Globe className="w-3.5 h-3.5" />
                Acervo global
              </button>
            )}

            <div className="relative flex-1 lg:w-72">
              <Search className="w-4 h-4 text-[#8C95A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar erro, regra ou disciplina..."
                className="w-full pl-9 pr-3.5 py-2 text-[14px] bg-[#F6F7F9] rounded-xl focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#164E3F]"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:overflow-visible">
          {(
            [
              "all",
              "pegadinha_banca",
              "lacuna_teorica",
              "esquecimento",
              "falta_atencao",
            ] as const
          ).map((c) => {
            const active = causeFilter === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCauseFilter(c)}
                className={clsx(
                  "px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0",
                  active
                    ? "bg-[#EDF7F3] text-[#144A3C]"
                    : "text-[#556070] hover:bg-[#F6F7F9]"
                )}
              >
                {c === "all" ? "Todas causas" : ERROR_CAUSE_LABELS[c]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Recall Error Cards */}
      {loadingGlobal ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-32 rounded-2xl bg-[#F6F7F9]" />
          <div className="h-32 rounded-2xl bg-[#F6F7F9]" />
        </div>
      ) : sourceNotes.length === 0 ? (
        <div className="p-9 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] text-center space-y-3">
          <div className="text-[16px] font-bold text-[#2B3445]">
            Seu caderno de erros está vazio
          </div>
          <p className="text-[14px] text-[#5E687B] max-w-md mx-auto">
            Errou uma questão? Anote em 10 segundos o que caiu e a regra correta — cada erro fica salvo na nuvem e pronto para exportar ou levar para outras provas.
          </p>
          <div className="pt-1">
            <TactileButton
              variant="primary"
              size="md"
              onClick={() => openErrorModal()}
            >
              <Plus className="w-4 h-4" />
              Registrar primeiro erro
            </TactileButton>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#F6F7F9] text-center space-y-2.5">
          <p className="text-[14.5px] text-[#5E687B]">
            Nenhum erro encontrado com os filtros selecionados.
          </p>
          <TactileButton
            variant="secondary"
            size="sm"
            onClick={() => {
              setStatusFilter("all");
              setCauseFilter("all");
              setSearch("");
            }}
          >
            Limpar filtros
          </TactileButton>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((note) => {
            const isFromCurrentExam = note.examId === activeExam.id;
            const isRevealed = Boolean(revealed[note.id]) || note.resolved;
            return (
              <motion.div
                key={note.id}
                layout
                transition={TRANSITION_FAST}
                className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E8EE] surface-elevated card-hover space-y-3.5"
              >
                {/* Top Metadata */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <div className="flex flex-wrap items-center gap-2">
                    {scope === "all" && (
                      <span className="px-2 py-0.5 rounded-md bg-[#164E3F] text-white text-[11px] font-semibold">
                        {note.examName}
                      </span>
                    )}
                    {isFromCurrentExam ? (
                      <button
                        type="button"
                        onClick={() => openTopicDrawer(note.topicId)}
                        className="inline-flex items-center gap-2 hover:underline cursor-pointer"
                      >
                        <span className="font-mono font-semibold text-[#144A3C]">
                          {note.topicCode}
                        </span>
                        <span className="font-semibold text-[#4B5563]">
                          {note.topicTitle}
                        </span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        <span className="font-mono font-semibold text-[#144A3C]">
                          {note.topicCode}
                        </span>
                        <span className="font-semibold text-[#4B5563]">
                          {note.topicTitle}
                        </span>
                      </span>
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
                <div className="text-[15.5px] font-bold tracking-[-0.015em] text-[#0F1419] leading-relaxed whitespace-pre-line break-words">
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
                      <div className="p-4 rounded-xl bg-[#EDF7F3] border border-[#C5E2D7] text-[14.5px] text-[#1F2937] leading-relaxed whitespace-pre-line break-words">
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
                        onClick={() => handleDelete(note.id)}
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
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openErrorModal(note.topicId, note)}
                        aria-label="Editar erro"
                        title="Editar registro"
                        className="p-2 rounded-lg text-[#8C95A6] hover:text-[#164E3F] hover:bg-[#EDF7F3] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(note.id)}
                        aria-label="Excluir erro"
                        title="Excluir registro"
                        className="p-2 rounded-lg text-[#8C95A6] hover:text-[#9F3D52] hover:bg-[#FDF3F5] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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
              className="fixed top-[max(1.25rem,env(safe-area-inset-top))] right-4 sm:right-5 w-11 h-11 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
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
              className="max-w-full max-h-[85dvh] rounded-2xl shadow-2xl bg-white p-2 cursor-default"
            />
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
