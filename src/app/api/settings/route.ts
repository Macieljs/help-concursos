import { NextRequest, NextResponse } from "next/server";
import { updateSettings } from "@/db/repository";
import { formatServerError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    if (
      body.weeklyGoalHours !== undefined &&
      (Number(body.weeklyGoalHours) < 1 || Number(body.weeklyGoalHours) > 120)
    ) {
      return NextResponse.json(
        { error: "A meta semanal deve ficar entre 1h e 120h." },
        { status: 400 }
      );
    }
    if (
      body.defaultBlockMinutes !== undefined &&
      (Number(body.defaultBlockMinutes) < 15 ||
        Number(body.defaultBlockMinutes) > 360)
    ) {
      return NextResponse.json(
        { error: "A duração do bloco deve ficar entre 15 e 360 minutos." },
        { status: 400 }
      );
    }
    if (
      body.accuracyTarget !== undefined &&
      (Number(body.accuracyTarget) < 10 || Number(body.accuracyTarget) > 100)
    ) {
      return NextResponse.json(
        { error: "A meta de acerto deve ficar entre 10% e 100%." },
        { status: 400 }
      );
    }

    const settings = await updateSettings(body);
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("PATCH /api/settings error:", error);
    const { message, status } = formatServerError(
      error,
      "Não foi possível salvar suas configurações."
    );
    return NextResponse.json({ error: message }, { status });
  }
}
