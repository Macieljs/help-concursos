import { NextRequest, NextResponse } from "next/server";
import { deleteExam, getBootstrapData, updateExam } from "@/db/repository";
import { formatServerError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    if (body.name !== undefined && !String(body.name).trim()) {
      return NextResponse.json(
        { error: "O nome do concurso não pode ficar vazio." },
        { status: 400 }
      );
    }
    const updated = await updateExam(id, body);
    if (!updated) {
      return NextResponse.json(
        { error: "Concurso não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ exam: updated });
  } catch (error) {
    console.error("PATCH /api/exams/[id] error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível atualizar o concurso."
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
    const ok = await deleteExam(id);
    if (!ok) {
      return NextResponse.json(
        { error: "Concurso não encontrado." },
        { status: 404 }
      );
    }
    const bootstrap = await getBootstrapData();
    return NextResponse.json({ deleted: true, data: bootstrap });
  } catch (error) {
    console.error("DELETE /api/exams/[id] error:", error);
    const msg = error instanceof Error ? error.message : "";
    if (msg.includes("pelo menos 1 concurso")) {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    const { message, status } = formatServerError(
      error,
      "Não foi possível excluir o concurso."
    );
    return NextResponse.json({ error: message }, { status });
  }
}
