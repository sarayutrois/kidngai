"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  FileText,
  PiggyBank,
  SunMedium,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { readStoredBillWorkspace } from "@/lib/local-bill-workspace";
import { readStoredSolarAnalysis } from "@/lib/local-solar-analysis";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

// Sample monthly values reflecting Thai weather pattern (peak in April)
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

export function HomeSummaryCards() {
  const [hasUserData, setHasUserData] = useState(false);
  const [userData, setUserData] = useState<{
    monthlyBill: number;
    hasBills: boolean;
    hasSolar: boolean;
    solarSizeKwp?: number | undefined;
    solarSavings?: number | undefined;
    solarPayback?: number | undefined;
  }>({
    monthlyBill: 0,
    hasBills: false,
    hasSolar: false,
  });

  useEffect(() => {
    try {
      const bills = readStoredBillWorkspace();
      const solar = readStoredSolarAnalysis(window.localStorage);

      const hasValidBills =
        bills !== null && bills.mode === "user" && bills.rows.length > 0;
      const hasValidSolar = solar !== null && solar.result?.ok === true;

      if (hasValidBills || hasValidSolar) {
        setHasUserData(true);
        let avgCost = 0;
        if (hasValidBills) {
          const total = bills.rows.reduce(
            (acc, row) => acc + (parseFloat(row.totalCostThb) || 0),
            0,
          );
          avgCost = Math.round(total / bills.rows.length);
        }

        const solarAnalysis = solar?.result?.ok ? solar.result.analysis : null;

        setUserData({
          monthlyBill: avgCost,
          hasBills: hasValidBills,
          hasSolar: hasValidSolar,
          solarSizeKwp:
            solarAnalysis?.solarProfile?.assumptionsSnapshot?.systemSizeKwp,
          solarSavings: solarAnalysis?.financial?.annualNetBenefitYear1,
          solarPayback:
            solarAnalysis?.financial?.simplePaybackYears ?? undefined,
        });
      } else {
        setHasUserData(false);
      }
    } catch {
      setHasUserData(false);
    }
  }, []);

  const maxSampleCost = Math.max(...sampleMonthlyBills.map((b) => b.cost));

  return (
    <section aria-labelledby="summary-heading" className="mt-12">
      {/* Summary Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h2
            id="summary-heading"
            className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            สรุปแผนพลังงานของคุณ
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasUserData
              ? "คำนวณจากข้อมูลที่คุณบันทึกไว้ในอุปกรณ์"
              : "ตัวอย่างผลการวิเคราะห์เมื่อคุณกรอกข้อมูลค่าไฟ"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/analysis/new"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-md shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            เริ่มวิเคราะห์ค่าไฟ
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
          <Link
            href="/analysis/load-data"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary"
          >
            ดูรายละเอียด
          </Link>
        </div>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Card 1: ค่าไฟปัจจุบัน */}
        <Card className="flex flex-col justify-between border-border/80 shadow-sm transition hover:shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-foreground">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileText className="h-4 w-4" />
                </span>
                <CardTitle className="text-base font-bold">
                  ค่าไฟปัจจุบัน
                </CardTitle>
              </div>
              {!hasUserData ? (
                <Badge
                  variant="outline"
                  className="border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold"
                >
                  ข้อมูลตัวอย่าง
                </Badge>
              ) : (
                <Badge variant="success" className="text-xs">
                  ข้อมูลของคุณ
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold tracking-tight text-foreground">
                  {hasUserData && userData.monthlyBill > 0
                    ? formatNumber(userData.monthlyBill)
                    : "2,027"}
                </span>
                <span className="text-sm font-medium text-muted-foreground">
                  บาท/เดือน
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {hasUserData
                  ? "ค่าไฟเฉลี่ยต่อเดือนจากบิลที่คุณระบุ"
                  : "ค่าไฟเฉลี่ยจากข้อมูลตัวอย่าง"}
              </p>
            </div>

            {/* Mini Monthly Bar Chart */}
            <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
              <p className="text-[11px] font-semibold text-muted-foreground mb-2">
                ค่าไฟรายเดือน (บาท)
              </p>
              <div className="flex items-end justify-between gap-1 h-20 pt-2">
                {sampleMonthlyBills.map((b) => {
                  const heightPercent = Math.round(
                    (b.cost / maxSampleCost) * 100,
                  );
                  const isPeak = b.cost === maxSampleCost;
                  return (
                    <div
                      key={b.month}
                      className="flex flex-col items-center flex-1 min-w-0 group relative"
                    >
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={cn(
                          "w-full rounded-t-sm transition-all group-hover:opacity-80",
                          isPeak ? "bg-primary" : "bg-sky-600/70",
                        )}
                        title={`${b.month}: ${formatNumber(b.cost)} บาท`}
                      />
                      <span className="text-[9px] text-muted-foreground mt-1 truncate">
                        {b.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <Link
              href="/analysis/load-data/bills"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              ดูบิลค่าไฟและรูปแบบการใช้ไฟ
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        {/* Card 2: เปรียบเทียบค่าไฟรายปี */}
        <Card className="flex flex-col justify-between border-border/80 shadow-sm transition hover:shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-foreground">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600">
                  <Clock className="h-4 w-4" />
                </span>
                <CardTitle className="text-base font-bold">
                  เปรียบเทียบค่าไฟรายปี
                </CardTitle>
              </div>
              {!hasUserData ? (
                <Badge
                  variant="outline"
                  className="border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold"
                >
                  ข้อมูลตัวอย่าง
                </Badge>
              ) : null}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border/60 bg-muted/25 p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  มิเตอร์ปกติ
                </p>
                <p className="mt-1 text-xl font-bold text-foreground">24,320</p>
                <p className="text-[11px] text-muted-foreground">บาท/ปี</p>
              </div>

              <div className="rounded-xl border border-border/60 bg-muted/25 p-3">
                <p className="text-xs font-medium text-muted-foreground">TOU</p>
                <p className="mt-1 text-xl font-bold text-sky-700 dark:text-sky-400">
                  20,480
                </p>
                <p className="text-[11px] text-muted-foreground">บาท/ปี</p>
              </div>
            </div>

            {/* Savings Callout */}
            <div className="rounded-xl border border-success/30 bg-success/10 p-3.5 flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success text-white shadow-sm">
                <PiggyBank className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs text-muted-foreground font-medium">
                  ประหยัดประมาณ
                </p>
                <p className="text-lg font-extrabold text-success">
                  3,840 <span className="text-xs font-semibold">บาท/ปี</span>
                </p>
              </div>
            </div>

            <Link
              href="/analysis/scenarios"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              เปรียบเทียบมิเตอร์ปกติกับ TOU
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        {/* Card 3: ประเมิน Solar */}
        <Card className="flex flex-col justify-between border-border/80 shadow-sm transition hover:shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-foreground">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                  <SunMedium className="h-4 w-4" />
                </span>
                <CardTitle className="text-base font-bold">
                  ประเมิน Solar
                </CardTitle>
              </div>
              {!hasUserData ? (
                <Badge
                  variant="outline"
                  className="border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold"
                >
                  ข้อมูลตัวอย่าง
                </Badge>
              ) : (
                <Badge variant="success" className="text-xs">
                  ผลประเมินจริง
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="rounded-xl border border-amber-200/60 bg-amber-50/50 dark:bg-amber-950/20 p-3.5 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Solar ที่แนะนำ
                </span>
                <span className="text-lg font-bold text-amber-800 dark:text-amber-400">
                  {hasUserData && userData.solarSizeKwp
                    ? `${formatNumber(userData.solarSizeKwp)} kWp`
                    : "5.0 kWp"}
                </span>
              </div>

              <div className="flex items-baseline justify-between border-t border-amber-200/50 pt-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  ประหยัดประมาณ
                </span>
                <span className="text-sm font-bold text-success">
                  {hasUserData && userData.solarSavings
                    ? `${formatNumber(userData.solarSavings)} บาท/ปี`
                    : "18,460 บาท/ปี"}
                </span>
              </div>

              <div className="flex items-baseline justify-between border-t border-amber-200/50 pt-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  คืนทุนประมาณ
                </span>
                <span className="text-sm font-bold text-foreground">
                  {hasUserData && userData.solarPayback
                    ? `${formatNumber(userData.solarPayback)} ปี`
                    : "6.2 ปี"}
                </span>
              </div>
            </div>

            {/* Illustration badge */}
            <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/30 p-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-white shadow-sm">
                <Zap className="h-5 w-5 fill-white" />
              </div>
              <p className="text-xs text-muted-foreground leading-snug">
                ประเมินขนาดและจุดคุ้มทุนเบื้องต้นสำหรับระบบ On-grid
              </p>
            </div>

            <Link
              href="/analysis/solar"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              ประเมินขนาดและผลประหยัดโซลาร์
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
