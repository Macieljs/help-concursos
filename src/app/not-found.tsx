import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full p-7 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] text-center space-y-4">
        <div className="text-[32px] font-bold tabular-nums text-[#164E3F]">
          404
        </div>
        <div className="space-y-1">
          <h1 className="text-[18px] font-bold text-[#1F2937]">
            Página não encontrada
          </h1>
          <p className="text-[14px] text-[#556070]">
            O endereço que você tentou abrir não existe no Help Concursos.
          </p>
        </div>
        <div className="pt-1">
          <Link
            href="/"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#164E3F] text-white text-[14px] font-medium hover:bg-[#0F3D31] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para o Início
          </Link>
        </div>
      </div>
    </div>
  );
}
