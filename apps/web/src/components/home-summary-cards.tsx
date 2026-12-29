"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  activeProjectChangedEvent,
  readActiveProject,
} from "@/lib/active-project";
import { analysisStorageChangedEvent } from "@/lib/analysis-storage";
import {
  readStoredBillWorkspace,
  storedBillWorkspaceMatchesProject,
} from "@/lib/local-bill-workspace";
import { readStoredSolarAnalysis } from "@/lib/local-solar-analysis";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const sampleMonthlyBills = [
  { month: "ม.ค.", cost: 1300 },
  { month: "ก.พ.", cost: 1650 },
  { month: "มี.ค.", cost: 1800 },
  { month: "เม.ย.", cost: 2700 },
  { month: "พ.ค.", cost: 1750 },
  { month: "มิ.ย.", cost: 1850 },
  { month: "ก.ค.", cost: 1600 },
  { month: "ส.ค.", cost: 1680 },
  { month: "ก.ย.", cost: 1600 },
  { month: "ต.ค.", cost: 1500 },
  { month: "พ.ย.", cost: 1850 },
  { month: "ธ.ค.", cost: 2000 },
];

const thaiShortMonths = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

function shortMonthLabel(yyyyMm: string) {
  const monthIdx = Number(yyyyMm.slice(5, 7)) - 1;
  return thaiShortMonths[monthIdx] ?? yyyyMm;
}

export function HomeSummaryCards() {
  const [hasUserData, setHasUserData] = useState(false);
  const [userData, setUserData] = useState<{
    monthlyBill: number;
    monthlyBars: Array<{ month: string; cost: number }>;
    hasBills: boolean;
    hasSolar: boolean;
    solarSizeKwp?: number | undefined;
    solarSavings?: number | undefined;
    solarPayback?: number | undefined;
  }>({
    monthlyBill: 0,
    monthlyBars: [],
    hasBills: false,
    hasSolar: false,
  });

  useEffect(() => {
    const syncSummary = () => {
      try {
        const projectId = readActiveProject(window.localStorage)?.id;
        const bills = readStoredBillWorkspace();
        const solar = readStoredSolarAnalysis(window.localStorage, projectId);

        const matchingBills = storedBillWorkspaceMatchesProject(bills, projectId)
          ? bills
          : null;
        const validBillRows =
          matchingBills && matchingBills.mode === "user"
            ? matchingBills.rows
                .map((row) => ({
                  month: row.month,
                  cost: Number(
                    String(row.totalCostThb).replace(/,/g, "").trim(),
                  ),
                }))
                .filter(
                  (row) => row.month && Number.isFinite(row.cost) && row.cost > 0,
                )
                .sort((a, b) => a.month.localeCompare(b.month))
            : [];
        const hasValidBills = validBillRows.length > 0;
        const hasValidSolar = solar !== null && solar.result?.ok === true;

        if (hasValidBills || hasValidSolar) {
          setHasUserData(true);
          const avgCost = hasValidBills
            ? Math.round(
                validBillRows.reduce((acc, row) => acc + row.cost, 0) /
                  validBillRows.length,
              )
            : 0;
          const monthlyBars = validBillRows.slice(-12).map((row) => ({
            month: shortMonthLabel(row.month),
            cost: row.cost,
          }));

          const solarAnalysis = solar?.result?.ok ? solar.result.analysis : null;

          setUserData({
            monthlyBill: avgCost,
            monthlyBars,
            hasBills: hasValidBills,
            hasSolar: hasValidSolar,
            solarSizeKwp:
              solarAnalysis?.sizing?.recommended?.systemSizeKwp ??
              solarAnalysis?.solarProfile?.assumptionsSnapshot?.systemSizeKwp,
            solarSavings:
              solarAnalysis?.billComparison?.netAnnualBenefit ??
              solarAnalysis?.financial?.annualNetBenefitYear1,
            solarPayback:
              solarAnalysis?.sizing?.recommended?.simplePaybackYears ??
              solarAnalysis?.financial?.simplePaybackYears ??
              undefined,
          });
        } else {
          setHasUserData(false);
        }
      } catch {
        setHasUserData(false);
      }
    };

    syncSummary();
    window.addEventListener("storage", syncSummary);
    window.addEventListener("focus", syncSummary);
    window.addEventListener(analysisStorageChangedEvent, syncSummary);
    window.addEventListener(activeProjectChangedEvent, syncSummary);
    return () => {
      window.removeEventListener("storage", syncSummary);
      window.removeEventListener("focus", syncSummary);
      window.removeEventListener(analysisStorageChangedEvent, syncSummary);
      window.removeEventListener(activeProjectChangedEvent, syncSummary);
    };
  }, []);

  if (!hasUserData) return null;

  const chartBars =
    userData.monthlyBars.length > 0 ? userData.monthlyBars : sampleMonthlyBills;
  const maxBarCost = Math.max(1, ...chartBars.map((b) => b.cost));

  return (
    <section
      aria-labelledby="summary-heading"
      className="mt-14 border-t border-border pt-10"
    >
      {/* Summary Header */}
      <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="summary-heading"
            className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl"
          >
            สรุปแผนพลังงานของคุณ
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {hasUserData
              ? "คำนวณจากข้อมูลที่คุณบันทึกไว้ในอุปกรณ์"
              : "ตัวอย่างผลคำนวณเมื่อคุณกรอกข้อมูลค่าไฟ"}
          </p>
        </div>

        <Link
          href="/analysis/load-data"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          ดูข้อมูลทั้งหมด
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>

      {/* 3 BioForge Modular Telemetry Cards */}
      <div className="grid gap-5 md:grid-cols-3">
        {/* Column 1: ค่าไฟปัจจุบัน */}
        <div className="flex flex-col justify-between space-y-5 rounded-[24px] border border-border bg-card p-6 transition-colors hover:border-primary/45 dark:border-white/[0.08] dark:bg-[#252C2E]">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-medium text-card-foreground">ค่าไฟปัจจุบัน</span>
              <span className="rounded border border-border bg-muted px-2 py-0.5 text-[11px] dark:border-white/10">
                {hasUserData ? "ข้อมูลของคุณ" : "ตัวอย่าง"}
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                  {hasUserData && userData.monthlyBill > 0
                    ? formatNumber(userData.monthlyBill)
                    : "2,027"}
                </span>
                <span className="text-xs text-muted-foreground">บาท/เดือน</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {hasUserData
                  ? "ค่าไฟเฉลี่ยต่อเดือนจากบิลที่คุณระบุ"
                  : "ค่าไฟเฉลี่ยจากข้อมูลตัวอย่าง"}
              </p>
            </div>

            <div className="pt-2">
              <p className="mb-2 text-[11px] text-muted-foreground">
                แนวโน้มรายเดือน (บาท)
              </p>
              <div className="flex h-16 items-end justify-between gap-1">
                {chartBars.map((b, idx) => {
                  const heightPercent = Math.max(
                    8,
                    Math.round((b.cost / maxBarCost) * 100),
                  );
                  const isPeak = b.cost === maxBarCost;
                  return (
                    <div
                      key={`${b.month}-${idx}`}
                      className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                    >
                      <div className="flex w-full flex-1 items-end">
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={cn(
                            "w-full rounded-t-[2px] transition-opacity group-hover:opacity-75",
                            isPeak
                              ? "bg-primary"
                              : "bg-foreground/20 dark:bg-foreground/25",
                          )}
                          title={`${b.month}: ${formatNumber(b.cost)} บาท`}
                        />
                      </div>
                      <span className="mt-1 shrink-0 truncate text-[9px] text-muted-foreground">
                        {b.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <Link
            href="/analysis/load-data/bills"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            ดูบิลค่าไฟและรูปแบบการใช้ไฟ
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Column 2: เปรียบเทียบค่าไฟรายปี */}
        <div className="flex flex-col justify-between space-y-5 rounded-[24px] border border-border bg-card p-6 transition-colors hover:border-primary/45 dark:border-white/[0.08] dark:bg-[#252C2E]">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-medium text-card-foreground">
                เปรียบเทียบค่าไฟรายปี
              </span>
              {!hasUserData ? (
                <span className="rounded border border-border bg-muted px-2 py-0.5 text-[11px] dark:border-white/10">
                  ตัวอย่าง
                </span>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-4 border-b border-border pb-4">
              <div>
                <p className="text-xs text-muted-foreground">มิเตอร์ปกติ</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                  24,320
                </p>
                <p className="text-[11px] text-muted-foreground">บาท/ปี</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">มิเตอร์ TOU</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                  20,480
                </p>
                <p className="text-[11px] text-muted-foreground">บาท/ปี</p>
              </div>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-xs text-muted-foreground">
                ประหยัดประมาณ
              </span>
              <p className="text-lg font-semibold tabular-nums text-primary">
                3,840 <span className="text-xs font-normal">บาท/ปี</span>
              </p>
            </div>
          </div>

          <Link
            href="/analysis/scenarios"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            เปรียบเทียบมิเตอร์ปกติกับ TOU
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Column 3: ประเมิน Solar */}
        <div className="flex flex-col justify-between space-y-5 rounded-[24px] border border-border bg-card p-6 transition-colors hover:border-primary/45 dark:border-white/[0.08] dark:bg-[#252C2E]">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-medium text-card-foreground">ประเมิน Solar</span>
              <span className="rounded border border-border bg-muted px-2 py-0.5 text-[11px] dark:border-white/10">
                {hasUserData ? "ผลประเมินจริง" : "ตัวอย่าง"}
              </span>
            </div>

            <div className="divide-y divide-border">
              <div className="flex items-baseline justify-between py-2">
                <span className="text-xs text-muted-foreground">
                  ขนาดแนะนำ
                </span>
                <span className="text-base font-semibold tabular-nums text-foreground">
                  {hasUserData && userData.solarSizeKwp
                    ? `${formatNumber(userData.solarSizeKwp)} kWp`
                    : "5.0 kWp"}
                </span>
              </div>

              <div className="flex items-baseline justify-between py-2">
                <span className="text-xs text-muted-foreground">
                  ประหยัดประมาณ
                </span>
                <span className="text-sm font-semibold tabular-nums text-primary">
                  {hasUserData && userData.solarSavings
                    ? `${formatNumber(userData.solarSavings)} บาท/ปี`
                    : "18,460 บาท/ปี"}
                </span>
              </div>

              <div className="flex items-baseline justify-between py-2">
                <span className="text-xs text-muted-foreground">
                  คืนทุนประมาณ
                </span>
                <span className="text-sm font-semibold tabular-nums text-foreground">
                  {hasUserData && userData.solarPayback
                    ? `${formatNumber(userData.solarPayback)} ปี`
                    : "6.2 ปี"}
                </span>
              </div>
            </div>
          </div>

          <Link
            href="/analysis/solar"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            ประเมินขนาดและผลประหยัดโซลาร์
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
