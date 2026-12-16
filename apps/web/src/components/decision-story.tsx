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
        "relative isolate scroll-mt-24 overflow-hidden rounded-[24px] border bg-card shadow-panel dark:bg-[#252C2E] dark:shadow-none",
        tone === "positive" && "border-primary/35 dark:border-[#F17837]/40",
        tone === "caution" && "border-warning/45 dark:border-[#EE9B36]/45",
        tone === "neutral" && "border-border dark:border-white/[0.08]",
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "h-1 w-full",
          tone === "caution" ? "bg-warning" : "bg-[#F17837]",
        )}
      />
      {banner ? (
        <div className="relative border-b border-border/60 dark:border-white/10">{banner}</div>
      ) : null}

      <div className="grid gap-6 p-5 lg:grid-cols-[1.08fr_0.92fr] lg:p-7">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="inline-flex items-center gap-1.5 rounded-lg bg-[#F17837]/15 px-3 py-1.5 text-xs font-semibold text-primary dark:text-[#FF9E66]">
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
          <div className="mt-4 flex gap-3 rounded-2xl border border-border bg-muted/40 p-3.5 dark:border-white/[0.08] dark:bg-[#192022]">
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-success"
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
            {evidence.map((item, index) => (
              <div
                key={item.label}
                className={cn(
                  "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl border px-3.5 py-2.5",
                  index === 0
                    ? "border-[#F17837]/35 bg-[#F17837]/[0.08]"
                    : "border-border/60 bg-muted/40 dark:border-white/[0.08] dark:bg-[#192022]",
                )}
              >
                <dt className="text-xs leading-5 text-muted-foreground">
                  {item.label}
                </dt>
                <dd
                  className={cn(
                    "shrink-0 whitespace-nowrap text-right font-semibold tabular-nums",
                    index === 0 ? "text-lg text-[#F17837]" : "text-sm text-card-foreground",
                  )}
                >
                  {item.value}
                </dd>
              </div>
            ))}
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

      <div className="flex flex-col gap-4 bg-primary px-6 py-5 text-primary-foreground md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex gap-3">
          <ArrowRight aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary-foreground/75">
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
