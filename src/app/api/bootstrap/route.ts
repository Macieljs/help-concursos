import { NextRequest, NextResponse } from "next/server";
import { getBootstrapData } from "@/db/repository";
import { formatServerError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const examId = req.nextUrl.searchParams.get("examId");
    const data = await getBootstrapData(examId);
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/bootstrap error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível carregar seus dados de estudo."
    );
    return NextResponse.json({ error: message }, { status });
  }
}
