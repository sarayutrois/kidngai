"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, Circle, LockKeyhole } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  localAnalysisReportMatchesProject,
  readLocalAnalysisReports,
} from "@/lib/local-analysis-report";
import {
  localLoadProfileMatchesProject,
  readLocalLoadProfileSnapshot,
} from "@/lib/local-load-profile";
import { analysisStorageChangedEvent } from "@/lib/analysis-storage";
import {
  activeProjectChangedEvent,
  readActiveProject,
} from "@/lib/active-project";
import { isProductReportModuleEnabled } from "@/lib/product-config";

type Step = {
  label: string;
  href: string;
  activePaths: string[];
  done: boolean;
  missing: string;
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
      label: "เริ่มต้น",
      href: "/",
      activePaths: ["/", "/analysis/new"],
      done: true,
      missing: "เลือกเป้าหมาย",
    },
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
    },
    {
      label: "สรุปและรายงาน",
      href: "/analysis/reports",
      activePaths: ["/analysis/reports"],
      done: hasAnalysis,
      missing: "สร้างรายงานเมื่อพร้อม",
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
    window.addEventListener(activeProjectChangedEvent, refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener(analysisStorageChangedEvent, refresh);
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
      <div className="flex w-full min-w-0 items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card/70 px-3 py-2 dark:border-white/[0.08] dark:bg-[#252C2E]/65">
        <ol
          className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto"
          aria-label="ขั้นตอนการวิเคราะห์"
        >
          {steps.map((step, index) => {
            const active = index === currentIndex;
            const unlocked =
              index === 0 ||
              steps.slice(0, index).some((item) => item.done) ||
              active;
            return (
              <li key={step.href} className="shrink-0">
                <Link
                  href={step.href}
                  aria-current={active ? "step" : undefined}
                  title={step.done ? "เสร็จแล้ว" : step.missing}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs transition focus:outline-none focus:ring-2 focus:ring-ring ${
                    active
                      ? "border-[#F17837] bg-[#F17837] font-semibold text-white shadow-sm"
                      : step.done
                        ? "border-[#3FB5A5]/35 bg-[#3FB5A5]/10 font-medium text-emerald-700 hover:bg-[#3FB5A5]/15 dark:text-[#7CE5D7]"
                        : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
                  }`}
                >
                  {step.done && !active ? (
                    <CheckCircle2
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-[#3FB5A5]"
                    />
                  ) : unlocked ? (
                    <Circle
                      aria-hidden="true"
                      className={`h-3 w-3 shrink-0 ${active ? "text-white/80" : "text-muted-foreground/70"}`}
                    />
                  ) : (
                    <LockKeyhole
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 text-muted-foreground/60"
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
        <p className="hidden shrink-0 text-[11px] text-muted-foreground xl:block">
          บันทึกอัตโนมัติในเครื่อง
        </p>
      </div>
    </aside>
  );
}
