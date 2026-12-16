"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  FileText,
  Lightbulb,
  Scale,
  Search,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";

export type ResultInsightModalProps = {
  open: boolean;
  onClose: () => void;
  eyebrow?: string | undefined;
  title: string;
  subtitle?: string | undefined;
  card1: {
    variant: "solar" | "tou";
    title: string;
    donutPrimaryLabel: string;
    donutPrimaryPct: number;
    donutSecondaryLabel: string;
    donutSecondaryPct: number;
    donutPrimaryTone?: "amber" | "emerald" | undefined;
    description: string;
  };
  card2: {
    title: string;
    highlight: string;
    sublabel: string;
    barLeftLabel: string;
    barRightLabel: string;
    barTopPct: number;
    barBottomPct: number;
    description: string;
  };
  card3: {
    title: string;
    tips: string[];
  };
  nextStepsTitle?: string | undefined;
  nextSteps: Array<{
    label: string;
    icon: "trend" | "search" | "scale" | "clock" | "sun" | "file";
  }>;
  primaryCta?:
    | {
        label: string;
        href?: string | undefined;
        onClick?: (() => void) | undefined;
      }
    | undefined;
};

const emptySubscribe = () => () => {};

export function ResultInsightModal({
  open,
  onClose,
  eyebrow = "ทำความเข้าใจผลประเมินของคุณ",
  title,
  subtitle = "สรุปเหตุผลหลัก 3 ข้อ พร้อมข้อเสนอแนะที่ช่วยให้คุ้มค่าขึ้น",
  card1,
  card2,
  card3,
  nextStepsTitle = "ทางเลือกถัดไปเพื่อความคุ้มค่า",
  nextSteps,
  primaryCta,
}: ResultInsightModalProps) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const primaryTone = card1.donutPrimaryTone ?? "amber";
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!isClient) return null;

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open ? (
          <motion.div
            key="result-insight-backdrop"
            aria-modal="true"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                onClose();
              }
            }}
            role="dialog"
          >
            <motion.div
              key="result-insight-dialog"
              className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-white/10 bg-[#141A21] p-5 text-slate-100 shadow-2xl sm:p-6 md:p-7"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
            >
              {/* Subtle warm ambient top glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-40 rounded-t-3xl bg-gradient-to-b from-amber-500/10 via-amber-500/[0.03] to-transparent"
              />

              {/* Close button */}
              <button
                aria-label="ปิดหน้าต่าง"
                className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-amber-400/60 md:right-6 md:top-6"
                onClick={onClose}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Header */}
              <div className="relative pr-10">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-300">
                  <Lightbulb aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{eyebrow}</span>
                </div>
                <h2 className="mt-3 text-xl font-bold tracking-tight text-white md:text-2xl">
                  {title}
                </h2>
                <p className="mt-1 text-sm text-slate-300">{subtitle}</p>
              </div>

              {/* 3 Insight Cards */}
              <div className="relative mt-5 grid gap-4 md:grid-cols-3">
                {/* Card 1: Amber tint */}
                <div className="flex flex-col rounded-2xl border border-amber-400/35 bg-gradient-to-b from-amber-500/[0.11] via-[#1B2129] to-[#171D25] p-5">
                  <div className="mx-auto flex h-24 items-center justify-center">
                    {card1.variant === "solar" ? (
                      <SolarHouseIllustration />
                    ) : (
                      <TouScheduleIllustration />
                    )}
                  </div>
                  <h3 className="mt-2 text-center text-base font-semibold text-white">
                    {card1.title}
                  </h3>
                  <div className="my-4">
                    <InsightDonutChart
                      primaryLabel={card1.donutPrimaryLabel}
                      primaryPct={card1.donutPrimaryPct}
                      primaryTone={primaryTone}
                      secondaryLabel={card1.donutSecondaryLabel}
                      secondaryPct={card1.donutSecondaryPct}
                    />
                  </div>
                  <p className="mt-auto text-center text-xs leading-5 text-slate-300">
                    {card1.description}
                  </p>
                </div>

                {/* Card 2: Slate/Blue tint */}
                <div className="flex flex-col rounded-2xl border border-white/12 bg-gradient-to-b from-slate-500/[0.12] via-[#1B222C] to-[#171D25] p-5">
                  <div className="mx-auto flex h-24 items-center justify-center">
                    <PaybackCoinsIllustration />
                  </div>
                  <h3 className="mt-2 text-center text-base font-semibold text-white">
                    {card2.title}
                  </h3>
                  <div className="mt-3 text-center">
                    <p className="text-xl font-bold text-amber-300">
                      {card2.highlight}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-300">
                      {card2.sublabel}
                    </p>
                  </div>
                  <div className="my-4 rounded-xl border border-white/5 bg-black/20 p-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span>{card2.barLeftLabel}</span>
                      <span>{card2.barRightLabel}</span>
                    </div>
                    <div className="mt-2 grid gap-2">
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-700/70">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all"
                          style={{
                            width: `${clampBarPercent(card2.barTopPct)}%`,
                          }}
                        />
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-700/70">
                        <div
                          className="h-full rounded-full bg-amber-300/85 transition-all"
                          style={{
                            width: `${clampBarPercent(card2.barBottomPct)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <p className="mt-auto text-center text-xs leading-5 text-slate-300">
                    {card2.description}
                  </p>
                </div>

                {/* Card 3: Emerald tint */}
                <div className="flex flex-col rounded-2xl border border-emerald-400/35 bg-gradient-to-b from-emerald-500/[0.14] via-[#182925] to-[#14201E] p-5">
                  <div className="mx-auto flex h-24 items-center justify-center">
                    <TipsCheckBulbIllustration />
                  </div>
                  <h3 className="mt-2 text-center text-base font-semibold text-white">
                    {card3.title}
                  </h3>
                  <ul className="mt-4 grid gap-2.5 text-xs leading-5 text-slate-200">
                    {card3.tips.map((tip) => (
                      <li key={tip} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400"
                        />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Next Steps Row */}
              <div className="relative mt-5">
                <p className="text-sm font-semibold text-white">
                  {nextStepsTitle}
                </p>
                <div className="mt-2.5 grid gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center">
                  {nextSteps.slice(0, 3).map((step, index) => (
                    <div className="contents" key={step.label}>
                      <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-amber-300">
                          {renderNextStepIcon(step.icon)}
                        </span>
                        <span className="text-xs font-medium leading-4 text-slate-200">
                          {step.label}
                        </span>
                      </div>
                      {index < Math.min(nextSteps.length, 3) - 1 ? (
                        <ArrowRight
                          aria-hidden="true"
                          className="mx-auto hidden h-4 w-4 text-slate-400 md:block"
                        />
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="relative mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-white/10 pt-4">
                <button
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-4 text-sm font-medium text-slate-200 transition hover:bg-white/10"
                  onClick={onClose}
                  type="button"
                >
                  ปิดหน้าต่าง
                </button>
                {primaryCta ? (
                  primaryCta.href ? (
                    <Link
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 text-sm font-semibold text-slate-950 shadow-md transition hover:brightness-105"
                      href={primaryCta.href}
                      onClick={onClose}
                    >
                      <span>{primaryCta.label}</span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </Link>
                  ) : (
                    <button
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 text-sm font-semibold text-slate-950 shadow-md transition hover:brightness-105"
                      onClick={() => {
                        primaryCta.onClick?.();
                        onClose();
                      }}
                      type="button"
                    >
                      <span>{primaryCta.label}</span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </button>
                  )
                ) : null}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}

function clampBarPercent(value: number) {
  if (!Number.isFinite(value)) return 8;
  return Math.min(100, Math.max(8, Math.round(value)));
}

function renderNextStepIcon(
  icon: "trend" | "search" | "scale" | "clock" | "sun" | "file",
): ReactNode {
  switch (icon) {
    case "trend":
      return <TrendingUp aria-hidden="true" className="h-3.5 w-3.5" />;
    case "search":
      return <Search aria-hidden="true" className="h-3.5 w-3.5" />;
    case "scale":
      return <Scale aria-hidden="true" className="h-3.5 w-3.5" />;
    case "clock":
      return <Clock aria-hidden="true" className="h-3.5 w-3.5" />;
    case "sun":
      return <Sun aria-hidden="true" className="h-3.5 w-3.5" />;
    case "file":
      return <FileText aria-hidden="true" className="h-3.5 w-3.5" />;
  }
}

function InsightDonutChart({
  primaryLabel,
  primaryPct,
  primaryTone,
  secondaryLabel,
  secondaryPct,
}: {
  primaryLabel: string;
  primaryPct: number;
  primaryTone: "amber" | "emerald";
  secondaryLabel: string;
  secondaryPct: number;
}) {
  const safePrimary = Math.min(100, Math.max(0, primaryPct));
  const safeSecondary = Math.min(100, Math.max(0, secondaryPct));
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const arcLength = (safePrimary / 100) * circumference;
  const strokeColor = primaryTone === "emerald" ? "#34D399" : "#F59E0B";
  const labelColor =
    primaryTone === "emerald" ? "text-emerald-300" : "text-amber-300";

  return (
    <div className="flex items-center justify-center gap-3.5">
      <div className="text-right">
        <p className="text-[11px] text-slate-300">{primaryLabel}</p>
        <p className={`text-sm font-bold ${labelColor}`}>
          {Math.round(safePrimary)}%
        </p>
      </div>
      <svg
        aria-label={`${primaryLabel} ${Math.round(safePrimary)}%, ${secondaryLabel} ${Math.round(safeSecondary)}%`}
        className="h-16 w-16 -rotate-90"
        viewBox="0 0 68 68"
      >
        <circle
          cx="34"
          cy="34"
          fill="none"
          r={radius}
          stroke="#475569"
          strokeOpacity="0.55"
          strokeWidth="9"
        />
        <circle
          cx="34"
          cy="34"
          fill="none"
          r={radius}
          stroke={strokeColor}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
          strokeWidth="9"
        />
      </svg>
      <div className="text-left">
        <p className="text-[11px] text-slate-300">{secondaryLabel}</p>
        <p className="text-sm font-bold text-slate-200">
          {Math.round(safeSecondary)}%
        </p>
      </div>
    </div>
  );
}

function SolarHouseIllustration() {
  return (
    <svg
      aria-hidden="true"
      className="h-20 w-28"
      fill="none"
      viewBox="0 0 120 88"
    >
      {/* Sun */}
      <circle cx="25" cy="24" fill="#F59E0B" opacity="0.22" r="14" />
      <circle cx="25" cy="24" fill="#FBBF24" r="8" />
      <path
        d="M25 11v3M25 34v3M12 24h3M35 24h3M15.8 14.8l2.1 2.1M32.1 31.1l2.1 2.1M34.2 14.8l-2.1 2.1M17.9 31.1l-2.1 2.1"
        stroke="#FBBF24"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
      {/* Crescent moon */}
      <path
        d="M95 16a8.5 8.5 0 1 0 9.5 11.2A7 7 0 0 1 95 16Z"
        fill="#94A3B8"
      />
      {/* House base */}
      <rect
        fill="#E2E8F0"
        height="30"
        rx="3"
        stroke="#334155"
        strokeWidth="2"
        width="46"
        x="37"
        y="46"
      />
      {/* Roof */}
      <path
        d="M31 48 60 26l29 22H31Z"
        fill="#64748B"
        stroke="#1E293B"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      {/* Solar panels on roof */}
      <path
        d="M46 44 60 32l14 12H46Z"
        fill="#0EA5E9"
        stroke="#BAE6FD"
        strokeLinejoin="round"
        strokeWidth="1.2"
      />
      {/* Door & Windows */}
      <rect fill="#F59E0B" height="16" rx="1.5" width="10" x="45" y="60" />
      <rect fill="#38BDF8" height="10" rx="1.5" width="12" x="63" y="54" />
    </svg>
  );
}

function TouScheduleIllustration() {
  return (
    <svg
      aria-hidden="true"
      className="h-20 w-28"
      fill="none"
      viewBox="0 0 120 88"
    >
      {/* Sun & Moon */}
      <circle cx="24" cy="24" fill="#FBBF24" r="7.5" />
      <path
        d="M95 17a8 8 0 1 0 9 10.5A6.5 6.5 0 0 1 95 17Z"
        fill="#34D399"
      />
      {/* Clock circle */}
      <circle
        cx="60"
        cy="46"
        fill="#1E293B"
        r="24"
        stroke="#94A3B8"
        strokeWidth="2.5"
      />
      <path
        d="M60 22a24 24 0 0 1 24 24"
        stroke="#F59E0B"
        strokeLinecap="round"
        strokeWidth="4"
      />
      <path
        d="M60 70a24 24 0 0 1-24-24"
        stroke="#34D399"
        strokeLinecap="round"
        strokeWidth="4"
      />
      <path
        d="M60 33v14l9 6"
        stroke="#F8FAFC"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.5"
      />
      <circle cx="60" cy="47" fill="#FBBF24" r="2.5" />
    </svg>
  );
}

function PaybackCoinsIllustration() {
  return (
    <svg
      aria-hidden="true"
      className="h-20 w-28"
      fill="none"
      viewBox="0 0 120 88"
    >
      {/* Coin stack */}
      <ellipse cx="40" cy="64" fill="#D97706" rx="13" ry="4.5" />
      <ellipse cx="40" cy="57" fill="#F59E0B" rx="13" ry="4.5" />
      <ellipse cx="40" cy="50" fill="#FBBF24" rx="13" ry="4.5" />
      <ellipse cx="40" cy="43" fill="#FCD34D" rx="13" ry="4.5" />
      {/* Clock behind */}
      <circle
        cx="72"
        cy="40"
        fill="#FECACA"
        r="19"
        stroke="#F87171"
        strokeWidth="2.5"
      />
      <circle cx="72" cy="40" fill="#FEF2F2" r="14.5" />
      <path
        d="M72 30v10l7 4"
        stroke="#DC2626"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
      {/* Front coin & status */}
      <circle
        cx="60"
        cy="60"
        fill="#FBBF24"
        r="11"
        stroke="#B45309"
        strokeWidth="1.5"
      />
      <text
        fill="#78350F"
        fontSize="12"
        fontWeight="bold"
        textAnchor="middle"
        x="60"
        y="64"
      >
        ฿
      </text>
      <circle cx="84" cy="60" fill="#EF4444" r="9.5" />
      <path
        d="m80.5 56.5 7 7m0-7-7 7"
        stroke="#FFFFFF"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function TipsCheckBulbIllustration() {
  return (
    <svg
      aria-hidden="true"
      className="h-20 w-28"
      fill="none"
      viewBox="0 0 120 88"
    >
      {/* Check badge */}
      <circle
        cx="46"
        cy="46"
        fill="#10B981"
        r="18"
        stroke="#A7F3D0"
        strokeWidth="2"
      />
      <path
        d="m38 46 5.5 5.5L54 40"
        stroke="#FFFFFF"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3"
      />
      {/* Glowing Bulb */}
      <circle cx="78" cy="42" fill="#FDE047" opacity="0.22" r="19" />
      <path
        d="M78 26c-7.5 0-13.5 5.8-13.5 13 0 4.8 2.6 8.5 6 11.3 1.4 1.1 2.2 2.7 2.5 4.4h10c.3-1.7 1.1-3.3 2.5-4.4 3.4-2.8 6-6.5 6-11.3 0-7.2-6-13-13.5-13Z"
        fill="#FDE047"
        stroke="#FEF08A"
        strokeWidth="1.5"
      />
      <rect fill="#94A3B8" height="4.5" rx="1.5" width="11" x="72.5" y="55" />
      <rect fill="#64748B" height="3.5" rx="1.5" width="8" x="74" y="61" />
    </svg>
  );
}
