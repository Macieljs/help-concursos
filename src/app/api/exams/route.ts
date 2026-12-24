import { NextRequest, NextResponse } from "next/server";
import { createExam, getBootstrapData } from "@/db/repository";
import { formatServerError } from "@/lib/errors";

export const dynamic = "force-dynamic";

const MAX_CSV_BYTES = 2 * 1024 * 1024;

export async function GET() {
  try {
    const data = await getBootstrapData();
    return NextResponse.json({ exams: data.exams });
  } catch (error) {
    console.error("GET /api/exams error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível listar os concursos."
    );
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.name || typeof body.name !== "string" || !body.name.trim()) {
      return NextResponse.json(
        { error: "Informe o nome do concurso." },
        { status: 400 }
      );
    }
    if (body.csvText && String(body.csvText).length > MAX_CSV_BYTES) {
      return NextResponse.json(
        { error: "Arquivo CSV excede o limite de 2MB." },
        { status: 413 }
      );
    }
    if (body.examDate && !/^\d{4}-\d{2}-\d{2}$/.test(body.examDate)) {
      return NextResponse.json(
        { error: "Data da prova inválida." },
        { status: 400 }
      );
    }

    const { exam, importedCount } = await createExam({
      name: body.name,
      board: body.board,
      examDate: body.examDate || null,
      csvText: body.csvText,
    });
    const bootstrap = await getBootstrapData(exam.id);
    return NextResponse.json(
      { exam, importedCount, data: bootstrap },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/exams error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível criar o concurso."
    );
    return NextResponse.json({ error: message }, { status });
  }
}
