import { ERROR_CAUSE_LABELS, ErrorNoteWithContext } from "./types";

interface ExportMeta {
  title: string;
  subtitle: string;
  includeExamBadge: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function groupByDiscipline(notes: ErrorNoteWithContext[]) {
  const map = new Map<string, ErrorNoteWithContext[]>();
  for (const n of notes) {
    const key = n.topicDiscipline || "Geral";
    const list = map.get(key) ?? [];
    list.push(n);
    map.set(key, list);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
    .map(([discipline, items]) => ({
      discipline,
      items: items.sort((a, b) => a.topicCode.localeCompare(b.topicCode, "pt-BR")),
    }));
}

function buildPrintableHtml(
  notes: ErrorNoteWithContext[],
  meta: ExportMeta,
  forWord: boolean
): string {
  const groups = groupByDiscipline(notes);
  const generatedDate = new Date().toLocaleDateString("pt-BR");

  const sectionsHtml = groups
    .map(({ discipline, items }) => {
      const cardsHtml = items
        .map((n) => {
          const causeLabel = ERROR_CAUSE_LABELS[n.cause];
          const statusLabel = n.resolved ? "Dominado" : "Em aberto";
          const linkHtml = n.questionUrl
            ? /^https?:\/\//i.test(n.questionUrl)
              ? `<div class="meta-link">Questão: <a href="${escapeHtml(n.questionUrl)}">${escapeHtml(n.questionUrl)}</a></div>`
              : `<div class="meta-link">Código da questão: <code>${escapeHtml(n.questionUrl)}</code></div>`
            : "";
          const imgHtml = n.imageData
            ? `<div class="img-wrap"><img src="${n.imageData}" alt="Print da questão" /></div>`
            : "";
          const examHtml = meta.includeExamBadge
            ? `<span class="badge badge-exam">${escapeHtml(n.examName)}</span>`
            : "";

          return `
            <article class="card">
              <div class="card-head">
                <span class="code">${escapeHtml(n.topicCode || "ASSUNTO")}</span>
                <span class="topic">${escapeHtml(n.topicTitle)}</span>
                ${examHtml}
                <span class="badge">${escapeHtml(causeLabel)}</span>
                <span class="badge ${n.resolved ? "badge-ok" : "badge-open"}">${statusLabel}</span>
              </div>
              <div class="question">${escapeHtml(n.questionSummary).replace(/\n/g, "<br/>")}</div>
              ${linkHtml}
              ${imgHtml}
              <div class="rule">
                <div class="rule-label">Regra / Correção</div>
                <div class="rule-body">${escapeHtml(n.correction).replace(/\n/g, "<br/>")}</div>
              </div>
            </article>
          `;
        })
        .join("\n");

      return `
        <section class="discipline-block">
          <h2>${escapeHtml(discipline)} <span class="count">(${items.length})</span></h2>
          ${cardsHtml}
        </section>
      `;
    })
    .join("\n");

  const wordNs = forWord
    ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"'
    : "";

  return `<!DOCTYPE html>
<html lang="pt-BR"${wordNs}>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(meta.title)} — Help Concursos</title>
  <style>
    @page { size: A4; margin: 18mm 16mm; }
    body {
      font-family: "Segoe UI", Arial, sans-serif;
      color: #0f1419;
      background: #ffffff;
      line-height: 1.5;
      font-size: 11pt;
      margin: 0;
      padding: ${forWord ? "0" : "24px"};
    }
    .doc-header {
      border-bottom: 2px solid #164e3f;
      padding-bottom: 12px;
      margin-bottom: 22px;
    }
    .brand {
      font-size: 9.5pt;
      font-weight: 700;
      color: #164e3f;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    h1 {
      font-size: 19pt;
      margin: 4px 0 4px 0;
      color: #0f1419;
    }
    .subtitle {
      font-size: 10pt;
      color: #4b5563;
      margin: 0;
    }
    h2 {
      font-size: 13.5pt;
      color: #164e3f;
      border-bottom: 1px solid #d7e8e1;
      padding-bottom: 4px;
      margin: 22px 0 12px 0;
      page-break-after: avoid;
    }
    .count { font-weight: 400; color: #6b7280; font-size: 10.5pt; }
    .card {
      border: 1px solid #dce2ea;
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 12px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .card-head {
      font-size: 9.5pt;
      color: #4b5563;
      margin-bottom: 6px;
    }
    .code {
      font-family: Consolas, monospace;
      font-weight: 700;
      color: #164e3f;
      margin-right: 6px;
    }
    .topic { font-weight: 600; color: #1f2937; margin-right: 8px; }
    .badge {
      display: inline-block;
      padding: 1px 7px;
      border-radius: 10px;
      font-size: 8.5pt;
      background: #f3f5f7;
      color: #4b5563;
      margin-right: 4px;
    }
    .badge-exam { background: #164e3f; color: #ffffff; }
    .badge-ok { background: #e2f3ec; color: #144a3c; }
    .badge-open { background: #fdf2f4; color: #b83b4e; }
    .question {
      font-size: 11pt;
      font-weight: 600;
      color: #0f1419;
      margin: 6px 0 8px 0;
    }
    .meta-link {
      font-size: 9pt;
      color: #4b5563;
      margin-bottom: 8px;
      word-break: break-all;
    }
    .meta-link a { color: #164e3f; }
    .img-wrap { margin: 8px 0 10px 0; }
    .img-wrap img {
      max-width: 100%;
      max-height: 280px;
      border: 1px solid #e2e6ee;
      border-radius: 6px;
    }
    .rule {
      background: #edf7f3;
      border-left: 3px solid #164e3f;
      padding: 8px 12px;
      border-radius: 4px;
      margin-top: 6px;
    }
    .rule-label {
      font-size: 8.5pt;
      font-weight: 700;
      text-transform: uppercase;
      color: #144a3c;
      margin-bottom: 3px;
    }
    .rule-body { font-size: 10.5pt; color: #1f2937; }
  </style>
</head>
<body>
  <header class="doc-header">
    <div class="brand">Help Concursos (HC) — Caderno de Erros</div>
    <h1>${escapeHtml(meta.title)}</h1>
    <p class="subtitle">${escapeHtml(meta.subtitle)} — Gerado em ${generatedDate} (${notes.length} ${notes.length === 1 ? "registro" : "registros"})</p>
  </header>
  ${sectionsHtml}
</body>
</html>`;
}

/**
 * Exports the Error Notebook as a formatted Word-compatible .doc file (opens in Word, Google Docs & LibreOffice with embedded screenshots).
 */
export function exportErrorsToWordDoc(
  notes: ErrorNoteWithContext[],
  meta: ExportMeta
) {
  const html = buildPrintableHtml(notes, meta, true);
  const blob = new Blob(["\ufeff", html], {
    type: "application/msword;charset=utf-8",
  });
  const dateStr = new Date().toISOString().slice(0, 10);
  const slug = slugify(meta.title) || "caderno-de-erros";
  triggerDownload(blob, `help-concursos-erros-${slug}-${dateStr}.doc`);
}

/**
 * Opens a clean print dialog (Save as PDF) via a hidden iframe so popup blockers never interfere.
 */
export function printErrorsAsPDF(
  notes: ErrorNoteWithContext[],
  meta: ExportMeta
) {
  const html = buildPrintableHtml(notes, meta, false);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) document.body.removeChild(iframe);
      }, 1500);
    }
  };

  setTimeout(triggerPrint, 300);
}

/**
 * Exports clean Markdown (.md) ready for Notion or Obsidian.
 */
export function exportErrorsToMarkdown(
  notes: ErrorNoteWithContext[],
  meta: ExportMeta
) {
  const groups = groupByDiscipline(notes);
  const dateStr = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    `# Caderno de Erros — ${meta.title}`,
    `_${meta.subtitle} — ${notes.length} ${notes.length === 1 ? "registro" : "registros"} (${new Date().toLocaleDateString("pt-BR")})_`,
    "",
  ];

  for (const { discipline, items } of groups) {
    lines.push(`## ${discipline}`, "");
    for (const n of items) {
      const tags = [
        n.topicCode,
        n.topicTitle,
        meta.includeExamBadge ? n.examName : "",
        ERROR_CAUSE_LABELS[n.cause],
        n.resolved ? "Dominado" : "Em aberto",
      ]
        .filter(Boolean)
        .join(" | ");
      lines.push(`### ${tags}`);
      lines.push(`**Erro / Questão:** ${n.questionSummary}`);
      if (n.questionUrl) {
        lines.push(`**Referência:** ${n.questionUrl}`);
      }
      lines.push(`> **Regra / Correção:** ${n.correction}`);
      lines.push("");
    }
  }

  const blob = new Blob([lines.join("\n")], {
    type: "text/markdown;charset=utf-8",
  });
  const slug = slugify(meta.title) || "caderno-de-erros";
  triggerDownload(blob, `help-concursos-erros-${slug}-${dateStr}.md`);
}

function escapeCsvCell(val: string): string {
  const s = val.replace(/\r?\n/g, "<br>");
  if (s.includes(",") || s.includes('"') || s.includes(";")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Exports 3-column CSV (Frente, Verso, Tags) ready for direct Anki flashcard import.
 */
export function exportErrorsToAnkiCSV(
  notes: ErrorNoteWithContext[],
  meta: ExportMeta
) {
  const dateStr = new Date().toISOString().slice(0, 10);
  const rows = ["Frente,Verso,Tags"];

  for (const n of notes) {
    const frontParts = [
      `[${n.topicDiscipline}${n.topicCode ? ` - ${n.topicCode}` : ""}]`,
      n.questionSummary,
      n.questionUrl ? `Ref: ${n.questionUrl}` : "",
    ].filter(Boolean);
    const front = frontParts.join("\n");
    const back = n.correction;
    const tags = [
      slugify(n.topicDiscipline),
      slugify(n.cause),
      meta.includeExamBadge ? slugify(n.examName) : "",
    ]
      .filter(Boolean)
      .join(" ");

    rows.push(
      [escapeCsvCell(front), escapeCsvCell(back), escapeCsvCell(tags)].join(",")
    );
  }

  const blob = new Blob(["\ufeff", rows.join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const slug = slugify(meta.title) || "caderno-de-erros";
  triggerDownload(blob, `help-concursos-anki-${slug}-${dateStr}.csv`);
}
