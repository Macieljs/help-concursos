import { NextRequest, NextResponse } from "next/server";
import { deleteStudySession } from "@/db/repository";
import { formatServerError } from "@/lib/errors";

export const dynamic = "force-dynamic";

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
