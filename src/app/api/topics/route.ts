import { NextRequest, NextResponse } from "next/server";
import { createTopic, getBootstrapData, importTopics } from "@/db/repository";
import { parseTopicsFromCSV } from "@/lib/csv";
import { formatServerError } from "@/lib/errors";

export const dynamic = "force-dynamic";

const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2MB

export async function GET() {
  try {
    const data = await getBootstrapData();
    return NextResponse.json({ topics: data.topics });
  } catch (error) {
    console.error("GET /api/topics error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível listar os assuntos."
    );
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // CSV bulk import
    if (typeof body.csvText === "string") {
      if (body.csvText.length > MAX_CSV_BYTES) {
        return NextResponse.json(
          { error: "Arquivo CSV excede o limite de 2MB." },
          { status: 413 }
        );
      }
      const examId = typeof body.examId === "string" ? body.examId : undefined;
      const parsed = parseTopicsFromCSV(body.csvText, examId);
      if (parsed.length === 0) {
        return NextResponse.json(
          {
            error:
              "Nenhum assunto reconhecido no CSV. Verifique o cabeçalho e o separador por vírgula.",
          },
          { status: 400 }
        );
      }
      const mode = body.mode === "replace" ? "replace" : "merge";
      const result = await importTopics(parsed, mode, examId);
      const refreshed = await getBootstrapData(examId);
      return NextResponse.json({ ...result, data: refreshed }, { status: 201 });
    }

    if (!body.title || typeof body.title !== "string" || !body.title.trim()) {
      return NextResponse.json(
        { error: "Informe o nome da aula ou assunto." },
        { status: 400 }
      );
    }

    const estHours = Number(body.estimatedHours);
    if (!Number.isFinite(estHours) || estHours < 0 || estHours > 500) {
      return NextResponse.json(
        { error: "Horas estimadas inválidas (use entre 0 e 500h)." },
        { status: 400 }
      );
    }

    const topic = await createTopic(body);
    return NextResponse.json({ topic }, { status: 201 });
  } catch (error) {
    console.error("POST /api/topics error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível salvar o assunto."
    );
    return NextResponse.json({ error: message }, { status });
  }
}
