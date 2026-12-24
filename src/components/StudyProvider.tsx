"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";
import { clsx } from "clsx";
import { DEFAULT_EXAM, DEFAULT_SETTINGS } from "@/lib/seed-data";
import { isNetworkError, parseApiError } from "@/lib/errors";
import {
  BootstrapData,
  CreateErrorNoteInput,
  CreateExamInput,
  CreateSessionInput,
  CreateTopicInput,
  ErrorCause,
  ErrorNote,
  Exam,
  REVIEW_STAGE_META,
  SessionType,
  StudySession,
  StudySettings,
  Topic,
} from "@/lib/types";
import { TRANSITION_FAST } from "./ui/MotionPrimitives";

interface QuickLogPreset {
  topicId?: string;
  studyDate?: string;
  sessionType?: SessionType;
  durationMinutes?: number;
}

export type ToastKind = "success" | "warning" | "error" | "info";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastMessage {
  id: string;
  text: string;
  detail?: string;
  kind: ToastKind;
  action?: ToastAction;
}

interface StudyContextValue {
  exams: Exam[];
  activeExam: Exam;
  topics: Topic[];
  sessions: StudySession[];
  settings: StudySettings;
  errorNotes: ErrorNote[];
  storageMode: "neon" | "local-json";
  loading: boolean;
  error: string | null;
  isOffline: boolean;
  refresh: (targetExamId?: string) => Promise<void>;
  switchExam: (examId: string) => Promise<void>;
  createExam: (input: CreateExamInput) => Promise<void>;
  updateExam: (
    id: string,
    patch: { name?: string; board?: string; examDate?: string | null }
  ) => Promise<void>;
  deleteExam: (id: string) => Promise<void>;
  logSession: (input: CreateSessionInput) => Promise<void>;
  removeSession: (id: string) => Promise<void>;
  patchTopic: (id: string, patch: Record<string, unknown>) => Promise<void>;
  addTopic: (input: CreateTopicInput) => Promise<void>;
  removeTopic: (id: string) => Promise<void>;
  addErrorNote: (input: CreateErrorNoteInput) => Promise<void>;
  patchErrorNote: (
    id: string,
    patch: {
      questionSummary?: string;
      correction?: string;
      cause?: ErrorCause;
      questionUrl?: string;
      imageData?: string | null;
      resolved?: boolean;
      incrementReview?: boolean;
    }
  ) => Promise<void>;
  removeErrorNote: (id: string) => Promise<void>;
  importCSV: (csvText: string, mode: "merge" | "replace") => Promise<number>;
  saveSettings: (patch: Partial<StudySettings>) => Promise<void>;
  logModalOpen: boolean;
  logPreset: QuickLogPreset;
  openLogModal: (preset?: QuickLogPreset) => void;
  closeLogModal: () => void;
  errorModalOpen: boolean;
  errorModalTopicId: string | undefined;
  openErrorModal: (topicId?: string) => void;
  closeErrorModal: () => void;
  examModalOpen: boolean;
  editingExam: Exam | null;
  openExamModal: (exam?: Exam) => void;
  closeExamModal: () => void;
  selectedTopicId: string | null;
  openTopicDrawer: (topicId: string) => void;
  closeTopicDrawer: () => void;
  notify: (
    text: string,
    kind?: ToastKind,
    detail?: string,
    action?: ToastAction
  ) => void;
}

const ACTIVE_EXAM_STORAGE_KEY = "cadencia:activeExamId";

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [exams, setExams] = useState<Exam[]>([DEFAULT_EXAM]);
  const [activeExamId, setActiveExamId] = useState<string>(DEFAULT_EXAM.id);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [settings, setSettings] = useState<StudySettings>(DEFAULT_SETTINGS);
  const [errorNotes, setErrorNotes] = useState<ErrorNote[]>([]);
  const [storageMode, setStorageMode] = useState<"neon" | "local-json">("local-json");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logPreset, setLogPreset] = useState<QuickLogPreset>({});
  const [errorModalOpen, setErrorModalOpen] = useState(false);
  const [errorModalTopicId, setErrorModalTopicId] = useState<string | undefined>(
    undefined
  );
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const activeExamIdRef = useRef<string>(DEFAULT_EXAM.id);
  const latestSettingsRef = useRef<StudySettings>(DEFAULT_SETTINGS);
  const settingsReqIdRef = useRef(0);
  const settingsAbortRef = useRef<AbortController | null>(null);

  const activeExam = useMemo(
    () => exams.find((e) => e.id === activeExamId) ?? exams[0] ?? DEFAULT_EXAM,
    [exams, activeExamId]
  );

  const applyBootstrap = useCallback((data: BootstrapData) => {
    setExams(data.exams.length > 0 ? data.exams : [DEFAULT_EXAM]);
    setActiveExamId(data.activeExamId);
    activeExamIdRef.current = data.activeExamId;
    try {
      window.localStorage.setItem(ACTIVE_EXAM_STORAGE_KEY, data.activeExamId);
    } catch {
      // Ignore storage quota / SSR
    }
    setTopics(data.topics);
    setSessions(data.sessions);
    setErrorNotes(Array.isArray(data.errorNotes) ? data.errorNotes : []);
    latestSettingsRef.current = data.settings;
    setSettings(data.settings);
    setStorageMode(data.storageMode);
    setError(null);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (
      text: string,
      kind: ToastKind = "success",
      detail?: string,
      action?: ToastAction
    ) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, detail, kind, action }]);
      const ttl = action
        ? 7500
        : kind === "error"
        ? 5500
        : kind === "warning"
        ? 4500
        : 3400;
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, ttl);
    },
    []
  );

  const refresh = useCallback(
    async (targetExamId?: string) => {
      const requested = targetExamId ?? activeExamIdRef.current;
      try {
        const qs = requested ? `?examId=${encodeURIComponent(requested)}` : "";
        const res = await fetch(`/api/bootstrap${qs}`, { cache: "no-store" });
        if (!res.ok) {
          const msg = await parseApiError(
            res,
            "Não foi possível carregar seus estudos."
          );
          setError(msg);
          return;
        }
        const data: BootstrapData = await res.json();
        applyBootstrap(data);
      } catch (err) {
        console.error(err);
        const msg = isNetworkError(err)
          ? "Sem conexão com o servidor. Verifique sua internet ou se o servidor local está rodando."
          : "Não foi possível carregar seus estudos.";
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [applyBootstrap]
  );

  useEffect(() => {
    let savedId: string | undefined;
    try {
      savedId = window.localStorage.getItem(ACTIVE_EXAM_STORAGE_KEY) ?? undefined;
    } catch {
      savedId = undefined;
    }
    refresh(savedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchExam = useCallback(
    async (examId: string) => {
      if (examId === activeExamIdRef.current) return;
      setSelectedTopicId(null);
      setLoading(true);
      await refresh(examId);
      const found = exams.find((e) => e.id === examId);
      if (found) notify(`Concurso ativo: ${found.name}`, "info");
    },
    [exams, notify, refresh]
  );

  const createExam = useCallback(
    async (input: CreateExamInput) => {
      try {
        const res = await fetch("/api/exams", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao criar concurso.");
          notify(msg, "error");
          throw new Error(msg);
        }
        const { exam, importedCount, data } = (await res.json()) as {
          exam: Exam;
          importedCount: number;
          data: BootstrapData;
        };
        applyBootstrap(data);
        setSelectedTopicId(null);
        notify(
          `Concurso "${exam.name}" criado!`,
          "success",
          importedCount > 0
            ? `${importedCount} assuntos importados do CSV.`
            : "Agora adicione assuntos ou importe um CSV no Edital."
        );
      } catch (err) {
        if (isNetworkError(err)) {
          const msg = "Sem conexão para criar o concurso.";
          notify(msg, "error");
          throw new Error(msg);
        }
        throw err;
      }
    },
    [applyBootstrap, notify]
  );

  const updateExam = useCallback(
    async (
      id: string,
      patch: { name?: string; board?: string; examDate?: string | null }
    ) => {
      try {
        const res = await fetch(`/api/exams/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao atualizar concurso.");
          notify(msg, "error");
          throw new Error(msg);
        }
        const { exam } = (await res.json()) as { exam: Exam };
        setExams((prev) => prev.map((e) => (e.id === exam.id ? exam : e)));
        notify("Dados do concurso atualizados.", "success");
      } catch (err) {
        if (isNetworkError(err)) {
          notify("Sem conexão para atualizar o concurso.", "error");
        }
        throw err;
      }
    },
    [notify]
  );

  const deleteExam = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/exams/${id}`, { method: "DELETE" });
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao excluir concurso.");
          notify(msg, "error");
          return;
        }
        const { data } = (await res.json()) as { data: BootstrapData };
        applyBootstrap(data);
        setSelectedTopicId(null);
        notify("Concurso excluído.", "info");
      } catch (err) {
        notify(
          isNetworkError(err)
            ? "Sem conexão para excluir o concurso."
            : "Erro ao excluir concurso.",
          "error"
        );
      }
    },
    [applyBootstrap, notify]
  );

  // Browser online/offline awareness
  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const handleOffline = () => {
      setIsOffline(true);
      notify(
        "Você está sem conexão",
        "warning",
        "Novos registros precisam de conexão para salvar."
      );
    };
    const handleOnline = () => {
      setIsOffline(false);
      notify("Conexão restabelecida", "info");
      refresh();
    };
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [notify, refresh]);

  // Global keyboard shortcut: 'N' to open quick study log
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        setLogPreset({});
        setLogModalOpen(true);
      } else if (e.key === "Escape") {
        setLogModalOpen(false);
        setErrorModalOpen(false);
        setExamModalOpen(false);
        setSelectedTopicId(null);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const logSession = useCallback(
    async (input: CreateSessionInput) => {
      try {
        const res = await fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao registrar sessão.");
          notify(msg, "error");
          throw new Error(msg);
        }
        const { session, topic } = (await res.json()) as {
          session: StudySession;
          topic: Topic;
        };
        setSessions((prev) => [session, ...prev]);
        setTopics((prev) => prev.map((t) => (t.id === topic.id ? topic : t)));

        const stageLabel = REVIEW_STAGE_META[topic.reviewStage]?.label;
        const baseDetail =
          input.sessionType === "revisao"
            ? topic.nextReviewAt
              ? `Próxima revisão em ${topic.nextReviewAt.split("-").reverse().slice(0, 2).join("/")} (${stageLabel}).`
              : "Revisão registrada."
            : input.markTheoryCompleted && topic.nextReviewAt
            ? "Teoria concluída — revisão de 24h agendada."
            : topic.status === "Em Andamento"
            ? "Disciplina avançou no ciclo; assunto mantido em andamento."
            : undefined;

        const wrongCount = Math.max(0, input.questionsDone - input.questionsCorrect);
        if (wrongCount > 0) {
          const errorPrompt = `Você errou ${wrongCount} ${
            wrongCount === 1 ? "questão" : "questões"
          }.`;
          notify(
            `Estudo salvo em ${topic.code}`,
            "success",
            baseDetail ? `${baseDetail} ${errorPrompt}` : errorPrompt,
            {
              label: "Anotar no caderno",
              onClick: () => {
                setErrorModalTopicId(topic.id);
                setErrorModalOpen(true);
              },
            }
          );
        } else {
          notify(`Estudo salvo em ${topic.code}`, "success", baseDetail);
        }
      } catch (err) {
        if (isNetworkError(err)) {
          const msg = "Sem conexão para salvar a sessão. Tente novamente.";
          notify(msg, "error");
          throw new Error(msg);
        }
        throw err;
      }
    },
    [notify]
  );

  const removeSession = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao remover sessão.");
          notify(msg, "error");
          return;
        }
        await refresh();
        notify("Sessão removida e totais recalculados.", "info");
      } catch (err) {
        notify(
          isNetworkError(err)
            ? "Sem conexão para remover a sessão."
            : "Erro ao remover sessão.",
          "error"
        );
      }
    },
    [notify, refresh]
  );

  const patchTopic = useCallback(
    async (id: string, patch: Record<string, unknown>) => {
      try {
        const res = await fetch(`/api/topics/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao atualizar assunto.");
          notify(msg, "error");
          throw new Error(msg);
        }
        const { topic } = (await res.json()) as { topic: Topic };
        setTopics((prev) => prev.map((t) => (t.id === topic.id ? topic : t)));
      } catch (err) {
        if (isNetworkError(err)) {
          const msg = "Sem conexão para atualizar o assunto.";
          notify(msg, "error");
          throw new Error(msg);
        }
        throw err;
      }
    },
    [notify]
  );

  const addTopic = useCallback(
    async (input: CreateTopicInput) => {
      try {
        const res = await fetch("/api/topics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...input, examId: activeExamIdRef.current }),
        });
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao criar assunto.");
          notify(msg, "error");
          throw new Error(msg);
        }
        const { topic } = (await res.json()) as { topic: Topic };
        setTopics((prev) => [...prev, topic]);
        notify(`Assunto ${topic.code} adicionado ao edital.`, "success");
      } catch (err) {
        if (isNetworkError(err)) {
          const msg = "Sem conexão para criar o assunto.";
          notify(msg, "error");
          throw new Error(msg);
        }
        throw err;
      }
    },
    [notify]
  );

  const removeTopic = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/topics/${id}`, { method: "DELETE" });
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao excluir assunto.");
          notify(msg, "error");
          return;
        }
        setTopics((prev) => prev.filter((t) => t.id !== id));
        setSessions((prev) => prev.filter((s) => s.topicId !== id));
        setErrorNotes((prev) => prev.filter((e) => e.topicId !== id));
        setSelectedTopicId((cur) => (cur === id ? null : cur));
        notify("Assunto excluído do edital.", "info");
      } catch (err) {
        notify(
          isNetworkError(err)
            ? "Sem conexão para excluir o assunto."
            : "Erro ao excluir assunto.",
          "error"
        );
      }
    },
    [notify]
  );

  const addErrorNote = useCallback(
    async (input: CreateErrorNoteInput) => {
      try {
        const res = await fetch("/api/errors", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao salvar no caderno de erros.");
          notify(msg, "error");
          throw new Error(msg);
        }
        const { errorNote } = (await res.json()) as { errorNote: ErrorNote };
        setErrorNotes((prev) => [errorNote, ...prev]);
        notify(
          "Erro salvo no caderno",
          "success",
          "Ele aparecerá junto nas revisões deste assunto."
        );
      } catch (err) {
        if (isNetworkError(err)) {
          const msg = "Sem conexão para salvar o erro.";
          notify(msg, "error");
          throw new Error(msg);
        }
        throw err;
      }
    },
    [notify]
  );

  const patchErrorNote = useCallback(
    async (
      id: string,
      patch: {
        questionSummary?: string;
        correction?: string;
        cause?: ErrorCause;
        questionUrl?: string;
        imageData?: string | null;
        resolved?: boolean;
        incrementReview?: boolean;
      }
    ) => {
      try {
        const res = await fetch(`/api/errors/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao atualizar anotação.");
          notify(msg, "error");
          return;
        }
        const { errorNote } = (await res.json()) as { errorNote: ErrorNote };
        setErrorNotes((prev) =>
          prev.map((e) => (e.id === errorNote.id ? errorNote : e))
        );
      } catch (err) {
        notify(
          isNetworkError(err)
            ? "Sem conexão para atualizar a anotação."
            : "Erro ao atualizar anotação.",
          "error"
        );
      }
    },
    [notify]
  );

  const removeErrorNote = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/errors/${id}`, { method: "DELETE" });
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao excluir anotação.");
          notify(msg, "error");
          return;
        }
        setErrorNotes((prev) => prev.filter((e) => e.id !== id));
        notify("Erro removido do caderno.", "info");
      } catch (err) {
        notify(
          isNetworkError(err)
            ? "Sem conexão para excluir a anotação."
            : "Erro ao excluir anotação.",
          "error"
        );
      }
    },
    [notify]
  );

  const importCSV = useCallback(
    async (csvText: string, mode: "merge" | "replace") => {
      try {
        const res = await fetch("/api/topics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            csvText,
            mode,
            examId: activeExamIdRef.current,
          }),
        });
        if (!res.ok) {
          const msg = await parseApiError(res, "Falha ao importar CSV.");
          notify(msg, "error");
          throw new Error(msg);
        }
        const result = (await res.json()) as {
          importedCount: number;
          data: BootstrapData;
        };
        applyBootstrap(result.data);
        notify(
          `${result.importedCount} assuntos importados.`,
          "success",
          mode === "merge"
            ? "Seu progresso anterior foi preservado."
            : "Lista substituída pelo novo CSV."
        );
        return result.importedCount;
      } catch (err) {
        if (isNetworkError(err)) {
          const msg = "Sem conexão para importar o CSV.";
          notify(msg, "error");
          throw new Error(msg);
        }
        throw err;
      }
    },
    [notify]
  );

  const saveSettings = useCallback(
    async (patch: Partial<StudySettings>) => {
      const reqId = ++settingsReqIdRef.current;
      settingsAbortRef.current?.abort();
      const controller = new AbortController();
      settingsAbortRef.current = controller;

      const merged: StudySettings = {
        ...latestSettingsRef.current,
        ...patch,
        examId: activeExamIdRef.current,
      };
      latestSettingsRef.current = merged;
      setSettings(merged);
      try {
        const res = await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(merged),
          signal: controller.signal,
        });
        if (reqId !== settingsReqIdRef.current) return;
        if (!res.ok) {
          const msg = await parseApiError(res, "Erro ao salvar configurações.");
          notify(msg, "error");
          await refresh();
          return;
        }
        const { settings: updated } = (await res.json()) as {
          settings: StudySettings;
        };
        if (reqId === settingsReqIdRef.current) {
          latestSettingsRef.current = updated;
          setSettings(updated);
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        if (reqId === settingsReqIdRef.current) {
          notify(
            isNetworkError(err)
              ? "Sem conexão — alteração revertida."
              : "Erro ao salvar configurações.",
            "error"
          );
          await refresh();
        }
      }
    },
    [notify, refresh]
  );

  const openLogModal = useCallback((preset: QuickLogPreset = {}) => {
    setLogPreset(preset);
    setLogModalOpen(true);
  }, []);

  const closeLogModal = useCallback(() => {
    setLogModalOpen(false);
  }, []);

  const openErrorModal = useCallback((topicId?: string) => {
    setErrorModalTopicId(topicId);
    setErrorModalOpen(true);
  }, []);

  const closeErrorModal = useCallback(() => {
    setErrorModalOpen(false);
  }, []);

  const openExamModal = useCallback((exam?: Exam) => {
    setEditingExam(exam ?? null);
    setExamModalOpen(true);
  }, []);

  const closeExamModal = useCallback(() => {
    setExamModalOpen(false);
    setEditingExam(null);
  }, []);

  const openTopicDrawer = useCallback((topicId: string) => {
    setSelectedTopicId(topicId);
  }, []);

  const closeTopicDrawer = useCallback(() => {
    setSelectedTopicId(null);
  }, []);

  const value = useMemo<StudyContextValue>(
    () => ({
      exams,
      activeExam,
      topics,
      sessions,
      settings,
      errorNotes,
      storageMode,
      loading,
      error,
      isOffline,
      refresh,
      switchExam,
      createExam,
      updateExam,
      deleteExam,
      logSession,
      removeSession,
      patchTopic,
      addTopic,
      removeTopic,
      addErrorNote,
      patchErrorNote,
      removeErrorNote,
      importCSV,
      saveSettings,
      logModalOpen,
      logPreset,
      openLogModal,
      closeLogModal,
      errorModalOpen,
      errorModalTopicId,
      openErrorModal,
      closeErrorModal,
      examModalOpen,
      editingExam,
      openExamModal,
      closeExamModal,
      selectedTopicId,
      openTopicDrawer,
      closeTopicDrawer,
      notify,
    }),
    [
      exams,
      activeExam,
      topics,
      sessions,
      settings,
      errorNotes,
      storageMode,
      loading,
      error,
      isOffline,
      refresh,
      switchExam,
      createExam,
      updateExam,
      deleteExam,
      logSession,
      removeSession,
      patchTopic,
      addTopic,
      removeTopic,
      addErrorNote,
      patchErrorNote,
      removeErrorNote,
      importCSV,
      saveSettings,
      logModalOpen,
      logPreset,
      openLogModal,
      closeLogModal,
      errorModalOpen,
      errorModalTopicId,
      openErrorModal,
      closeErrorModal,
      examModalOpen,
      editingExam,
      openExamModal,
      closeExamModal,
      selectedTopicId,
      openTopicDrawer,
      closeTopicDrawer,
      notify,
    ]
  );

  const toastStyles: Record<
    ToastKind,
    { icon: React.ReactNode; border: string }
  > = {
    success: {
      icon: <CheckCircle2 className="w-4 h-4 text-[#2F7A5E] shrink-0 mt-0.5" />,
      border: "border-[#D7ECE3]",
    },
    warning: {
      icon: <AlertTriangle className="w-4 h-4 text-[#A97028] shrink-0 mt-0.5" />,
      border: "border-[#F1DFC2]",
    },
    error: {
      icon: <AlertCircle className="w-4 h-4 text-[#BD4F65] shrink-0 mt-0.5" />,
      border: "border-[#F5D5DC]",
    },
    info: {
      icon: <Info className="w-4 h-4 text-[#5E687B] shrink-0 mt-0.5" />,
      border: "border-[#E5E8EE]",
    },
  };

  return (
    <StudyContext.Provider value={value}>
      {children}
      {/* Accessible floating toast stack */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-6 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((t) => {
            const style = toastStyles[t.kind];
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={TRANSITION_FAST}
                role={t.kind === "error" ? "alert" : "status"}
                className={clsx(
                  "pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-white border shadow-[0_10px_28px_rgba(43,52,69,0.10)] text-[13.5px] text-[#2B3445]",
                  style.border
                )}
              >
                {style.icon}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold leading-snug">{t.text}</div>
                  {t.detail && (
                    <div className="text-xs text-[#5E687B] mt-0.5 leading-snug">
                      {t.detail}
                    </div>
                  )}
                  {t.action && (
                    <button
                      type="button"
                      onClick={() => {
                        t.action?.onClick();
                        dismissToast(t.id);
                      }}
                      className="mt-2 inline-flex items-center px-2.5 py-1 rounded-lg bg-[#EDF7F3] hover:bg-[#DEF0E9] border border-[#C5E2D7] text-xs font-semibold text-[#144A3C] transition-colors cursor-pointer"
                    >
                      {t.action.label}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Fechar aviso"
                  className="p-0.5 text-[#8C95A6] hover:text-[#2B3445] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </StudyContext.Provider>
  );
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error("useStudy must be used within StudyProvider");
  return ctx;
}
