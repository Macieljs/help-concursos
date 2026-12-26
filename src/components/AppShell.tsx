"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  RefreshCw,
  CalendarDays,
  BookOpen,
  RotateCcw,
  Plus,
  WifiOff,
  AlertCircle,
  BookmarkX,
  Menu,
  X,
  ChevronRight,
  BarChart3,
} from "lucide-react";
import { clsx } from "clsx";
import { useStudy } from "./StudyProvider";
import { LogStudyModal } from "./LogStudyModal";
import { ErrorNoteModal } from "./ErrorNoteModal";
import { NewExamModal } from "./NewExamModal";
import { ExamSwitcher } from "./ExamSwitcher";
import { TopicDrawer } from "./TopicDrawer";
import { StudyTimer } from "./StudyTimer";
import { TimerProvider } from "./TimerProvider";
import { ThemeToggle } from "./ThemeToggle";
import { BrandLogo } from "./ui/BrandLogo";
import {
  AnimatedProgressBar,
  EASE_CALM,
  TactileButton,
  TRANSITION_FAST,
} from "./ui/MotionPrimitives";
import { formatHours, getDashboardMetrics, groupReviews } from "@/lib/study-engine";

const NAV_ITEMS = [
  { href: "/", label: "Início", mobileLabel: "Início", icon: LayoutDashboard },
  { href: "/ciclo", label: "Ciclo", mobileLabel: "Ciclo", icon: RefreshCw },
  { href: "/calendario", label: "Calendário", mobileLabel: "Agenda", icon: CalendarDays },
  { href: "/revisoes", label: "Revisões", mobileLabel: "Revisões", icon: RotateCcw },
  { href: "/erros", label: "Caderno de erros", mobileLabel: "Erros", icon: BookmarkX },
  { href: "/edital", label: "Edital", mobileLabel: "Edital", icon: BookOpen },
  { href: "/desempenho", label: "Meu desempenho", mobileLabel: "Perfil", icon: BarChart3 },
];

const MOBILE_BOTTOM_NAV_HREFS = new Set(["/", "/ciclo", "/revisoes", "/erros"]);
const MOBILE_BOTTOM_ITEMS = NAV_ITEMS.filter((item) =>
  MOBILE_BOTTOM_NAV_HREFS.has(item.href)
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    activeExam,
    topics,
    sessions,
    settings,
    errorNotes,
    loading,
    error,
    isOffline,
    refresh,
    openLogModal,
    logModalOpen,
    errorModalOpen,
    examModalOpen,
    selectedTopicId,
  } = useStudy();

  const [menuOpen, setMenuOpen] = useState(false);

  const metrics = useMemo(
    () => getDashboardMetrics(topics, sessions, settings),
    [topics, sessions, settings]
  );

  const reviewDueCount = useMemo(() => {
    const groups = groupReviews(topics);
    return groups.overdue.length + groups.today.length;
  }, [topics]);

  const openErrorsCount = useMemo(
    () => errorNotes.filter((e) => !e.resolved).length,
    [errorNotes]
  );

  const currentNav = useMemo(
    () =>
      NAV_ITEMS.find((item) =>
        item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
      ) ?? NAV_ITEMS[0],
    [pathname]
  );

  // Close lateral menu automatically on route navigation, exam switch, or modal open
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname, activeExam.id]);

  useEffect(() => {
    if (logModalOpen || errorModalOpen || examModalOpen || selectedTopicId) {
      setMenuOpen(false);
    }
  }, [logModalOpen, errorModalOpen, examModalOpen, selectedTopicId]);

  // Keyboard shortcuts: Esc closes lateral menu; 'm' toggles it when not typing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isInput) return;
      if (
        e.key.toLowerCase() === "m" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      ) {
        e.preventDefault();
        setMenuOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const isMoreRouteActive = !MOBILE_BOTTOM_NAV_HREFS.has(currentNav.href);

  return (
    <TimerProvider>
    <div
      data-app-shell="true"
      className="min-h-[100dvh] flex flex-col bg-white text-[#2B3445]"
    >
      {/* Unified Deep Forest Green Top Header */}
      <header className="sticky top-0 z-30 bg-[#164E3F] border-b border-[#0F3D31] shadow-[0_2px_12px_rgba(22,78,63,0.16)] select-none pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1280px] mx-auto h-14 sm:h-16 px-3 sm:px-8 flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: Lateral Menu Trigger + Brand + Current Section */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menu lateral"
              aria-expanded={menuOpen}
              title="Abrir menu (M)"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white border border-white/15 flex items-center justify-center transition-all cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link
              href="/"
              aria-label="Help Concursos — Início"
              className="flex items-center gap-2 sm:gap-2.5 group shrink-0"
            >
              <BrandLogo className="w-8 h-8 transition-transform duration-150 group-hover:scale-[1.06]" />
              <span className="hidden min-[430px]:inline text-[16px] sm:text-[17px] font-bold tracking-[-0.015em] text-white whitespace-nowrap">
                Help Concursos
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-2 text-[#A7D3C5] min-w-0 pl-1">
              <ChevronRight className="w-4 h-4 opacity-60 shrink-0" />
              <span className="text-[14px] font-medium text-[#E4F4EE] truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          {/* Right: Active Exam Quick Pill + Review Badge + Timer + Theme + Primary CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              title="Trocar ou gerenciar concurso"
              className="hidden md:inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-[13px] font-medium text-white transition-colors cursor-pointer max-w-[200px]"
            >
              <span className="w-2 h-2 rounded-full bg-[#6EE7B7] shrink-0" />
              <span className="truncate">{activeExam.name}</span>
            </button>

            {reviewDueCount > 0 && pathname !== "/revisoes" && (
              <Link
                href="/revisoes"
                className="hidden lg:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-[13px] font-medium text-[#E4F4EE] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Revisões</span>
                <span
                  data-keep-light="true"
                  className="px-1.5 py-0.5 rounded-full bg-white text-[#164E3F] text-[11px] font-bold tabular-nums leading-none"
                >
                  {reviewDueCount}
                </span>
              </Link>
            )}

            <StudyTimer />
            <ThemeToggle />

            <TactileButton
              variant="onDark"
              size="sm"
              onClick={() => openLogModal()}
              aria-label="Registrar estudo"
              className="px-2.5 min-[380px]:px-3 sm:px-4"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Registrar estudo</span>
              <span className="hidden min-[380px]:inline sm:hidden">Registrar</span>
              <kbd className="hidden sm:inline-block text-[11px] font-semibold bg-[#164E3F]/10 text-[#164E3F] px-1.5 py-0.5 rounded ml-0.5">
                N
              </kbd>
            </TactileButton>
          </div>
        </div>
      </header>

      {/* Lateral Slide-Out Navigation Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION_FAST}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 bg-[#1B2230]/45 backdrop-blur-[2px]"
            />

            {/* Slide-In Panel */}
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menu de navegação"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.24, ease: EASE_CALM }}
              className="relative z-10 w-[288px] max-w-[86vw] h-[100dvh] bg-white border-r border-[#DCE2EA] shadow-[16px_0_48px_rgba(24,31,45,0.22)] flex flex-col select-none"
            >
              {/* Drawer Header — matches top bar height & dark green tone */}
              <div className="pt-[env(safe-area-inset-top)] shrink-0 bg-[#164E3F] border-b border-[#0F3D31]">
                <div className="h-14 sm:h-16 px-4 sm:px-5 flex items-center justify-between gap-3">
                  <Link
                    href="/"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 min-w-0"
                  >
                    <BrandLogo className="w-8 h-8 shrink-0" />
                    <span className="text-[16px] sm:text-[16.5px] font-bold tracking-[-0.015em] text-white truncate">
                      Help Concursos
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    aria-label="Fechar menu"
                    className="w-10 h-10 rounded-xl text-[#C8E4DA] hover:text-white hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Exam Workspace Switcher */}
              <div className="px-4 pt-4 pb-3.5 border-b border-[#ECEEF2]">
                <ExamSwitcher />
              </div>

              {/* Navigation Options */}
              <nav className="flex-1 px-3 py-3.5 space-y-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => {
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={clsx(
                        "relative flex items-center justify-between px-3.5 py-2.5 min-h-[44px] rounded-xl text-[15px] font-medium transition-colors duration-150",
                        active
                          ? "bg-[#EDF7F3] text-[#144A3C] border border-[#C5E2D7]/80 font-semibold"
                          : "text-[#556070] hover:text-[#1F2937] hover:bg-[#F3F6F5] border border-transparent"
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          className={clsx(
                            "w-[18px] h-[18px]",
                            active ? "text-[#164E3F]" : "text-[#8490A0]"
                          )}
                        />
                        {item.label}
                      </span>
                      {item.href === "/revisoes" && reviewDueCount > 0 && (
                        <span className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-full bg-[#164E3F] text-white">
                          {reviewDueCount}
                        </span>
                      )}
                      {item.href === "/erros" && openErrorsCount > 0 && (
                        <span className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-full bg-[#FDF2F4] text-[#B83B4E]">
                          {openErrorsCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>

              {/* Weekly Goal Footer */}
              <div className="px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#ECEEF2] bg-[#FAFBFD] space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[#556070] font-medium">
                    Meta da semana
                  </span>
                  <span className="font-semibold tabular-nums text-[#1F2937]">
                    {formatHours(metrics.weekHours)} / {settings.weeklyGoalHours}h
                  </span>
                </div>
                <AnimatedProgressBar
                  percent={metrics.weeklyGoalPct}
                  heightClass="h-1.5"
                />
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Pure White Main Canvas */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-3.5 sm:px-8 py-5 sm:py-8 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-10">
        {isOffline && (
          <div
            role="status"
            className="mb-6 px-4 py-3 rounded-xl bg-[#FDF8EE] border border-[#F1DFC2] text-[13.5px] text-[#7A541D] flex items-center justify-between gap-3"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <WifiOff className="w-4 h-4 shrink-0" />
              Você está offline. Os dados carregados continuam visíveis, mas alterações exigem conexão.
            </span>
          </div>
        )}

        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-8 w-44 bg-[#F2F4F7] rounded-lg" />
            <div className="h-24 bg-[#F6F7F9] rounded-2xl" />
            <div className="h-64 bg-[#F6F7F9] rounded-2xl" />
          </div>
        ) : error && topics.length === 0 ? (
          <div className="min-h-[55vh] flex items-center justify-center">
            <div className="max-w-md w-full p-7 rounded-2xl bg-[#F6F7F9] border border-[#ECEEF2] text-center space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#FDF3F5] text-[#9F3D52] flex items-center justify-center mx-auto">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-[18px] font-bold text-[#2B3445]">
                  Não foi possível carregar seus estudos
                </h2>
                <p className="text-[14px] text-[#5E687B] leading-relaxed">
                  {error}
                </p>
              </div>
              <div className="pt-1 flex justify-center">
                <TactileButton
                  variant="primary"
                  size="md"
                  onClick={() => refresh()}
                >
                  <RefreshCw className="w-4 h-4" />
                  Tentar novamente
                </TactileButton>
              </div>
            </div>
          </div>
        ) : (
          children
        )}
      </main>

      {/* Mobile Bottom Nav (4 primary destinations + More drawer trigger) */}
      <nav
        aria-label="Navegação principal mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#ECEEF2] px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around gap-0.5 select-none"
      >
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "relative flex-1 max-w-[88px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1.5 py-1 rounded-xl text-[11px] font-medium transition-colors",
                active
                  ? "bg-[#EDF7F3] text-[#164E3F] font-semibold"
                  : "text-[#6E7789] active:bg-[#F3F5F7]"
              )}
            >
              <span className="relative flex items-center justify-center">
                <Icon className="w-[18px] h-[18px]" />
                {item.href === "/revisoes" && reviewDueCount > 0 && (
                  <span className="absolute -top-1 -right-2 w-2 h-2 rounded-full bg-[#164E3F]" />
                )}
                {item.href === "/erros" && openErrorsCount > 0 && (
                  <span className="absolute -top-1 -right-2 w-2 h-2 rounded-full bg-[#B83B4E]" />
                )}
              </span>
              <span className="truncate max-w-full leading-tight">
                {item.mobileLabel}
              </span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Mais opções e concursos"
          aria-expanded={menuOpen}
          className={clsx(
            "relative flex-1 max-w-[88px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1.5 py-1 rounded-xl text-[11px] font-medium transition-colors cursor-pointer",
            isMoreRouteActive || menuOpen
              ? "bg-[#EDF7F3] text-[#164E3F] font-semibold"
              : "text-[#6E7789] active:bg-[#F3F5F7]"
          )}
        >
          <Menu className="w-[18px] h-[18px]" />
          <span className="truncate max-w-full leading-tight">Mais</span>
        </button>
      </nav>

      {/* Global Modals */}
      <LogStudyModal />
      <ErrorNoteModal />
      <NewExamModal />
      <TopicDrawer />
    </div>
    </TimerProvider>
  );
}
