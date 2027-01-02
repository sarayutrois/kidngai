"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, Circle, Lock } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  localAnalysisReportMatchesProject,
  readLocalAnalysisReports,
} from "@/lib/local-analysis-report";
import {
  localLoadProfileChangedEvent,
  localLoadProfileMatchesProject,
  readLocalLoadProfileSnapshot,
} from "@/lib/local-load-profile";
import { analysisStorageChangedEvent } from "@/lib/analysis-storage";
import {
  activeProjectChangedEvent,
  readActiveProject,
} from "@/lib/active-project";
import {
  buildApplianceRedirectHref,
  type NavNextTarget,
} from "@/lib/nav-readiness";
import { isProductReportModuleEnabled } from "@/lib/product-config";

type Step = {
  label: string;
  href: string;
  activePaths: string[];
  done: boolean;
  missing: string;
  requiresLoadProfile?: boolean;
  nextTarget?: NavNextTarget;
};

function buildSteps(projectId?: string): Step[] {
  let hasProfile = false;
  let hasAnalysis = false;

  try {
    const profile = readLocalLoadProfileSnapshot();
    hasProfile = Boolean(
      localLoadProfileMatchesProject(profile, projectId) &&
      profile?.canonicalProfile,
    );
    const reports = readLocalAnalysisReports().filter((report) =>
      localAnalysisReportMatchesProject(report, projectId),
    );
    hasAnalysis = reports.some((report) =>
      isProductReportModuleEnabled(report.module),
    );
  } catch {
    // The checklist remains actionable if a legacy or corrupt local value is found.
  }

  return [
    {
      label: "รูปแบบการใช้ไฟ",
      href: "/analysis/load-data/appliances",
      activePaths: [
        "/analysis/load-data",
        "/analysis/load-data/appliances",
        "/analysis/load-data/import",
        "/analysis/load-data/upload",
        "/analysis/load-data/bills",
        "/analysis/load-data/dashboard",
      ],
      done: hasProfile,
      missing: "สร้างจากเครื่องใช้ไฟฟ้าหรือนำเข้าไฟล์",
    },
    {
      label: "วิเคราะห์ทางเลือก",
      href: "/analysis/scenarios",
      activePaths: ["/analysis/scenarios", "/analysis/solar"],
      done: hasAnalysis,
      missing: "เทียบค่าไฟ TOU หรือประเมินโซลาร์",
      requiresLoadProfile: true,
      nextTarget: "tou",
    },
    {
      label: "สรุปและรายงาน",
      href: "/analysis/reports",
      activePaths: ["/analysis/reports"],
      done: hasAnalysis,
      missing: "สร้างรายงานเมื่อพร้อม",
      requiresLoadProfile: true,
      nextTarget: "reports",
    },
  ];
}

export function AnalysisProgress() {
  const pathname = usePathname();
  const [steps, setSteps] = useState<Step[]>([]);
  const refresh = useCallback(
    () => setSteps(buildSteps(readActiveProject(window.localStorage)?.id)),
    [],
  );

  useEffect(() => {
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener(analysisStorageChangedEvent, refresh);
    window.addEventListener(localLoadProfileChangedEvent, refresh);
    window.addEventListener(activeProjectChangedEvent, refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener(analysisStorageChangedEvent, refresh);
      window.removeEventListener(localLoadProfileChangedEvent, refresh);
      window.removeEventListener(activeProjectChangedEvent, refresh);
    };
  }, [pathname, refresh]);

  if (
    !pathname.startsWith("/analysis") ||
    pathname.startsWith("/analysis/unavailable")
  )
    return null;
  const currentIndex = Math.max(
    0,
    steps.findIndex((step) =>
      step.activePaths.some(
        (path) =>
          pathname === path ||
          (path !== "/analysis/load-data" && pathname.startsWith(`${path}/`)),
      ),
    ),
  );

  return (
    <aside
      aria-label="ความคืบหน้าการวิเคราะห์"
      className="mx-auto mt-2 w-full max-w-[1380px] overflow-x-hidden px-4 md:px-6 print:hidden"
    >
      <div className="flex w-full min-w-0 items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card/80 px-3 py-2 backdrop-blur-md dark:border-cyan-400/18 dark:bg-[#0F1824]/85 dark:shadow-[0_10px_28px_rgba(0,0,0,0.3)]">
        <ol
          className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto"
          aria-label="ขั้นตอนการวิเคราะห์"
        >
          {steps.map((step, index) => {
            const active = index === currentIndex;
            const locked = Boolean(
              step.requiresLoadProfile && !steps[0]?.done,
            );
            const targetHref =
              locked && step.nextTarget
                ? buildApplianceRedirectHref(step.nextTarget)
                : step.href;
            const activeStepClass =
              index === 0
                ? "border-cyan-400/60 bg-gradient-to-r from-cyan-500 to-sky-500 font-semibold text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.28)]"
                : index === 1
                  ? "border-emerald-400/60 bg-gradient-to-r from-emerald-500 to-teal-500 font-semibold text-slate-950 shadow-[0_0_16px_rgba(16,185,129,0.28)]"
                  : "border-violet-400/60 bg-gradient-to-r from-violet-500 to-indigo-500 font-semibold text-white shadow-[0_0_16px_rgba(139,92,246,0.3)]";
            return (
              <li key={step.href} className="shrink-0">
                <Link
                  href={targetHref}
                  aria-current={active ? "step" : undefined}
                  data-locked={locked ? "true" : undefined}
                  title={
                    locked
                      ? `กรุณาเลือกเครื่องใช้ไฟฟ้าก่อนเพื่อไปขั้น ${step.label}`
                      : step.done
                        ? "เสร็จแล้ว"
                        : step.missing
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs transition focus:outline-none focus:ring-2 focus:ring-ring ${
                    active
                      ? activeStepClass
                      : step.done
                        ? "border-emerald-500/35 bg-emerald-500/10 font-medium text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
                        : locked
                          ? "border-transparent text-muted-foreground/65 hover:bg-muted/60 hover:text-muted-foreground dark:text-white/45 dark:hover:bg-white/[0.04]"
                          : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
                  }`}
                >
                  {step.done && !active ? (
                    <CheckCircle2
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                    />
                  ) : locked && !active ? (
                    <Lock
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 opacity-70"
                    />
                  ) : (
                    <Circle
                      aria-hidden="true"
                      className={`h-3 w-3 shrink-0 ${active ? (index === 2 ? "text-white/85" : "text-slate-950/75") : "text-muted-foreground/70"}`}
                    />
                  )}
                  <span className="whitespace-nowrap">
                    {index + 1}. {step.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </aside>
  );
}
