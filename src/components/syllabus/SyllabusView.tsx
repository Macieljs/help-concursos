"use client";

import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  Plus,
  Download,
  Upload,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "../StudyProvider";
import {
  exportTopicsToCSV,
  MAX_CSV_BYTES,
  parseTopicsFromCSV,
} from "@/lib/csv";
import { downloadCSVTemplate, slugify, triggerDownload } from "@/lib/download";
import { formatHours, getExamWaves, shortenWave } from "@/lib/study-engine";
import { Topic } from "@/lib/types";
import {
  PageHeader,
  PageTransition,
  TactileButton,
  TRANSITION_FAST,
} from "../ui/MotionPrimitives";
import { AccuracyPill } from "../ui/Badges";
import { NewTopicModal } from "../NewTopicModal";

export function SyllabusView() {
  const {
    activeExam,
    topics,
    settings,
    openLogModal,
    openTopicDrawer,
    importCSV,
    notify,
  } = useStudy();

  const [search, setSearch] = useState("");
  const [quickFilter, setQuickFilter] = useState<string>("all");
  const [showDiscarded, setShowDiscarded] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [newTopicOpen, setNewTopicOpen] = useState(false);
  const [pendingCsv, setPendingCsv] = useState<{
    fileName: string;
    csvText: string;
    count: number;
  } | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { allWaves, hasLacunas } = useMemo(() => getExamWaves(topics), [topics]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return topics.filter((t) => {
      if (!showDiscarded && t.status === "Descartada") return false;
      if (quickFilter === "__lacunas__") {
        if (!t.block.toLowerCase().includes("lacuna")) return false;
      } else if (quickFilter !== "all" && t.wave !== quickFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${t.code} ${t.title} ${t.discipline} ${t.strategyNotes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [topics, search, quickFilter, showDiscarded]);

  // Clean Discipline Accordion Groups (directly inspired by user's reference layout)
  const disciplineGroups = useMemo(() => {
    const map = new Map<string, Topic[]>();
    for (const t of filtered) {
      const list = map.get(t.discipline) ?? [];
      list.push(t);
      map.set(t.discipline, list);
    }
    return Array.from(map.entries()).map(([discipline, items]) => {
      const est = items.reduce((a, x) => a + x.estimatedHours, 0);
      const done = items.reduce(
        (a, x) => a + Math.min(x.studiedHours, x.estimatedHours),
        0
      );
      const completedCount = items.filter(
        (x) => x.status === "Em Revisão" || x.status === "Dominada"
      ).length;
      const pct =
        est > 0
          ? Math.min(100, Math.round((done / est) * 100))
          : items.length > 0
          ? Math.round((completedCount / items.length) * 100)
          : 0;
      return { discipline, items, pct };
    });
  }, [filtered]);

  function toggleGroup(discipline: string) {
    setCollapsed((prev) => ({ ...prev, [discipline]: !prev[discipline] }));
  }

  function handleExportCSV() {
    const blob = new Blob([exportTopicsToCSV(topics)], {
      type: "text/csv;charset=utf-8;",
    });
    const slug = slugify(activeExam.name) || "edital";
    triggerDownload(
      blob,
      `help-concursos-${slug}-${new Date().toISOString().slice(0, 10)}.csv`
    );
    notify("CSV exportado.");
  }

  function handleDownloadTemplate() {
    downloadCSVTemplate();
    notify("Modelo CSV baixado!", "info");
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > MAX_CSV_BYTES) {
        notify("Arquivo excede o limite de 2MB.", "error");
        return;
      }
      const text = await file.text();
      const preview = parseTopicsFromCSV(text);
      if (preview.length === 0) {
        notify(
          "CSV inválido ou vazio",
          "error",
          "Verifique se o arquivo usa vírgula e possui cabeçalho na 1ª linha."
        );
        return;
      }
      setPendingCsv({
        fileName: file.name,
        csvText: text,
        count: preview.length,
      });
    } catch {
      notify("Não foi possível ler o arquivo selecionado.", "error");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function confirmImport(mode: "merge" | "replace") {
    if (!pendingCsv) return;
    setImporting(true);
    try {
      await importCSV(pendingCsv.csvText, mode);
      setPendingCsv(null);
    } finally {
      setImporting(false);
    }
  }

  const chips: { id: string; label: string }[] = [
    { id: "all", label: "Todos" },
    ...allWaves.map((w) => ({ id: w, label: shortenWave(w) })),
    ...(hasLacunas ? [{ id: "__lacunas__", label: "Lacunas (material)" }] : []),
  ];

  const discardedCount = useMemo(
    () => topics.filter((t) => t.status === "Descartada").length,
    [topics]
  );

  return (
    <PageTransition className="space-y-7">
      {/* Separated Header Band */}
      <PageHeader
        title="Edital"
        subtitle={`${filtered.length} assuntos organizados por disciplina. Clique em um assunto para ver detalhes e estratégia.`}
        actions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileSelected}
              className="hidden"
            />
            <TactileButton
              variant="secondary"
              size="md"
              onClick={() => fileInputRef.current?.click()}
              title="Importar CSV"
            >
              <Upload className="w-4 h-4" />
              Importar
            </TactileButton>
            <TactileButton
              variant="secondary"
              size="md"
              onClick={handleExportCSV}
              title="Exportar CSV"
            >
              <Download className="w-4 h-4" />
              Exportar
            </TactileButton>
            <TactileButton
              variant="primary"
              size="md"
              onClick={() => setNewTopicOpen(true)}
            >
              <Plus className="w-4 h-4" />
              Novo assunto
            </TactileButton>
          </>
        }
      />

      {/* Minimal Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#ECEEF2]">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:overflow-visible">
          {chips.map((c) => {
            const active = quickFilter === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setQuickFilter(c.id)}
                className={clsx(
                  "px-3.5 py-2 rounded-full text-[13px] sm:text-[13.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0",
                  active
                    ? "bg-[#EDF7F3] text-[#144A3C]"
                    : "text-[#556070] hover:bg-[#F6F7F9] hover:text-[#1F2937]"
                )}
              >
                {c.label}
              </button>
            );
          })}
          {discardedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowDiscarded((v) => !v)}
              className="px-3 py-2 text-[13px] sm:text-[13.5px] text-[#8C95A6] hover:text-[#2B3445] cursor-pointer whitespace-nowrap shrink-0"
            >
              {showDiscarded ? "Ocultar cortadas" : `+ Cortadas (${discardedCount})`}
            </button>
          )}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#8C95A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar assunto..."
            className="w-full pl-9 pr-3.5 py-2 text-[14px] bg-[#F6F7F9] rounded-xl focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#164E3F]"
          />
        </div>
      </div>

      {/* Inline CSV Import Confirmation Banner */}
      <AnimatePresence>
        {pendingCsv && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={TRANSITION_FAST}
            className="p-4 rounded-2xl bg-[#FDF3F5] border border-[#F5D5DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="text-[13.5px] text-[#2B3445]">
              <strong>{pendingCsv.count} assuntos</strong> prontos em{" "}
              <span className="font-medium text-[#9F3D52]">
                {pendingCsv.fileName}
              </span>
              . Como deseja importar?
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <TactileButton
                variant="primary"
                size="xs"
                disabled={importing}
                onClick={() => confirmImport("merge")}
              >
                {importing ? "Importando..." : "Mesclar (manter progresso)"}
              </TactileButton>
              <TactileButton
                variant="danger"
                size="xs"
                disabled={importing}
                onClick={() => confirmImport("replace")}
              >
                Substituir tudo
              </TactileButton>
              <TactileButton
                variant="ghost"
                size="xs"
                disabled={importing}
                onClick={() => setPendingCsv(null)}
              >
                Cancelar
              </TactileButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clean Collapsible Discipline Accordions (matching reference image rhythm) */}
      <div className="space-y-7">
        {disciplineGroups.map((group) => {
          const isCollapsed = Boolean(collapsed[group.discipline]);
          return (
            <section key={group.discipline} className="space-y-3">
              {/* Discipline Header */}
              <button
                type="button"
                onClick={() => toggleGroup(group.discipline)}
                className="w-full flex items-center justify-between gap-4 py-1 text-left group cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isCollapsed ? (
                    <ChevronDown className="w-4 h-4 text-[#8C95A6] shrink-0" />
                  ) : (
                    <ChevronUp className="w-4 h-4 text-[#8C95A6] shrink-0" />
                  )}
                  <h2 className="text-[17px] font-bold text-[#1F2937] group-hover:text-[#164E3F] transition-colors truncate">
                    {group.discipline}
                  </h2>
                </div>

                {/* Right-aligned quiet completion indicator with hairline underline */}
                <div className="shrink-0 text-right">
                  <div className="text-[13.5px] text-[#556070] tabular-nums">
                    <strong className="font-semibold text-[#1F2937]">
                      {group.pct}%
                    </strong>{" "}
                    concluído
                  </div>
                  <div className="w-24 h-[2.5px] bg-[#E6ECE9] rounded-full mt-1 overflow-hidden ml-auto">
                    <div
                      style={{ width: `${group.pct}%` }}
                      className="h-full bg-[#164E3F] transition-all duration-300"
                    />
                  </div>
                </div>
              </button>

              {/* Soft Neutral Topic Strips */}
              <AnimatePresence initial={false}>
                {!isCollapsed && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={TRANSITION_FAST}
                    className="space-y-2.5 overflow-hidden"
                  >
                    {group.items.map((t) => {
                      const isDone =
                        t.status === "Dominada" || t.status === "Em Revisão";
                      return (
                        <div
                          key={t.id}
                          onClick={() => openTopicDrawer(t.id)}
                          className="group/row px-3.5 sm:px-5 py-3.5 sm:py-4 rounded-xl bg-[#F6F7F9] border border-transparent hover:bg-white hover:border-[#E5E8EE] surface-interactive cursor-pointer flex items-center justify-between gap-3 sm:gap-4"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={clsx(
                                  "w-2 h-2 rounded-full shrink-0",
                                  isDone
                                    ? "bg-[#2A7B65]"
                                    : t.priority === 1
                                    ? "bg-[#164E3F]"
                                    : "bg-[#CBD1DC]"
                                )}
                              />
                              <span
                                className={clsx(
                                  "text-[14.5px] sm:text-[15.5px] font-semibold truncate",
                                  t.status === "Descartada"
                                    ? "text-[#8C95A6] line-through"
                                    : "text-[#2B3445]"
                                )}
                              >
                                {t.title}
                              </span>
                            </div>

                            {t.strategyNotes && (
                              <p className="text-[13px] sm:text-[14px] text-[#5E687B] truncate pl-4.5">
                                {t.strategyNotes}
                              </p>
                            )}

                            <div className="sm:hidden flex items-center gap-2 pl-4.5 font-mono text-[11.5px] text-[#6E7789] tabular-nums">
                              <span>{t.code}</span>
                              <span>·</span>
                              <span>
                                {formatHours(t.studiedHours)} /{" "}
                                {formatHours(t.estimatedHours)}
                              </span>
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-2 sm:gap-3 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {t.questionsDone > 0 && (
                              <AccuracyPill
                                done={t.questionsDone}
                                correct={t.questionsCorrect}
                                target={settings.accuracyTarget}
                              />
                            )}
                            <span className="hidden sm:inline text-[13.5px] text-[#6E7789] tabular-nums">
                              {formatHours(t.studiedHours)} /{" "}
                              {formatHours(t.estimatedHours)}
                            </span>
                            {t.status !== "Descartada" && (
                              <button
                                type="button"
                                onClick={() => openLogModal({ topicId: t.id })}
                                aria-label={`Registrar estudo de ${t.title}`}
                                title="Registrar estudo"
                                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#8490A0] hover:text-[#144A3C] hover:bg-[#EDF7F3] transition-colors cursor-pointer"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}

        {disciplineGroups.length === 0 && (
          <div className="py-12 rounded-2xl bg-[#F6F7F9] text-center space-y-3">
            <div className="text-[15px] font-semibold text-[#2B3445]">
              {topics.length === 0
                ? "Este concurso ainda não tem assuntos no edital"
                : "Nenhum assunto encontrado"}
            </div>
            <p className="text-[13.5px] text-[#5E687B]">
              {topics.length === 0
                ? "Importe seu CSV, baixe o modelo pronto ou adicione assuntos manualmente."
                : "Tente outro termo ou limpe os filtros ativos."}
            </p>
            {topics.length === 0 ? (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <TactileButton
                  variant="primary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Importar CSV
                </TactileButton>
                <TactileButton
                  variant="secondary"
                  size="sm"
                  onClick={handleDownloadTemplate}
                >
                  <Download className="w-3.5 h-3.5" />
                  Baixar modelo CSV
                </TactileButton>
                <TactileButton
                  variant="ghost"
                  size="sm"
                  onClick={() => setNewTopicOpen(true)}
                >
                  + Adicionar manual
                </TactileButton>
              </div>
            ) : (
              (search || quickFilter !== "all") && (
                <TactileButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setQuickFilter("all");
                  }}
                >
                  Limpar filtros
                </TactileButton>
              )
            )}
          </div>
        )}
      </div>

      <NewTopicModal open={newTopicOpen} onClose={() => setNewTopicOpen(false)} />
    </PageTransition>
  );
}
