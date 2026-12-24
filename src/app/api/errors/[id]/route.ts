import { NextRequest, NextResponse } from "next/server";
import { deleteErrorNote, updateErrorNote } from "@/db/repository";
import { formatServerError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    if (typeof body.imageData === "string" && body.imageData.trim()) {
      if (!body.imageData.startsWith("data:image/") || body.imageData.length > 600_000) {
        return NextResponse.json(
          { error: "Imagem inválida ou acima do limite permitido." },
          { status: 400 }
        );
      }
    }
    const updated = await updateErrorNote(id, body);
    if (!updated) {
      return NextResponse.json(
        { error: "Registro de erro não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ errorNote: updated });
  } catch (error) {
    console.error("PATCH /api/errors/[id] error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível atualizar o registro de erro."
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
    const ok = await deleteErrorNote(id);
    if (!ok) {
      return NextResponse.json(
        { error: "Registro de erro não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/errors/[id] error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível excluir o registro de erro."
    );
    return NextResponse.json({ error: message }, { status });
  }
}
