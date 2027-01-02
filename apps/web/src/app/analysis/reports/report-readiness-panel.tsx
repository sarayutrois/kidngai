"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FileWarning } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type LocalAnalysisReportSnapshot } from "@/lib/local-analysis-snapshot";
import {
  readStoredBillWorkspace,
  storedBillWorkspaceMatchesProject,
} from "@/lib/local-bill-workspace";
import {
  getCurrentAnalysisDataset,
  isLocalAnalysisReportCurrent,
  localAnalysisReportMatchesProject,
  readLocalAnalysisReports,
} from "@/lib/local-analysis-report";
import { isProductReportModuleEnabled } from "@/lib/product-config";
import {
  localLoadProfileMatchesProject,
  readLocalLoadProfileSnapshot,
} from "@/lib/local-load-profile";
import {
  activeProjectChangedEvent,
  readActiveProject,
} from "@/lib/active-project";
import {
  getReportReadinessStatus,
  type ReportReadinessInput,
} from "./report-readiness-state";
import { getAnalysisGoalGuidance } from "@/lib/analysis-preferences";
import { useAnalysisGoal } from "@/lib/use-analysis-goal";

const emptyReadiness: ReportReadinessInput = {
  hasBills: false,
  billMonthCount: 0,
  hasLoadProfile: false,
  hasScenario: false,
  hasSolar: false,
  hasTariffTrace: false,
  hasVerifiedResult: false,
};

const labels = {
  no_data: "ยังไม่มีข้อมูล",
  incomplete: "ข้อมูลไม่ครบ",
  low_confidence: "พร้อมสร้างรายงาน",
  ready: "พร้อมสร้างรายงาน",
} as const;

export function ReportReadinessPanel() {
  const goal = useAnalysisGoal();
  const goalGuidance = getAnalysisGoalGuidance(goal);
  const [readiness, setReadiness] =
    useState<ReportReadinessInput>(emptyReadiness);
  const [staleModules, setStaleModules] = useState<string[]>([]);
  const [exportReports, setExportReports] = useState<
    LocalAnalysisReportSnapshot[]
  >([]);
  const [selectedReportId, setSelectedReportId] = useState("");

  useEffect(() => {
    const refresh = () => {
      try {
        const projectId = readActiveProject(window.localStorage)?.id;
        const workspace = readStoredBillWorkspace();
        const bills =
          workspace?.mode === "user" &&
          storedBillWorkspaceMatchesProject(workspace, projectId)
            ? (workspace.rows ?? [])
            : [];
        const validBills = bills.filter(
          (bill) =>
            /^\d{4}-(0[1-9]|1[0-2])$/.test(bill.month) &&
            Number(bill.energyKwh) > 0 &&
            Number(bill.totalCostThb) > 0,
        );
        const localProfile = readLocalLoadProfileSnapshot();
        const profile = localLoadProfileMatchesProject(localProfile, projectId)
          ? localProfile
          : null;
        const reports = readLocalAnalysisReports().filter(
          (report) =>
            isProductReportModuleEnabled(report.module) &&
            localAnalysisReportMatchesProject(report, projectId),
        );
        const currentDataset = getCurrentAnalysisDataset(projectId);
        const currentReports = reports.filter((report) =>
          isLocalAnalysisReportCurrent(report, currentDataset),
        );
        const staleReports = reports.filter(
          (report) => !isLocalAnalysisReportCurrent(report, currentDataset),
        );
        const hasScenario = currentReports.some(
          (report) => report.module === "scenario",
        );
        const hasSolar = currentReports.some(
          (report) => report.module === "solar",
        );
        const hasVerifiedResult = currentReports.length > 0;
        setStaleModules([
          ...new Set(staleReports.map((report) => report.moduleLabel)),
        ]);
        const prioritizedReports = [...currentReports].sort((left, right) => {
          const preferred = goalGuidance.preferredReportModule;
          if (!preferred) return 0;
          return (
            Number(right.module === preferred) -
            Number(left.module === preferred)
          );
        });
        setExportReports(prioritizedReports);
        setSelectedReportId(prioritizedReports[0]?.id ?? "");
        setReadiness({
          hasBills: validBills.length > 0,
          billMonthCount: validBills.length,
          hasLoadProfile: Boolean(profile?.canonicalProfile),
          hasScenario,
          hasSolar,
          hasTariffTrace: hasScenario || hasSolar,
          hasVerifiedResult,
        });
      } catch {
        setReadiness(emptyReadiness);
        setStaleModules([]);
        setExportReports([]);
        setSelectedReportId("");
      }
    };
    refresh();
    window.addEventListener(activeProjectChangedEvent, refresh);
    return () => window.removeEventListener(activeProjectChangedEvent, refresh);
  }, [goalGuidance.preferredReportModule]);

  const status = useMemo(
    () => getReportReadinessStatus(readiness),
    [readiness],
  );
  const dataChecks = [
    ...(readiness.hasBills
      ? [
          {
            label: "ข้อมูลค่าไฟ",
            done: readiness.hasBills,
            missing: "เพิ่มข้อมูลค่าไฟอย่างน้อย 1 เดือน",
          },
        ]
      : []),
    {
      label: "รูปแบบการใช้ไฟ (Load Profile)",
      done: readiness.hasLoadProfile,
      missing: "สร้างรูปแบบการใช้ไฟจากเครื่องใช้ไฟฟ้า",
    },
  ];
  const analysisChecks = [
    {
      label: "Normal / TOU Scenario",
      module: "scenario" as const,
      done: readiness.hasScenario,
      missing: "รันการเปรียบเทียบ Normal และ TOU แล้วบันทึกรายงาน",
    },
    {
      label: "Solar Analysis",
      module: "solar" as const,
      done: readiness.hasSolar,
      missing: "รันการประเมิน Solar แล้วบันทึกรายงาน",
    },
  ];
  const orderedAnalysisChecks = [...analysisChecks].sort((left, right) => {
    const preferred = goalGuidance.preferredReportModule;
    if (!preferred) return 0;
    return (
      Number(right.module === preferred) - Number(left.module === preferred)
    );
  });
  const checks = [...dataChecks, ...orderedAnalysisChecks];
  const missing = checks
    .filter((item) => !item.done)
    .map((item) => item.missing);
  const hasAnyExportableReport = exportReports.length > 0;
  const displayStatus = hasAnyExportableReport
    ? "ready"
    : !readiness.hasLoadProfile && !readiness.hasBills
      ? "no_data"
      : "incomplete";
  const canExport = hasAnyExportableReport;
  const exportReason = canExport
    ? "เลือกเปิดรายงานที่บันทึกไว้เพื่อ export"
    : (missing[0] ?? "ยังไม่มีรายงานที่บันทึกไว้");

  return (
    <>
      <Card className="border-violet-500/30 bg-card shadow-panel dark:border-violet-400/30 dark:bg-gradient-to-b dark:from-[#141729] dark:to-[#0c141f]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-violet-600 ring-1 ring-violet-400/35 dark:bg-violet-400/20 dark:text-violet-300">
              <FileWarning aria-hidden="true" className="h-4 w-4" />
            </span>
            สถานะรายงานปัจจุบัน
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                displayStatus === "ready"
                  ? "success"
                  : displayStatus === "no_data"
                    ? "outline"
                    : "warning"
              }
            >
              {labels[displayStatus]}
            </Badge>
          </div>
          <div className="grid gap-2">
            {checks.map((item) => (
              <div
                key={item.label}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                  item.done
                    ? "border-emerald-500/35 bg-emerald-500/[0.06] dark:border-emerald-400/35 dark:bg-emerald-400/[0.08]"
                    : "border-border/80 bg-muted/25 dark:border-cyan-400/18 dark:bg-[#0e1724]/85"
                }`}
              >
                <span className="text-sm font-medium">{item.label}</span>
                <Badge variant={item.done ? "success" : "outline"}>
                  {item.done ? "มีข้อมูล" : "ยังขาด"}
                </Badge>
              </div>
            ))}
          </div>
          {displayStatus === "no_data" ? (
            <p className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
              ยังไม่มีข้อมูลสำหรับสร้างรายงาน
              สร้างรูปแบบการใช้ไฟแล้ววิเคราะห์ TOU หรือ Solar ก่อน
            </p>
          ) : null}
          {displayStatus === "incomplete" ? (
            <div className="rounded-md border border-warning bg-warning/10 p-3 text-sm">
              <p className="font-medium">
                กดบันทึกรายงานได้จากหน้าเปรียบเทียบ TOU หรือหน้าประเมิน Solar
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                {missing.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {staleModules.length ? (
            <div className="rounded-md border border-warning bg-warning/10 p-3 text-sm leading-6">
              <p className="font-medium">ผลลัพธ์เดิมไม่ตรงกับข้อมูลปัจจุบัน</p>
              <p className="mt-1 text-muted-foreground">
                กรุณาคำนวณ {staleModules.join(" และ ")}{" "}
                ใหม่ก่อนสร้างหรือส่งออกรายงาน
              </p>
            </div>
          ) : null}
          <div>
            {canExport && selectedReportId ? (
              <div className="grid gap-2">
                <p className="text-xs text-muted-foreground">
                  เลือกผลวิเคราะห์ที่ใช้ข้อมูลชุดปัจจุบัน แล้วส่งออก PDF, CSV หรือพิมพ์จากหน้ารายงานนั้น
                </p>
                {exportReports.length > 1 ? (
                  <label className="grid gap-1 text-sm font-medium">
                    รายงานที่ต้องการส่งออก
                    <select
                      className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                      value={selectedReportId}
                      onChange={(event) =>
                        setSelectedReportId(event.target.value)
                      }
                    >
                      {exportReports.map((report) => (
                        <option key={report.id} value={report.id}>
                          {report.moduleLabel} ·{" "}
                          {new Date(report.createdAt).toLocaleString("th-TH")}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                <Link
                  className="inline-flex h-10 w-fit items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  href={`/analysis/reports/${selectedReportId}`}
                >
                  เปิดรายงานเพื่อส่งออก
                </Link>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                ยัง export ไม่ได้: {exportReason}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
