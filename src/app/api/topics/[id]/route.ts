import { NextRequest, NextResponse } from "next/server";
import { deleteTopic, updateTopic } from "@/db/repository";
import { formatServerError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const updated = await updateTopic(id, body);
    if (!updated) {
      return NextResponse.json(
        { error: "Assunto não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ topic: updated });
  } catch (error) {
    console.error("PATCH /api/topics/[id] error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível atualizar o assunto."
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
    const ok = await deleteTopic(id);
    if (!ok) {
      return NextResponse.json(
        { error: "Assunto não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/topics/[id] error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível excluir o assunto."
    );
    return NextResponse.json({ error: message }, { status });
  }
}
