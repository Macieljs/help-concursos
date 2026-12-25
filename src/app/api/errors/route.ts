import { NextRequest, NextResponse } from "next/server";
import {
  createErrorNote,
  getBootstrapData,
  listAllErrorNotesWithContext,
} from "@/db/repository";
import { formatServerError, validateErrorImageData } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const scope = req.nextUrl.searchParams.get("scope");
    if (scope === "all") {
      const errorNotes = await listAllErrorNotesWithContext();
      return NextResponse.json({ errorNotes });
    }
    const examId = req.nextUrl.searchParams.get("examId");
    const data = await getBootstrapData(examId);
    return NextResponse.json({ errorNotes: data.errorNotes });
  } catch (error) {
    console.error("GET /api/errors error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível carregar o caderno de erros."
    );
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.topicId || typeof body.topicId !== "string") {
      return NextResponse.json(
        { error: "Selecione o assunto relacionado ao erro." },
        { status: 400 }
      );
    }
    if (!body.questionSummary || !String(body.questionSummary).trim()) {
      return NextResponse.json(
        { error: "Descreva o erro ou o que a questão cobrou." },
        { status: 400 }
      );
    }
    if (!body.correction || !String(body.correction).trim()) {
      return NextResponse.json(
        { error: "Informe a regra ou correção para lembrar na revisão." },
        { status: 400 }
      );
    }

    const img = validateErrorImageData(body.imageData);
    if (img.error) {
      return NextResponse.json({ error: img.error }, { status: img.status ?? 400 });
    }

    const note = await createErrorNote({
      topicId: body.topicId,
      questionSummary: String(body.questionSummary),
      correction: String(body.correction),
      cause: body.cause || "pegadinha_banca",
      questionUrl: typeof body.questionUrl === "string" ? body.questionUrl : "",
      imageData: img.imageData,
    });
    return NextResponse.json({ errorNote: note }, { status: 201 });
  } catch (error) {
    console.error("POST /api/errors error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível salvar no caderno de erros."
    );
    return NextResponse.json({ error: message }, { status });
  }
}
