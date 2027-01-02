import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
} from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type DecisionEvidence = {
  label: string;
  value: string;
};

export function DecisionStory({
  eyebrow = "คำตอบหลักของคุณ",
  title,
  reason,
  evidence,
  limitations = [],
  nextAction,
  confidence,
  tone = "positive",
  actions,
  banner,
  badge,
}: {
  eyebrow?: string;
  title: string;
  reason: string;
  evidence: DecisionEvidence[];
  limitations?: string[];
  nextAction: string;
  confidence?: string;
  tone?: "positive" | "caution" | "neutral";
  actions?: ReactNode;
  banner?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <section
      aria-label="คำตอบหลักจากผลการวิเคราะห์"
      data-testid="decision-answer"
      className={cn(
        "relative isolate scroll-mt-24 overflow-hidden rounded-[24px] border bg-card shadow-[0_12px_36px_rgba(15,23,42,0.06)] dark:bg-gradient-to-b dark:from-[#121D2A] dark:to-[#0C141F] dark:shadow-[0_20px_48px_rgba(0,0,0,0.45)]",
        tone === "positive" && "border-emerald-500/45 dark:border-emerald-400/45",
        tone === "caution" && "border-amber-500/45 dark:border-amber-400/45",
        tone === "neutral" && "border-cyan-500/35 dark:border-cyan-400/35",
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "h-1.5 w-full",
          tone === "positive" &&
            "bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400",
          tone === "caution" &&
            "bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500",
          tone === "neutral" &&
            "bg-gradient-to-r from-sky-400 via-cyan-400 to-indigo-400",
        )}
      />
      {banner ? (
        <div className="relative border-b border-border/60 dark:border-white/10">{banner}</div>
      ) : null}

      <div className="grid gap-6 p-5 lg:grid-cols-[1.08fr_0.92fr] lg:p-7">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold",
                tone === "positive" &&
                  "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-400/15 dark:text-emerald-300",
                tone === "caution" &&
                  "border-amber-500/35 bg-amber-500/12 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300",
                tone === "neutral" &&
                  "border-cyan-500/35 bg-cyan-500/12 text-cyan-800 dark:border-cyan-400/40 dark:bg-cyan-400/15 dark:text-cyan-300",
              )}
            >
              <FileCheck2 aria-hidden="true" className="h-3.5 w-3.5" />
              {eyebrow}
            </p>
            {badge}
            {confidence ? (
              <Badge className="bg-card" variant="outline">
                {confidence}
              </Badge>
            ) : null}
          </div>
          <h2 className="mt-4 max-w-3xl text-2xl font-semibold leading-tight tracking-tight text-card-foreground md:text-3xl">
            {title}
          </h2>
          <div className="mt-4 flex gap-3 rounded-2xl border border-border bg-muted/40 p-3.5 dark:border-cyan-400/18 dark:bg-[#0E1824]/90">
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500 dark:text-emerald-400"
            />
            <div>
              <p className="text-sm font-semibold text-card-foreground">
                เหตุผลที่ระบบเลือกคำตอบนี้
              </p>
              <p className="mt-1 text-sm leading-6 text-foreground/85">
                {reason}
              </p>
            </div>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-card-foreground">
            ตัวเลขที่ยืนยันคำตอบ
          </p>
          <dl className="mt-3 grid gap-2">
            {evidence.map((item, index) => {
              const accentClass =
                index === 0
                  ? tone === "caution"
                    ? "border-amber-500/40 bg-amber-500/10 dark:border-amber-400/40 dark:bg-amber-400/10"
                    : "border-emerald-500/40 bg-emerald-500/10 dark:border-emerald-400/40 dark:bg-emerald-400/10"
                  : index === 1
                    ? "border-cyan-500/25 bg-cyan-500/[0.04] dark:border-cyan-400/25 dark:bg-[#0F1926]/90"
                    : index === 2
                      ? "border-violet-500/25 bg-violet-500/[0.04] dark:border-violet-400/25 dark:bg-[#0F1926]/90"
                      : "border-sky-500/25 bg-sky-500/[0.04] dark:border-sky-400/25 dark:bg-[#0F1926]/90";
              const valueClass =
                index === 0
                  ? tone === "caution"
                    ? "text-lg text-amber-600 dark:text-amber-300"
                    : "text-lg text-emerald-600 dark:text-emerald-300"
                  : "text-sm text-card-foreground";
              return (
                <div
                  key={item.label}
                  className={cn(
                    "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl border px-3.5 py-2.5",
                    accentClass,
                  )}
                >
                  <dt className="text-xs leading-5 text-muted-foreground">
                    {item.label}
                  </dt>
                  <dd
                    className={cn(
                      "shrink-0 whitespace-nowrap text-right font-semibold tabular-nums",
                      valueClass,
                    )}
                  >
                    {item.value}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </div>

      {limitations.length > 0 ? (
        <div className="flex gap-3 border-t border-warning/20 bg-warning/[0.07] px-6 py-4 lg:px-8">
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-warning"
          />
          <div>
            <p className="text-xs font-semibold">ข้อจำกัดที่ควรรู้</p>
            <ul className="mt-1 grid gap-1 text-sm leading-6 text-foreground/70">
              {limitations.map((limitation) => (
                <li key={limitation}>{limitation}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 border-t border-cyan-400/25 bg-gradient-to-r from-[#0d2134] via-[#122a40] to-[#1a2234] px-6 py-5 text-white md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex gap-3">
          <ArrowRight aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-cyan-200/80">
              ขั้นตอนถัดไป
            </p>
            <p className="mt-1 text-base font-semibold leading-6">
              {nextAction}
            </p>
          </div>
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
        ) : null}
      </div>
    </section>
  );
}
