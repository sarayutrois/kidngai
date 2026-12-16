"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, History, RefreshCw } from "lucide-react";
import {
  createScenarioInputFromCanonicalLoadProfile,
  runScenarioComparison,
  type ScenarioComparisonResult,
} from "@thai-energy-planner/calculation-engine";
import { getOfficialThaiTariffPair } from "@thai-energy-planner/tariff-engine";
import type {
  Authority,
  CanonicalLoadProfile,
} from "@thai-energy-planner/shared-types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnalysisDataTrustCard } from "@/components/analysis-data-trust-card";
import { assessAnalysisDataTrust } from "@/lib/analysis-data-trust";
import {
  hydrateLocalLoadProfileSnapshot,
  isSampleLocalLoadProfile,
  localLoadProfileMatchesProject,
  formatLocalLoadProfileLabel,
  listDistinctLocalLoadProfileSnapshots,
  readLocalLoadProfileSnapshot,
  selectLocalLoadProfileSnapshot,
  type LocalLoadProfileSnapshot,
} from "@/lib/local-load-profile";
import { authenticatedFetch } from "@/lib/auth-fetch";
import {
  activeProjectChangedEvent,
  readActiveProject,
  type ActiveProject,
} from "@/lib/active-project";
import { ScenarioView } from "./scenario-view";
import { LocalBillResultContext } from "@/components/local-bill-result-context";
import { readLocalBillReportSnapshot } from "@/lib/local-bill-report";
import {
  readStoredBillWorkspace,
  storedBillWorkspaceMatchesProject,
} from "@/lib/local-bill-workspace";
import type {
  LocalAnalysisReportDraft,
  StoredBillWorkspace,
} from "@/lib/local-analysis-snapshot";
import { isProductFeatureEnabled } from "@/lib/product-config";

const cloudWorkspacesEnabled = isProductFeatureEnabled("cloudWorkspaces");

export function CanonicalScenarioPanel() {
  const [snapshot, setSnapshot] = useState<LocalLoadProfileSnapshot | null>(
    null,
  );
  const [profiles, setProfiles] = useState<LocalLoadProfileSnapshot[]>([]);
  const [accountProfiles, setAccountProfiles] = useState<
    Array<{ id: string; name: string; intervalCount: number }>
  >([]);
  const [authority, setAuthority] = useState<Authority>("PEA");
  const [customerSegment, setCustomerSegment] = useState<
    "residential" | "small_business"
  >("residential");
  const [showHistory, setShowHistory] = useState(false);
  const [hasBillContext, setHasBillContext] = useState(false);
  const [billWorkspace, setBillWorkspace] =
    useState<StoredBillWorkspace | null>(null);
  const [activeProject, setActiveProject] = useState<ActiveProject | null>(
    null,
  );
  const [isHydrated, setIsHydrated] = useState(false);

  function refreshProfiles() {
    setProfiles(listDistinctLocalLoadProfileSnapshots());
    setSnapshot(readLocalLoadProfileSnapshot());
  }

  useEffect(() => {
    refreshProfiles();
    const refreshAccountProfiles = () => {
      const project = readActiveProject(window.localStorage);
      setActiveProject(project);
      const storedWorkspace = readStoredBillWorkspace();
      const matchingWorkspace =
        storedWorkspace?.mode === "user" &&
        storedBillWorkspaceMatchesProject(storedWorkspace, project?.id)
          ? storedWorkspace
          : null;
      setBillWorkspace(matchingWorkspace);
      setHasBillContext(
        Boolean(matchingWorkspace) && Boolean(readLocalBillReportSnapshot()),
      );
      if (!cloudWorkspacesEnabled) {
        setAccountProfiles([]);
        return;
      }
      const query = project
        ? `?projectId=${encodeURIComponent(project.id)}`
        : "";
      void authenticatedFetch(`/api/load-profiles${query}`)
        .then(async (response) => {
          if (!response.ok) return null;
          return response.json() as Promise<{
            profiles?: Array<{
              id: string;
              name: string;
              intervalCount: number;
            }>;
          }>;
        })
        .then((payload) => setAccountProfiles(payload?.profiles ?? []))
        .catch(() => setAccountProfiles([]));
    };
    refreshAccountProfiles();
    setIsHydrated(true);
    window.addEventListener(activeProjectChangedEvent, refreshAccountProfiles);
    return () =>
      window.removeEventListener(
        activeProjectChangedEvent,
        refreshAccountProfiles,
      );
  }, []);

  const activeSnapshot = localLoadProfileMatchesProject(
    snapshot,
    activeProject?.id,
  )
    ? snapshot
    : null;
  const availableProfiles = profiles.filter((profile) =>
    localLoadProfileMatchesProject(profile, activeProject?.id),
  );
  const profile: CanonicalLoadProfile | null =
    activeSnapshot?.canonicalProfile ?? null;
  const dataTrust = useMemo(
    () =>
      assessAnalysisDataTrust({
        profileSnapshot: activeSnapshot,
        bills: (billWorkspace?.rows ?? [])
          .map((row) => ({
            month: row.month,
            energyKwh: Number(row.energyKwh),
            totalCostThb: Number(row.totalCostThb),
            authority: row.authority,
            meterMode: row.meterMode,
          }))
          .filter(
            (bill) =>
              Number.isFinite(bill.energyKwh) &&
              Number.isFinite(bill.totalCostThb),
          ),
      }),
    [activeSnapshot, billWorkspace],
  );

  const result = useMemo(() => {
    if (!profile) return null;
    try {
      const monthlyEnergyKwh = profile.intervals.reduce(
        (sum, interval) => sum + interval.energyKwh,
        0,
      );
      const billDate = profile.period.startInclusive.slice(0, 10);
      const tariffs = getOfficialThaiTariffPair({
        authority,
        customerSegment,
        billDate,
        monthlyEnergyKwh,
        voltageLevel: "low_voltage",
      });
      return runScenarioComparison(
        createScenarioInputFromCanonicalLoadProfile({
          profile,
          normalTariff: tariffs.normalTariff,
          touTariff: tariffs.touTariff,
          billDate,
          meterSwitchingCostThb: 2500,
        }),
      );
    } catch (caught) {
      return {
        error:
          caught instanceof Error
            ? caught.message
            : "ไม่สามารถคำนวณผลเปรียบเทียบได้",
      };
    }
  }, [authority, customerSegment, profile]);
  const comparison = result && !("error" in result) ? result : null;
  const reportDraft =
    comparison && profile
      ? buildScenarioReportDraft(comparison, profile)
      : undefined;

  if (!isHydrated) {
    return (
      <Card className="mt-6 border-dashed">
        <CardContent className="flex items-center gap-3 p-6 text-sm text-muted-foreground">
          <RefreshCw
            aria-hidden="true"
            className="h-4 w-4 animate-spin text-primary"
          />
          กำลังโหลดรูปแบบการใช้ไฟที่บันทึกไว้…
        </CardContent>
      </Card>
    );
  }

  if (!profile || !activeSnapshot) {
    return (
      <Card className="mt-6 border-dashed">
        <CardHeader>
          <CardTitle>
            {activeProject
              ? `ยังไม่มี Load Profile ของโปรเจกต์ “${activeProject.name}” สำหรับเปรียบเทียบ`
              : "ยังไม่มี Load Profile สำหรับเปรียบเทียบ"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-6 text-muted-foreground">
            นำเข้าไฟล์ CSV หรือสร้างโปรไฟล์จากเครื่องใช้ไฟฟ้าก่อน
            แล้วกลับมาคำนวณ Scenario ได้ทันที
          </p>
          {billWorkspace?.rows && billWorkspace.rows.length > 0 ? (
            <div className="mt-3 rounded-lg border border-primary/25 bg-primary/[0.04] p-3 text-xs leading-5 text-foreground/85">
              <span className="font-semibold text-primary">
                💡 พบข้อมูลบิลแล้ว {billWorkspace.rows.length} เดือน:
              </span>{" "}
              การเปรียบเทียบ TOU จำเป็นต้องทราบช่วงเวลาการใช้ไฟ
              (กลางวัน/กลางคืน) แนะนำให้สร้าง Load Profile จากเครื่องใช้ไฟฟ้าใน
              2–3 นาทีเพื่อเริ่มคำนวณ
            </div>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
              href="/analysis/load-data/import"
            >
              นำเข้าไฟล์โหลด
            </a>
            <a
              className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-medium"
              href="/analysis/load-data/appliances"
            >
              สร้างจากเครื่องใช้ไฟฟ้า
            </a>
          </div>
          {cloudWorkspacesEnabled && accountProfiles.length > 0 ? (
            <label className="mt-4 grid max-w-xl gap-1 text-sm font-medium">
              หรือเลือก Load Profile ที่บันทึกในบัญชี
              <select
                className="h-10 rounded-md border border-input bg-background px-3"
                defaultValue=""
                onChange={(event) => {
                  const id = event.target.value;
                  if (!id) return;
                  void authenticatedFetch(`/api/load-profiles/${id}`)
                    .then(async (response) => {
                      if (!response.ok) return null;
                      return response.json() as Promise<{
                        profile?: {
                          id: string;
                          canonicalProfile?: CanonicalLoadProfile;
                        };
                      }>;
                    })
                    .then((payload) => {
                      const remote = payload?.profile;
                      if (!remote?.canonicalProfile) return;
                      const hydrated = hydrateLocalLoadProfileSnapshot(
                        remote.canonicalProfile,
                        remote.id,
                        readActiveProject(window.localStorage)?.id,
                      );
                      setSnapshot(hydrated);
                      setProfiles(listDistinctLocalLoadProfileSnapshots());
                    })
                    .catch(() => undefined);
                }}
              >
                <option value="">เลือกโปรไฟล์ในบัญชี</option>
                {accountProfiles.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.intervalCount.toLocaleString("th-TH")}{" "}
                    ช่วงข้อมูล
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  return (
    <section className="mt-4 grid min-w-0 max-w-full gap-5 overflow-hidden">
      <Card className="rounded-[24px] border-border/80 bg-card/90 shadow-panel dark:border-white/[0.08] dark:bg-[#252C2E]">
        <CardContent className="p-4 md:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-sm font-semibold">
                  เปรียบเทียบจาก Load Profile ที่บันทึกไว้
                </CardTitle>
                <Badge
                  variant={
                    isSampleLocalLoadProfile(activeSnapshot)
                      ? "warning"
                      : "success"
                  }
                >
                  {isSampleLocalLoadProfile(activeSnapshot)
                    ? "ข้อมูลตัวอย่าง"
                    : "ข้อมูลพร้อมคำนวณ"}
                </Badge>
              </div>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {formatLocalLoadProfileLabel(activeSnapshot)} · จาก
                {profileSourceLabel(profile.source.kind)} · อัปเดต{" "}
                {new Date(activeSnapshot.updatedAt).toLocaleString(
                  "th-TH-u-ca-gregory",
                  { dateStyle: "medium", timeStyle: "short" },
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">
              <label className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-muted-foreground">
                <span>การไฟฟ้า</span>
                <select
                  aria-label="การไฟฟ้า"
                  className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-semibold text-foreground dark:border-white/12 dark:bg-[#192022]"
                  value={authority}
                  onChange={(event) =>
                    setAuthority(event.target.value as Authority)
                  }
                >
                  <option value="PEA">PEA</option>
                  <option value="MEA">MEA</option>
                </select>
              </label>
              <label className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-muted-foreground">
                <span>ประเภทผู้ใช้</span>
                <select
                  aria-label="ประเภทผู้ใช้"
                  className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-semibold text-foreground dark:border-white/12 dark:bg-[#192022]"
                  value={customerSegment}
                  onChange={(event) =>
                    setCustomerSegment(
                      event.target.value as "residential" | "small_business",
                    )
                  }
                >
                  <option value="residential">บ้านพักอาศัย</option>
                  <option value="small_business">ธุรกิจขนาดเล็ก</option>
                </select>
              </label>
              <button
                aria-label="รีเฟรชข้อมูลล่าสุด"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3 text-xs font-medium hover:bg-muted dark:border-white/15 dark:bg-white/[0.06] dark:hover:bg-white/[0.1]"
                type="button"
                onClick={refreshProfiles}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                รีเฟรช
              </button>
              {availableProfiles.length > 1 ? (
                <button
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3 text-xs font-medium hover:bg-muted dark:border-white/15 dark:bg-white/[0.06] dark:hover:bg-white/[0.1]"
                  type="button"
                  onClick={() => setShowHistory((visible) => !visible)}
                >
                  <History className="h-3.5 w-3.5" />
                  {showHistory ? "ซ่อนประวัติ" : "ดูประวัติ"}
                </button>
              ) : null}
            </div>
          </div>
          {showHistory ? (
            <div className="mt-3 grid gap-2 border-t border-border pt-3">
              {availableProfiles.map((item) => (
                <button
                  key={item.id}
                  className={`flex items-center justify-between gap-3 rounded-md border p-2.5 text-left text-xs hover:bg-muted ${item.id === activeSnapshot.id ? "border-primary bg-primary/5" : "border-border"}`}
                  type="button"
                  onClick={() => {
                    const selected = selectLocalLoadProfileSnapshot(item.id);
                    setSnapshot(selected);
                    setShowHistory(false);
                    refreshProfiles();
                  }}
                >
                  <span>
                    <span className="block font-medium">
                      {formatLocalLoadProfileLabel(item)}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">
                      อัปเดต{" "}
                      {new Date(item.updatedAt).toLocaleString(
                        "th-TH-u-ca-gregory",
                        { dateStyle: "medium", timeStyle: "short" },
                      )}
                    </span>
                  </span>
                  {item.id === activeSnapshot.id ? (
                    <Check className="h-4 w-4 text-primary" />
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
      {result && "error" in result ? (
        <p className="text-sm text-destructive">{result.error}</p>
      ) : null}
      {result && !("error" in result) ? (
        <>
          <ScenarioView
            authority={authority}
            comparison={result}
            customerSegment={customerSegment}
            dataTrust={dataTrust}
          />
          <AnalysisDataTrustCard compact trust={dataTrust} />
          <section className="flex flex-col gap-3 rounded-2xl border border-[#F17837]/30 bg-[#F17837]/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-[#252C2E]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                ขั้นต่อไปที่แนะนำ
              </p>
              <h2 className="mt-0.5 text-base font-semibold">
                ใช้ผลค่าไฟนี้ประเมิน Solar ต่อ
              </h2>
              <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                ระบบจะนำ Load Profile และรูปแบบมิเตอร์ไปแนะนำประเภทระบบ ขนาด งบ
                และระยะคืนทุน
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <a
                className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"
                href="/analysis/solar/config"
              >
                วิเคราะห์ Solar ต่อ
              </a>
              <a
                className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium hover:bg-muted"
                href="#save-analysis-report"
              >
                ไปที่ส่วนบันทึกรายงาน
              </a>
            </div>
          </section>
        </>
      ) : (
        <AnalysisDataTrustCard compact trust={dataTrust} />
      )}
      <LocalBillResultContext
        enabled={Boolean(reportDraft && hasBillContext)}
        moduleName="Normal / TOU"
        reportDraft={reportDraft}
      />
    </section>
  );
}

function buildScenarioReportDraft(
  result: ScenarioComparisonResult,
  profile: CanonicalLoadProfile,
): LocalAnalysisReportDraft {
  const best = result.bestScenario;
  return {
    module: "scenario",
    moduleLabel: "Normal / TOU",
    title: "รายงานเปรียบเทียบค่าไฟ Normal / TOU",
    summary: `${formatScenarioReportDecision(best.kind)} จากข้อมูล ${profile.name} โดยคาดว่าจะจ่ายค่าไฟประมาณ ${formatNumber(best.grandTotal)} บาท/เดือน${best.savingsMonthly > 0 ? ` และประหยัดกว่ามิเตอร์ปกติประมาณ ${formatNumber(best.savingsMonthly)} บาท/เดือน` : ""}`,
    metrics: [
      {
        label: "ค่าไฟฐานต่อเดือน",
        value: `${formatNumber(result.baseline.monthlyEstimatedBill)} บาท/เดือน`,
      },
      {
        label: "ค่าไฟแผนที่เหมาะสม",
        value: `${formatNumber(best.monthlyEstimatedBill)} บาท/เดือน`,
      },
      {
        label: "ประหยัดโดยประมาณ",
        value: `${formatNumber(best.savingsAnnual)} บาท/ปี`,
      },
    ],
    assumptions: [
      { label: "Load Profile", value: profile.name },
      {
        label: "จำนวนช่วงข้อมูล",
        value: profile.intervals.length.toLocaleString("th-TH"),
      },
      { label: "อัตราค่าไฟ", value: best.calculationTrace.tariffVersionLabel },
      {
        label: "อัตรามีผลตั้งแต่",
        value: formatReportDate(best.calculationTrace.tariffEffectiveFrom),
      },
    ],
    resultRows: [result.baseline, ...result.scenarios].map((row) => ({
      plan: formatScenarioReportPlan(row.name),
      monthlyBillThb: roundReportNumber(row.monthlyEstimatedBill),
      annualBillThb: roundReportNumber(row.annualEstimatedBill),
      annualSavingsThb: roundReportNumber(row.savingsAnnual),
      peakKwh: roundReportNumber(row.peakKwh),
      offPeakKwh: roundReportNumber(row.offPeakKwh),
    })),
    recommendations: result.recommendations.map((item) => ({
      title: item.title,
      description: item.explanation,
      nextAction: item.nextAction,
    })),
    references: [
      {
        label: "รุ่นอัตราค่าไฟที่ใช้",
        value: best.calculationTrace.tariffVersionLabel,
      },
      {
        label: "สถานะอัตรา",
        value: best.calculationTrace.tariffStatus,
      },
      ...(best.calculationTrace.sourceUrl
        ? [
            {
              label: "แหล่งอ้างอิงอัตราค่าไฟ",
              value: best.calculationTrace.sourceUrl,
            },
          ]
        : []),
    ],
  };
}

function formatReportDate(value: string) {
  const date = new Date(`${value}T00:00:00+07:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("th-TH-u-ca-gregory", { dateStyle: "medium" });
}

function profileSourceLabel(kind: string) {
  if (kind === "meter") return "ข้อมูลมิเตอร์";
  if (kind === "appliance") return "รายการเครื่องใช้ไฟฟ้า";
  if (kind === "csv") return "ไฟล์ที่นำเข้า";
  return "ข้อมูลที่ผู้ใช้บันทึก";
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(
    value,
  );
}

function roundReportNumber(value: number) {
  return Number(value.toFixed(2));
}

function formatScenarioReportDecision(kind: string) {
  if (kind === "CURRENT_TOU") return "ควรพิจารณาเปลี่ยนเป็นมิเตอร์ TOU";
  if (kind === "LOAD_SHIFT_TO_OFF_PEAK" || kind === "CUSTOM_LOAD_SHIFT")
    return "TOU จะคุ้มขึ้นเมื่อย้ายการใช้ไฟไปช่วง Off-Peak";
  return "ตอนนี้ยังควรใช้มิเตอร์ปกติ";
}

function formatScenarioReportPlan(value: string) {
  if (value.includes("Load Shift")) return "ย้ายการใช้ไฟไปช่วง Off-Peak";
  if (value.includes("Switch to TOU")) return "เปลี่ยนเป็นมิเตอร์ TOU";
  if (value.includes("Current TOU")) return "มิเตอร์ TOU ตามการใช้ไฟปัจจุบัน";
  if (value.includes("Current Normal")) return "มิเตอร์ปกติตามการใช้ไฟปัจจุบัน";
  return value;
}
