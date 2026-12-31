import { NextRequest, NextResponse } from "next/server";
import { deleteStudySession, updateStudySession } from "@/db/repository";
import { formatServerError } from "@/lib/errors";
import { SessionType } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_SESSION_TYPES: SessionType[] = [
  "teoria",
  "revisao",
  "questoes",
  "simulado",
];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    if (
      body.topicId !== undefined &&
      (typeof body.topicId !== "string" || !body.topicId.trim())
    ) {
      return NextResponse.json(
        { error: "Selecione um assunto válido." },
        { status: 400 }
      );
    }

    if (body.durationMinutes !== undefined) {
      const duration = Number(body.durationMinutes);
      if (!Number.isFinite(duration) || duration <= 0 || duration > 720) {
        return NextResponse.json(
          { error: "Informe um tempo válido entre 1 e 720 minutos (12h)." },
          { status: 400 }
        );
      }
    }

    if (
      body.sessionType !== undefined &&
      !VALID_SESSION_TYPES.includes(body.sessionType)
    ) {
      return NextResponse.json(
        { error: "Tipo de estudo inválido." },
        { status: 400 }
      );
    }

    if (
      body.studyDate !== undefined &&
      !/^\d{4}-\d{2}-\d{2}$/.test(String(body.studyDate))
    ) {
      return NextResponse.json(
        { error: "Data de estudo inválida." },
        { status: 400 }
      );
    }

    if (
      body.questionsDone !== undefined &&
      (!Number.isFinite(Number(body.questionsDone)) ||
        Number(body.questionsDone) < 0)
    ) {
      return NextResponse.json(
        { error: "Questões feitas não podem ser negativas." },
        { status: 400 }
      );
    }

    if (
      body.questionsCorrect !== undefined &&
      (!Number.isFinite(Number(body.questionsCorrect)) ||
        Number(body.questionsCorrect) < 0)
    ) {
      return NextResponse.json(
        { error: "Acertos não podem ser negativos." },
        { status: 400 }
      );
    }

    if (
      body.questionsDone !== undefined &&
      body.questionsCorrect !== undefined &&
      Number(body.questionsCorrect) > Number(body.questionsDone)
    ) {
      return NextResponse.json(
        {
          error:
            "O número de acertos não pode ser maior que o de questões feitas.",
        },
        { status: 400 }
      );
    }

    if (
      body.pagesRead !== undefined &&
      (!Number.isFinite(Number(body.pagesRead)) || Number(body.pagesRead) < 0)
    ) {
      return NextResponse.json(
        { error: "Páginas lidas não podem ser negativas." },
        { status: 400 }
      );
    }

    const result = await updateStudySession(id, body);
    if (!result) {
      return NextResponse.json(
        { error: "Sessão não encontrada." },
        { status: 404 }
      );
    }
    return NextResponse.json(result);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("não pode ser maior")
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("PATCH /api/sessions/[id] error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível atualizar a sessão de estudo."
    );
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ok = await deleteStudySession(id);
    if (!ok) {
      return NextResponse.json(
        { error: "Sessão não encontrada." },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/sessions/[id] error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível remover a sessão."
    );
    return NextResponse.json({ error: message }, { status });
  }
}
