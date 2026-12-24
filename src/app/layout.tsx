import type { Metadata } from "next";
import { Nunito_Sans } from "next/font/google";
import "./globals.css";
import { StudyProvider } from "@/components/StudyProvider";
import { AppShell } from "@/components/AppShell";

const nunitoSans = Nunito_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nunito-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Cadência — Ciclo de Estudos para Concursos",
  description:
    "Organize múltiplos concursos com ciclo de estudos flexível, revisões 24h/7d/15d/30d, calendário, caderno de erros e desempenho em questões.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={nunitoSans.variable}>
      <body className="font-sans antialiased bg-white text-[#2B3445]">
        <StudyProvider>
          <AppShell>{children}</AppShell>
        </StudyProvider>
      </body>
    </html>
  );
}
