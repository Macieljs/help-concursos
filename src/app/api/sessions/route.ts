import { NextRequest, NextResponse } from "next/server";
import { createStudySession, getBootstrapData } from "@/db/repository";
import { formatServerError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getBootstrapData();
    return NextResponse.json({ sessions: data.sessions });
  } catch (error) {
    console.error("GET /api/sessions error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível listar as sessões."
    );
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.topicId || typeof body.topicId !== "string") {
      return NextResponse.json(
        { error: "Selecione um assunto antes de salvar." },
        { status: 400 }
      );
    }

    const duration = Number(body.durationMinutes);
    if (!Number.isFinite(duration) || duration <= 0 || duration > 720) {
      return NextResponse.json(
        { error: "Informe um tempo válido entre 1 e 720 minutos (12h)." },
        { status: 400 }
      );
    }

    const qDone = Number(body.questionsDone) || 0;
    const qCorrect = Number(body.questionsCorrect) || 0;
    if (qDone < 0 || qCorrect < 0) {
      return NextResponse.json(
        { error: "Questões e acertos não podem ser negativos." },
        { status: 400 }
      );
    }
    if (qCorrect > qDone) {
      return NextResponse.json(
        { error: "O número de acertos não pode ser maior que o de questões feitas." },
        { status: 400 }
      );
    }

    if (body.studyDate && !/^\d{4}-\d{2}-\d{2}$/.test(body.studyDate)) {
      return NextResponse.json(
        { error: "Data de estudo inválida." },
        { status: 400 }
      );
    }

    const result = await createStudySession(body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST /api/sessions error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível registrar a sessão de estudo."
    );
    return NextResponse.json({ error: message }, { status });
  }
}
