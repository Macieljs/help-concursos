import { PRIORITY_LABELS, ReviewStage, Topic, TopicStatus } from "./types";

export const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2MB

/**
 * RFC-4180 compliant CSV parser that safely handles quoted fields with commas and escaped quotes.
 */
export function parseCSVRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = "";
  let inQuotes = false;
  const text = csvText.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        row.push(current.trim());
        current = "";
      } else if (char === "\n") {
        row.push(current.trim());
        if (row.some((cell) => cell.length > 0)) {
          rows.push(row);
        }
        row = [];
        current = "";
      } else {
        current += char;
      }
    }
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current.trim());
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

function parsePriority(raw: string): { priority: number; label: string } {
  const match = raw.match(/\d+/);
  const num = match ? Number(match[0]) : 2;
  if (num >= 0 && num <= 4) {
    return { priority: num, label: PRIORITY_LABELS[num] ?? raw };
  }
  return { priority: 2, label: PRIORITY_LABELS[2] };
}

function parseStatus(raw: string, priority: number): TopicStatus {
  const normalized = raw.toLowerCase();
  if (priority === 0 || normalized.includes("descart")) return "Descartada";
  if (normalized.includes("domin")) return "Dominada";
  if (normalized.includes("revis")) return "Em Revisão";
  if (normalized.includes("andamento")) return "Em Andamento";
  return "A Estudar";
}

function normalizeDate(raw: string): string | null {
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const br = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  return null;
}

export function parseTopicsFromCSV(
  csvText: string,
  examId: string = "exam-bnb"
): Topic[] {
  const rows = parseCSVRows(csvText);
  if (rows.length <= 1) return [];

  const dataRows = rows.slice(1);
  return dataRows
    .filter((cols) => cols.length >= 4 && cols[0])
    .map((cols, index) => {
      const title = cols[0] ?? "";
      const block = cols[1] || "Conhecimentos Específicos";
      const discipline = cols[2] || "Geral";
      const code = cols[3] || `TOP-${String(index + 1).padStart(2, "0")}`;
      const professor = cols[4] || "A definir";
      const pages = Math.max(0, Number.parseInt(cols[5] || "0", 10) || 0);
      const wave = cols[6] || "Fase 1";
      const targetWeek = cols[7] || "N/A";
      const { priority, label: priorityLabel } = parsePriority(cols[8] || "2 - Alta");
      const triage = cols[9] || "🔴 Estudo Completo";
      const estimatedHours = Math.max(
        0,
        Number.parseFloat((cols[10] || "0").replace(",", ".")) || 0
      );
      const status = parseStatus(cols[11] || "A Estudar", priority);
      const questionsDone = Math.max(0, Number.parseInt(cols[12] || "0", 10) || 0);
      const questionsCorrect = Math.min(
        questionsDone,
        Math.max(0, Number.parseInt(cols[13] || "0", 10) || 0)
      );
      const nextReviewAt = normalizeDate(cols[15] || "");
      const strategyNotes = cols[16] || "";

      const reviewStage: ReviewStage =
        status === "Dominada" ? 5 : nextReviewAt ? 1 : 0;

      return {
        id: `${examId}-${code.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${index + 1}`,
        examId,
        code,
        title,
        block,
        discipline,
        professor,
        pages,
        pagesRead: 0,
        wave,
        targetWeek,
        priority,
        priorityLabel,
        triage,
        estimatedHours,
        studiedHours: 0,
        status,
        questionsDone,
        questionsCorrect,
        reviewStage,
        nextReviewAt,
        strategyNotes,
        progressBookmark: "",
        cycleOrder: (index + 1) * 10,
        lastStudiedAt: null,
      };
    });
}

export function escapeCSV(val: string | number | null | undefined): string {
  const str = String(val ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes(";")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTopicsToCSV(topics: Topic[]): string {
  const header = [
    "Aula / Assunto",
    "Bloco",
    "Disciplina / Tópico",
    "Código",
    "Professor",
    "Páginas",
    "Onda",
    "Semana Alvo",
    "Prioridade",
    "Nível Atual (Triagem)",
    "Horas Estimadas",
    "Status",
    "Questões Feitas",
    "Acertos",
    "% Acerto",
    "Próxima Revisão",
    "Observações / Estratégia",
  ];

  const lines = [header.join(",")];
  for (const t of topics) {
    const accuracy =
      t.questionsDone > 0
        ? `${Math.round((t.questionsCorrect / t.questionsDone) * 100)}%`
        : "";
    lines.push(
      [
        t.title,
        t.block,
        t.discipline,
        t.code,
        t.professor,
        t.pages,
        t.wave,
        t.targetWeek,
        t.priorityLabel,
        t.triage,
        t.estimatedHours.toFixed(1),
        t.status,
        t.questionsDone,
        t.questionsCorrect,
        accuracy,
        t.nextReviewAt ?? "",
        t.strategyNotes,
      ]
        .map(escapeCSV)
        .join(",")
    );
  }
  return lines.join("\n");
}

/**
 * Clean CSV template so the user can quickly prepare any new public exam syllabus.
 */
export function getCSVTemplate(): string {
  return [
    "Aula / Assunto,Bloco,Disciplina / Tópico,Código,Professor,Páginas,Onda,Semana Alvo,Prioridade,Nível Atual (Triagem),Horas Estimadas,Status,Questões Feitas,Acertos,% Acerto,Próxima Revisão,Observações / Estratégia",
    "Interpretação de Texto,Conhecimentos Básicos,Português,PT-01,A definir,0,Fixa (Toda Semana),Semanas 1-10,1 - Crítica,🔴 Estudo Completo,10.0,A Estudar,0,0,,,Focar em questões recentes da banca.",
    "Banco de Dados e SQL,Conhecimentos Específicos,Banco de Dados,BD-01,A definir,80,Onda 1 - Base,Semana 1,1 - Crítica,🟡 Já vi (Revisão Rápida),4.0,A Estudar,0,0,,,Modelagem relacional e consultas SQL.",
    "Engenharia de Software e Ágil,Conhecimentos Específicos,Engenharia de Software,ES-01,A definir,70,Onda 1 - Base,Semana 1,2 - Alta,🔴 Estudo Completo,3.5,A Estudar,0,0,,,Scrum e requisitos de software.",
  ].join("\n");
}
