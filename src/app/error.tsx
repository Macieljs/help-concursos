"use client";

import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { TactileButton } from "@/components/ui/MotionPrimitives";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full p-7 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] text-center space-y-4">
        <div className="w-11 h-11 rounded-2xl bg-[#FDF3F5] text-[#9F3D52] flex items-center justify-center mx-auto">
          <AlertCircle className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-[18px] font-bold text-[#2B3445]">
            Algo saiu do esperado
          </h2>
          <p className="text-[14px] text-[#5E687B] leading-relaxed">
            {error?.message ||
              "Ocorreu um erro inesperado ao renderizar esta tela. Seus dados salvos continuam seguros."}
          </p>
        </div>
        <div className="pt-1 flex justify-center">
          <TactileButton variant="primary" size="md" onClick={reset}>
            <RefreshCw className="w-4 h-4" />
            Recarregar tela
          </TactileButton>
        </div>
      </div>
    </div>
  );
}
