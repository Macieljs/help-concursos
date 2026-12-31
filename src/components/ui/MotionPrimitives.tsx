"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, HTMLMotionProps, motion } from "framer-motion";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { clsx } from "clsx";
import { Topic } from "@/lib/types";

export const EASE_CALM = [0.16, 1, 0.3, 1] as const;

export const TRANSITION_FAST = {
  duration: 0.16,
  ease: EASE_CALM,
};

export const TRANSITION_MEDIUM = {
  duration: 0.26,
  ease: EASE_CALM,
};

interface TactileButtonProps extends Omit<HTMLMotionProps<"button">, "ref"> {
  variant?:
    | "primary"
    | "secondary"
    | "ghost"
    | "soft"
    | "danger"
    | "onDark"
    | "onDarkGhost";
  size?: "xs" | "sm" | "md";
}

export function TactileButton({
  variant = "secondary",
  size = "md",
  className,
  children,
  disabled,
  ...props
}: TactileButtonProps) {
  const variants = {
    primary:
      "bg-[#164E3F] text-white hover:bg-[#0F3D31] border border-[#0F3D31] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_1px_3px_rgba(22,78,63,0.25)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_12px_rgba(22,78,63,0.28)]",
    secondary:
      "bg-white text-[#1F2937] hover:bg-[#F4FAF7] border border-[#DCE2EA] shadow-[0_1px_2px_rgba(31,41,55,0.04)] hover:border-[#B8DCD0] hover:shadow-[0_3px_10px_rgba(22,78,63,0.08)]",
    soft:
      "bg-[#EDF7F3] text-[#144A3C] hover:bg-[#DEF0E9] border border-[#C5E2D7] shadow-[0_1px_2px_rgba(22,78,63,0.05)]",
    ghost:
      "bg-transparent text-[#556070] hover:bg-[#F2F5F7] hover:text-[#1F2937] border border-transparent",
    danger:
      "bg-white text-[#B83B4E] hover:bg-[#FDF2F4] border border-[#F3CDD4]",
    onDark:
      "bg-white text-[#164E3F] hover:bg-[#EDF7F3] border border-white/90 shadow-[0_2px_8px_rgba(0,0,0,0.14)] font-semibold",
    onDarkGhost:
      "bg-white/10 text-white hover:bg-white/20 border border-white/25",
  };

  const sizes = {
    xs: "min-h-[34px] sm:min-h-[32px] px-3 py-1.5 text-[13px] gap-1.5 rounded-lg",
    sm: "min-h-[38px] sm:min-h-[36px] px-3.5 py-1.5 text-[13.5px] gap-1.5 rounded-xl",
    md: "min-h-[42px] sm:min-h-[40px] px-4 py-2 text-[14.5px] gap-2 rounded-xl",
  };

  return (
    <motion.button
      data-keep-light={variant === "onDark" ? "true" : undefined}
      whileTap={disabled ? undefined : { scale: 0.975 }}
      transition={{ duration: 0.11, ease: EASE_CALM }}
      disabled={disabled}
      className={clsx(
        "inline-flex items-center justify-center font-medium transition-[background-color,border-color,box-shadow,color] duration-150 cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2A7B65]/40 focus-visible:ring-offset-1",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  headerTop,
  ariaLabel,
  maxWidthClass = "max-w-3xl",
  panelClassName,
  zIndexClass = "z-[60]",
  onPaste,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  headerTop?: React.ReactNode;
  ariaLabel?: string;
  maxWidthClass?: string;
  panelClassName?: string;
  zIndexClass?: string;
  onPaste?: (e: React.ClipboardEvent) => void;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div
          onPaste={onPaste}
          className={clsx(
            "fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-6",
            zIndexClass
          )}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TRANSITION_FAST}
            onClick={onClose}
            className="fixed inset-0 bg-[#1B2230]/55 backdrop-blur-[4px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel ?? title}
            initial={{ opacity: 0, y: 16, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.99 }}
            transition={{ duration: 0.22, ease: EASE_CALM }}
            className={clsx(
              "relative z-10 w-full bg-white rounded-t-2xl sm:rounded-2xl border-0 sm:border-2 border-[#164E3F]/65 ring-4 ring-[#1B2230]/10 shadow-[0_32px_90px_rgba(24,31,45,0.36),0_10px_28px_rgba(24,31,45,0.18)] max-h-[92dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden",
              maxWidthClass,
              panelClassName
            )}
          >
            <div className="px-4 sm:px-7 py-3.5 sm:py-4 border-b border-[#0F3D31] bg-[#164E3F] flex items-start justify-between gap-3 sm:gap-4 shrink-0">
              <div className="space-y-1 min-w-0">
                {headerTop}
                <h2 className="text-[16.5px] sm:text-[18px] font-bold text-white leading-snug break-words">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[12.5px] sm:text-[13px] text-[#C8E4DA] leading-snug">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl text-[#C8E4DA] hover:text-white hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function PageTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={TRANSITION_MEDIUM}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Clean page title row on the pure white canvas below the dark-green top app bar.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="pb-4 sm:pb-5 border-b border-[#ECEEF2] flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
      <div className="min-w-0">
        <h1 className="text-[22px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#0F1419] leading-tight break-words">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[13.5px] sm:text-[14.5px] text-[#4B5563] mt-1 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 max-w-full">
          {actions}
        </div>
      )}
    </div>
  );
}

export function AnimatedProgressBar({
  percent,
  colorClass = "bg-[#164E3F]",
  trackClass = "bg-[#E6ECE9]",
  heightClass = "h-1.5",
}: {
  percent: number;
  colorClass?: string;
  trackClass?: string;
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className={clsx(
        "w-full rounded-full overflow-hidden",
        trackClass,
        heightClass
      )}
    >
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: clamped / 100 }}
        transition={{ duration: 0.42, ease: EASE_CALM }}
        style={{ transformOrigin: "left center" }}
        className={clsx("h-full w-full rounded-full", colorClass)}
      />
    </div>
  );
}

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  layoutId: string;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        "inline-flex items-center p-1 rounded-xl gap-0.5 bg-[#F3F5F7] border border-[#E6E9F0] max-w-full overflow-x-auto no-scrollbar",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={clsx(
              "relative px-3 sm:px-3.5 py-2 text-[13px] sm:text-[13.5px] font-medium rounded-lg transition-colors duration-150 cursor-pointer select-none whitespace-nowrap shrink-0",
              active
                ? "text-[#144A3C]"
                : "text-[#556070] hover:text-[#1F2937]"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ duration: 0.22, ease: EASE_CALM }}
                className="absolute inset-0 bg-white rounded-lg shadow-[0_1px_3px_rgba(22,78,63,0.12)] border border-[#C5E2D7]"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function TactileSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 text-[14px] font-medium text-[#556070] hover:text-[#1F2937] transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2A7B65]/40 rounded-lg py-1"
    >
      <span
        className={clsx(
          "relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200",
          checked
            ? "bg-[#164E3F] shadow-[inset_0_1px_2px_rgba(0,0,0,0.15)]"
            : "bg-[#D5DCE4] shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)]"
        )}
      >
        <motion.span
          data-keep-light="true"
          layout
          transition={{ duration: 0.18, ease: EASE_CALM }}
          className={clsx(
            "block h-4.5 w-4.5 rounded-full bg-white shadow-[0_1px_3px_rgba(31,41,55,0.22)]",
            checked ? "ml-auto" : "mr-auto"
          )}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}

export function TopicCombobox({
  topics,
  value,
  onChange,
}: {
  topics: Topic[];
  value: string;
  onChange: (topicId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selected = useMemo(
    () => topics.find((t) => t.id === value) ?? null,
    [topics, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return topics;
    return topics.filter(
      (t) =>
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.discipline.toLowerCase().includes(q)
    );
  }, [topics, query]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 20);
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={clsx(
          "w-full px-3.5 py-2.5 rounded-xl bg-white border text-left flex items-center justify-between gap-3 transition-all cursor-pointer",
          open
            ? "border-[#164E3F] ring-2 ring-[#164E3F]/15"
            : "border-[#DCE2EA] hover:border-[#B8DCD0] shadow-[0_1px_2px_rgba(31,41,55,0.03)]"
        )}
      >
        {selected ? (
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-[#1F2937] truncate">
              {selected.title}
            </div>
            <div className="flex items-center gap-2 text-xs text-[#556070] truncate">
              <span className="font-mono font-semibold text-[#144A3C] shrink-0">
                {selected.code}
              </span>
              <span className="truncate">{selected.discipline}</span>
            </div>
          </div>
        ) : (
          <span className="text-sm text-[#8490A0]">Selecionar assunto...</span>
        )}
        <ChevronDown
          className={clsx(
            "w-4 h-4 text-[#8490A0] shrink-0 transition-transform duration-150",
            open && "rotate-180 text-[#164E3F]"
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={TRANSITION_FAST}
            className="relative sm:absolute left-0 right-0 mt-1.5 z-50 bg-white border border-[#DCE2EA] rounded-2xl shadow-[0_14px_36px_rgba(31,41,55,0.14)] overflow-hidden"
          >
            <div className="p-2 border-b border-[#E6E9F0]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8490A0] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar por assunto, código ou disciplina..."
                  className="w-full pl-8 pr-3 py-2 text-[16px] sm:text-[13px] bg-[#F6F7F9] rounded-xl focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#164E3F]"
                />
              </div>
            </div>

            <div className="max-h-[40dvh] sm:max-h-60 overflow-y-auto p-1.5 space-y-0.5">
              {filtered.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#8490A0]">
                  Nenhum assunto encontrado.
                </div>
              ) : (
                filtered.map((t) => {
                  const isSelected = t.id === value;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        onChange(t.id);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={clsx(
                        "w-full px-3 py-2.5 sm:py-2 rounded-xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer",
                        isSelected
                          ? "bg-[#EDF7F3] text-[#144A3C]"
                          : "hover:bg-[#F6F7F9] text-[#1F2937]"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold truncate">
                          {t.title}
                        </div>
                        <div className="flex items-center gap-2 text-[11.5px] text-[#556070] truncate">
                          <span className="font-mono font-semibold text-[#144A3C] shrink-0">
                            {t.code}
                          </span>
                          <span className="truncate">{t.discipline}</span>
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[#164E3F] shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
