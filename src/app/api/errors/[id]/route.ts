import { NextRequest, NextResponse } from "next/server";
import { deleteErrorNote, updateErrorNote } from "@/db/repository";
import { formatServerError, validateErrorImageData } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    if (body.imageData !== undefined && body.imageData !== null) {
      const img = validateErrorImageData(body.imageData);
      if (img.error) {
        return NextResponse.json({ error: img.error }, { status: img.status ?? 400 });
      }
      body.imageData = img.imageData;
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
