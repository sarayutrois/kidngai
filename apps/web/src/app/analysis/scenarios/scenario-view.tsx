"use client";

import { useState } from "react";
import type {
  ScenarioComparisonResult,
  ScenarioResult,
} from "@thai-energy-planner/calculation-engine";
import type { Authority } from "@thai-energy-planner/shared-types";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  Clock,
  Info,
  Lightbulb,
  Moon,
  ReceiptText,
  Scale,
  Sun,
  TrendingDown,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScenarioComparisonCharts } from "@/components/scenario-comparison-charts";
import { DecisionStory } from "@/components/decision-story";
import { ResultInsightModal } from "@/components/result-insight-modal";
import type { AnalysisDataTrust } from "@/lib/analysis-data-trust";
import { cn } from "@/lib/utils";

type VerdictType = "RECOMMENDED" | "CONDITIONAL_SHIFT" | "NOT_RECOMMENDED";

export function ScenarioView({
  comparison,
  dataTrust,
  authority = "PEA",
  customerSegment = "residential",
}: {
  comparison: ScenarioComparisonResult;
  dataTrust: AnalysisDataTrust;
  authority?: Authority;
  customerSegment?: "residential" | "small_business";
}) {
  const [showInsightModal, setShowInsightModal] = useState(false);
  const allScenarios = [comparison.baseline, ...comparison.scenarios];
  const baseline = comparison.baseline;

  const currentTou = comparison.scenarios.find(
    (scenario) =>
      scenario.kind === "CURRENT_TOU" || scenario.name.includes("Current TOU"),
  );
  const shifted = comparison.scenarios.find(
    (scenario) =>
      scenario.kind === "LOAD_SHIFT_TO_OFF_PEAK" ||
      scenario.kind === "CUSTOM_LOAD_SHIFT",
  );
  const loadShift = shifted?.calculationTrace.loadShift;
  const bestScenario = comparison.bestScenario;

  // Tariff rate & window calculations
  const touScenario =
    currentTou ??
    comparison.scenarios.find((scenario) => scenario.tariffMode === "tou");
  const peakItem = touScenario?.calculationTrace.lineItems.find(
    (item) =>
      item.component === "peakEnergyCharge" || item.labelTh.includes("Peak"),
  );
  const offPeakItem = touScenario?.calculationTrace.lineItems.find(
    (item) =>
      item.component === "offPeakEnergyCharge" ||
      item.labelTh.includes("Off-Peak"),
  );
  const peakRate = peakItem?.rate ? Number(peakItem.rate) : null;
  const offPeakRate = offPeakItem?.rate ? Number(offPeakItem.rate) : null;

  const totalKwh = baseline.totalKwh;
  const peakKwh = touScenario?.peakKwh ?? baseline.peakKwh;
  const offPeakKwh = touScenario?.offPeakKwh ?? baseline.offPeakKwh;
  const peakPercent = totalKwh > 0 ? (peakKwh / totalKwh) * 100 : 0;
  const offPeakPercent = totalKwh > 0 ? (offPeakKwh / totalKwh) * 100 : 0;

  // Financial comparisons
  const currentTouSavings = currentTou?.savingsMonthly ?? 0;
  const isTouNaturallyCheaper = currentTouSavings > 0;
  const shiftedSavings = shifted?.savingsMonthly ?? 0;
  const isShiftCheaper = shiftedSavings > 0;
  const currentTouLossMonthly =
    currentTouSavings < 0 ? Math.abs(currentTouSavings) : 0;
  const card3SavingsMonthly =
    shifted?.savingsMonthly ?? bestScenario.savingsMonthly;
  const card3SavingsAnnual =
    shifted?.savingsAnnual ?? bestScenario.savingsAnnual;

  const currentRatio = comparison.breakEven.currentOffPeakRatio;
  const requiredRatio = comparison.breakEven.requiredOffPeakRatio;
  const ratioDiff = Math.max(0, requiredRatio - currentRatio);
  const shiftKwh = comparison.breakEven.requiredShiftKwhPerMonth;
  const actualShiftKwh = loadShift
    ? Math.max(
        0,
        loadShift.sourcePeakKwhBefore - loadShift.sourcePeakKwhAfter,
      )
    : 0;
  const displayShiftKwh = shiftKwh > 0 ? shiftKwh : actualShiftKwh;

  const card1Bill = baseline.monthlyEstimatedBill;
  const card2Bill = currentTou?.monthlyEstimatedBill ?? 0;
  const card3Bill =
    shifted?.monthlyEstimatedBill ?? bestScenario.monthlyEstimatedBill;
  const maxMonthlyBill = Math.max(card1Bill, card2Bill, card3Bill, 1);
  const card1BarPercent = Math.min(
    100,
    Math.max(15, (card1Bill / maxMonthlyBill) * 100),
  );
  const card2BarPercent = Math.min(
    100,
    Math.max(15, (card2Bill / maxMonthlyBill) * 100),
  );
  const card3BarPercent = Math.min(
    100,
    Math.max(15, (card3Bill / maxMonthlyBill) * 100),
  );
  const shiftedTotalKwh = (shifted?.peakKwh ?? 0) + (shifted?.offPeakKwh ?? 0);
  const shiftedOffPeakPercent =
    shiftedTotalKwh > 0
      ? ((shifted?.offPeakKwh ?? 0) / shiftedTotalKwh) * 100
      : offPeakPercent;

  // Verdict determination:
  // 1. RECOMMENDED: Current unshifted habits already save money with TOU
  // 2. CONDITIONAL_SHIFT: Current habits lose money, but shifting yields savings
  // 3. NOT_RECOMMENDED: Neither unshifted nor shifted yields savings over normal meter
  const verdict: VerdictType = isTouNaturallyCheaper
    ? "RECOMMENDED"
    : isShiftCheaper
      ? "CONDITIONAL_SHIFT"
      : "NOT_RECOMMENDED";

  const decisionTone =
    dataTrust.level === "low" || comparison.dataQuality.level === "LOW"
      ? "caution"
      : verdict === "RECOMMENDED"
        ? "positive"
        : verdict === "CONDITIONAL_SHIFT"
          ? "caution"
          : "neutral";

  const decisionTitle =
    verdict === "RECOMMENDED"
      ? "เหมาะมาก: แนะนำให้เปลี่ยนเป็นมิเตอร์ TOU ได้ทันที"
      : verdict === "CONDITIONAL_SHIFT"
        ? "ยังไม่แนะนำให้เปลี่ยน TOU ในตอนนี้ (หากใช้ชีวิตแบบเดิม)"
        : "แนะนำให้ใช้มิเตอร์ปกติต่อไป";

  const verdictBadge =
    verdict === "RECOMMENDED" ? (
      <Badge variant="success">
        🟢 แนะนำเปลี่ยนเป็น TOU
      </Badge>
    ) : verdict === "CONDITIONAL_SHIFT" ? (
      <Badge variant="warning">
        🛑 ยังไม่แนะนำในตอนนี้
      </Badge>
    ) : (
      <Badge variant="outline">
        ⚪ แนะนำใช้มิเตอร์ปกติ
      </Badge>
    );

  const decisionReason =
    verdict === "RECOMMENDED"
      ? `พฤติกรรมการใช้ไฟปัจจุบันของคุณมีสัดส่วนช่วง Off-Peak อยู่ที่ ${formatNumber(currentRatio)}% (${currentRatio > requiredRatio ? `สูงกว่าเกณฑ์คุ้มทุน ${formatNumber(requiredRatio)}%` : "ผ่านเกณฑ์คุ้มทุนเรียบร้อยแล้ว"}) หากเปลี่ยนเป็น TOU จะช่วยประหยัดค่าไฟได้ทันทีประมาณ ${formatNumber(currentTouSavings)} บาท/เดือน (${formatNumber(currentTou?.savingsAnnual ?? 0)} บาท/ปี) โดยไม่ต้องเปลี่ยนพฤติกรรม และคุ้มทุนค่าเปลี่ยนมิเตอร์ 2,500 บาทในเวลาประมาณ ${comparison.breakEven.paybackMonths ?? "-"} เดือน`
      : verdict === "CONDITIONAL_SHIFT"
        ? `หากเปลี่ยนเป็นมิเตอร์ TOU ตอนนี้แต่ยังใช้ชีวิตตามปกติ ค่าไฟจะแพงขึ้นประมาณ ${formatNumber(currentTouLossMonthly)} บาท/เดือน (และต้องจ่ายค่าเปลี่ยนมิเตอร์ 2,500 บาท) จะเริ่มคุ้มค่าก็ต่อเมื่อคุณพร้อมปรับเวลาย้ายเครื่องใช้ไฟฟ้าหนักไปใช้ช่วง Off-Peak (หลัง 22:00 น. หรือวันหยุด) ให้ได้เกิน ${formatNumber(requiredRatio)}% ซึ่งจะช่วยประหยัดได้สูงสุดถึง ${formatNumber(shiftedSavings)} บาท/เดือน`
        : `รูปแบบการใช้ไฟของคุณในปัจจุบัน อัตรามิเตอร์ปกติแบบขั้นบันไดให้ค่าไฟที่ประหยัดที่สุด (${formatNumber(baseline.monthlyEstimatedBill)} บาท/เดือน) การเปลี่ยนเป็น TOU ทั้งแบบเดิมและแบบย้ายเวลายังไม่คุ้มค่า`;

  const decisionEvidence =
    verdict === "RECOMMENDED"
      ? [
          {
            label: "ค่าไฟมิเตอร์ TOU (คาดว่าจะจ่าย)",
            value: `${formatNumber(currentTou?.grandTotal ?? bestScenario.grandTotal)} บาท/เดือน`,
          },
          {
            label: "ต่างจากมิเตอร์ปกติ",
            value: `ประหยัด ${formatNumber(currentTouSavings)} บาท/เดือน`,
          },
          {
            label: "สัดส่วน Off-Peak ปัจจุบัน",
            value:
              currentRatio > requiredRatio
                ? `${formatNumber(currentRatio)}% (เกณฑ์คุ้มทุน ${formatNumber(requiredRatio)}%)`
                : `${formatNumber(currentRatio)}% (ผ่านเกณฑ์คุ้มทุนแล้ว)`,
          },
          {
            label: "ระยะคืนทุนค่าเปลี่ยนมิเตอร์",
            value: comparison.breakEven.paybackMonths
              ? `${formatNumber(comparison.breakEven.paybackMonths)} เดือน`
              : "ไม่ต้องรอคืนทุน",
          },
        ]
      : verdict === "CONDITIONAL_SHIFT"
        ? [
            {
              label: "ค่าไฟ TOU (ใช้ชีวิตแบบเดิม)",
              value: `${formatNumber(currentTou?.grandTotal ?? 0)} บาท/เดือน`,
            },
            {
              label: "ต่างจากมิเตอร์ปกติ",
              value: `แพงขึ้น ${formatNumber(currentTouLossMonthly)} บาท/เดือน`,
            },
            {
              label: "ประหยัดได้ถ้าปรับเวลาย้าย",
              value: `สูงสุด ${formatNumber(shiftedSavings)} บาท/เดือน`,
            },
            {
              label: "สัดส่วน Off-Peak ปัจจุบัน",
              value: `${formatNumber(currentRatio)}% (ต้องการ ${formatNumber(requiredRatio)}%)`,
            },
          ]
        : [
            {
              label: "ค่าไฟมิเตอร์ปกติ (ประหยัดสุด)",
              value: `${formatNumber(baseline.grandTotal)} บาท/เดือน`,
            },
            {
              label: "เทียบกับมิเตอร์ TOU",
              value: `ประหยัดกว่า TOU ${formatNumber(currentTouLossMonthly)} บาท/เดือน`,
            },
            {
              label: "สัดส่วน Off-Peak ปัจจุบัน",
              value: `${formatNumber(currentRatio)}%`,
            },
            {
              label: "ข้อมูลที่ใช้เปรียบเทียบ",
              value: `${comparison.dataQuality.metrics.intervalDays} วัน`,
            },
          ];

  const decisionNextAction =
    dataTrust.level === "low"
      ? dataTrust.nextAction
      : verdict === "RECOMMENDED"
        ? `ติดต่อการไฟฟ้า (${authority}) เพื่อยื่นคำขอเปลี่ยนเป็นมิเตอร์ TOU (ค่าบริการเปลี่ยนมิเตอร์ประมาณ 2,500 บาท)`
        : verdict === "CONDITIONAL_SHIFT"
          ? "แนะนำใช้มิเตอร์ปกติต่อไปก่อน หรือเริ่มทดลองย้ายเครื่องใช้ไฟฟ้ากินไฟสูง (เช่น ซักผ้า, อบผ้า, ชาร์จ EV) ไปใช้หลัง 22:00 น."
          : "คงการใช้มิเตอร์ปกติตามเดิม หากต้องการลดค่าไฟเพิ่มเติม แนะนำให้พิจารณาติดตั้งระบบ Solar";

  return (
    <div className="grid w-full min-w-0 max-w-full gap-5 overflow-hidden">
      {/* Hero Decision Story Card */}
      <DecisionStory
        badge={verdictBadge}
        title={decisionTitle}
        reason={decisionReason}
        evidence={decisionEvidence}
        limitations={
          dataTrust.issues.length
            ? dataTrust.issues
                .slice(0, 2)
                .map((issue) => `${issue.title}: ${issue.detail}`)
            : comparison.dataQuality.limitations
                .slice(0, 2)
                .map((limitation) =>
                  formatDataLimitation(limitation, comparison),
                )
        }
        nextAction={decisionNextAction}
        confidence={`${dataTrust.label} · ${dataTrust.score}/100`}
        tone={decisionTone}
        actions={
          <>
            <button
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 px-4 text-sm font-semibold text-slate-950 shadow-sm transition hover:brightness-105"
              onClick={() => setShowInsightModal(true)}
              type="button"
            >
              <Lightbulb aria-hidden="true" className="h-4 w-4" />
              สรุปผลแบบเข้าใจง่าย
            </button>
            <Link
              className="inline-flex h-10 items-center justify-center rounded-lg bg-card px-4 text-sm font-semibold text-primary shadow-sm transition hover:-translate-y-0.5 hover:bg-card/90"
              href="/analysis/solar/config"
            >
              ประเมิน Solar ต่อ
            </Link>
            <a
              className="inline-flex h-10 items-center justify-center rounded-lg border border-primary-foreground/35 px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-foreground/10"
              href="#save-analysis-report"
            >
              บันทึกผลเปรียบเทียบ
            </a>
            <Link
              className="inline-flex h-10 items-center justify-center rounded-lg border border-primary-foreground/35 px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-foreground/10"
              href="/analysis/reports"
            >
              ดูรายงาน
            </Link>
          </>
        }
      />

      <ResultInsightModal
        open={showInsightModal}
        onClose={() => setShowInsightModal(false)}
        title={
          verdict === "RECOMMENDED"
            ? "ทำไมบ้านคุณจึงเหมาะกับมิเตอร์ TOU?"
            : verdict === "CONDITIONAL_SHIFT"
              ? "ทำไมตอนนี้ยังไม่ควรเปลี่ยน TOU หากใช้ไฟแบบเดิม?"
              : "ทำไมมิเตอร์ปกติจึงคุ้มค่ากว่า TOU สำหรับบ้านคุณ?"
        }
        subtitle="สรุปเหตุผลหลัก 3 ข้อ พร้อมแนวทางปรับพฤติกรรมให้ค่าไฟถูกลง"
        card1={{
          variant: "tou",
          title:
            verdict === "RECOMMENDED"
              ? `ใช้ไฟ Off-Peak สูง (${formatNumber(currentRatio)}%)`
              : `ใช้ไฟ Off-Peak เพียง ${formatNumber(currentRatio)}%`,
          donutPrimaryLabel: "Off-Peak",
          donutPrimaryPct: currentRatio,
          donutSecondaryLabel: "On-Peak",
          donutSecondaryPct: Math.max(0, 100 - currentRatio),
          donutPrimaryTone: verdict === "RECOMMENDED" ? "emerald" : "amber",
          description:
            verdict === "RECOMMENDED"
              ? `คุณใช้ไฟช่วง Off-Peak (กลางคืน/เสาร์-อาทิตย์) ${formatNumber(currentRatio)}% สูงกว่าเกณฑ์คุ้มทุน (${formatNumber(requiredRatio)}%) จึงประหยัดทันทีเมื่อเปลี่ยนมิเตอร์`
              : `เกณฑ์คุ้มทุน TOU อยู่ที่ ${formatNumber(requiredRatio)}% ของการใช้ไฟรวม แต่ปัจจุบันคุณใช้ช่วง Off-Peak ${formatNumber(currentRatio)}% จึงยังไม่ถึงจุดคุ้ม`,
        }}
        card2={{
          title:
            verdict === "RECOMMENDED"
              ? "ประหยัดค่าไฟและระยะคืนทุน"
              : "ผลต่างค่าไฟเมื่อเทียบมิเตอร์ปกติ",
          highlight:
            verdict === "RECOMMENDED"
              ? `ประหยัด ${formatNumber(currentTouSavings)} บ./ด.`
              : currentTouLossMonthly > 0
                ? `แพงขึ้น ${formatNumber(currentTouLossMonthly)} บ./ด.`
                : "ยังไม่ประหยัดเพิ่ม",
          sublabel:
            verdict === "RECOMMENDED"
              ? `คืนทุนค่าเปลี่ยนมิเตอร์ 2,500 บ. ใน ${comparison.breakEven.paybackMonths ?? "-"} เดือน`
              : `ค่าเปลี่ยนมิเตอร์ 2,500 บาท (${authority})`,
          barLeftLabel: `ปกติ ${formatNumber(card1Bill)} บ./ด.`,
          barRightLabel: `TOU ${formatNumber(card2Bill)} บ./ด.`,
          barTopPct: card1BarPercent,
          barBottomPct: card2BarPercent,
          description:
            verdict === "RECOMMENDED"
              ? `ค่าไฟมิเตอร์ปกติ ${formatNumber(card1Bill)} บ./ด. ลดเหลือ ${formatNumber(card2Bill)} บ./ด. ช่วยประหยัดราว ${formatNumber(currentTou?.savingsAnnual ?? 0)} บาท/ปี`
              : `หากย้ายโหลดหนักไปหลัง 22:00 น. ให้ Off-Peak เกิน ${formatNumber(requiredRatio)}% จะช่วยประหยัดได้สูงสุด ${formatNumber(shiftedSavings)} บ./ด.`,
        }}
        card3={{
          title:
            verdict === "RECOMMENDED"
              ? "วิธีใช้มิเตอร์ TOU ให้ประหยัดยิ่งขึ้น"
              : "วิธีปรับพฤติกรรมให้คุ้มกับ TOU",
          tips:
            verdict === "RECOMMENDED"
              ? [
                  "ตั้งเวลาซักผ้า/อบผ้า/ล้างจาน หรือชาร์จรถ EV หลัง 22:00 น.",
                  "ใช้เครื่องใช้ไฟฟ้าหนักในวันเสาร์–อาทิตย์ ซึ่งเป็น Off-Peak ทั้งวัน",
                  `ยื่นคำขอเปลี่ยนมิเตอร์ TOU กับ ${authority} (ค่าบริการ ~2,500 บาท)`,
                ]
              : [
                  "ตั้งเวลาเครื่องซักผ้า อบผ้า หรือชาร์จ EV ให้เริ่มทำงานหลัง 22:00 น.",
                  "ย้ายงานที่ใช้ไฟสูงมาทำในวันเสาร์–อาทิตย์ ซึ่งคิดเรตถูกทั้งวัน",
                  "หากเน้นใช้ไฟกลางวันเป็นหลัก แนะนำลองประเมินติด Solar เทียบดู",
                ],
        }}
        nextSteps={
          verdict === "RECOMMENDED"
            ? [
                { icon: "file", label: `1. ยื่นขอเปลี่ยนมิเตอร์ TOU ที่ ${authority}` },
                { icon: "clock", label: "2. ย้ายงานไฟหนักไปหลัง 22:00 น." },
                { icon: "sun", label: "3. ประเมิน Solar เสริมเพื่อลด Peak" },
              ]
            : [
                { icon: "clock", label: "1. ทดลองย้ายโหลดไปหลัง 22:00 น." },
                { icon: "scale", label: "2. เทียบผลกับขนาด Solar ที่เหมาะ" },
                { icon: "file", label: "3. บันทึกรายงานไว้เปรียบเทียบ" },
              ]
        }
        primaryCta={{
          label: "วิเคราะห์ Solar ต่อ",
          href: "/analysis/solar/config",
        }}
      />

      {comparison.dataQuality.metrics.intervalDays < 30 ||
      comparison.dataQuality.level === "LOW" ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/[0.08] p-4 text-sm leading-6"
        >
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 h-5 w-5 shrink-0 text-warning"
          />
          <div>
            <p className="font-semibold text-foreground">
              ข้อมูลช่วงเวลายังน้อยกว่า 30 วัน (มีข้อมูล{" "}
              {comparison.dataQuality.metrics.intervalDays} วัน)
            </p>
            <p className="mt-0.5 text-muted-foreground">
              ผลเปรียบเทียบเป็นการประมาณการทางสถิติ
              แนะนำให้บันทึกบิลเพิ่มเติมหรือเก็บข้อมูลให้ครอบคลุม 1
              เดือนเต็มก่อนตัดสินใจยื่นขอเปลี่ยนมิเตอร์กับการไฟฟ้า
            </p>
          </div>
        </div>
      ) : null}

      {/* 3-Scenario Side-by-Side Comparison Cards */}
      <section
        aria-label="เปรียบเทียบ 3 ทางเลือกค่าไฟฟ้า"
        className="grid gap-4 md:grid-cols-3"
      >
        {/* Card 1: Normal Meter (Baseline) */}
        <div
          className={cn(
            "relative flex flex-col justify-between overflow-hidden rounded-[24px] border bg-card p-5 shadow-panel transition-all dark:bg-[#252C2E] dark:shadow-none",
            !isTouNaturallyCheaper
              ? "border-[#F17837]/60 ring-2 ring-[#F17837]/30"
              : "border-border/80 hover:border-border dark:border-white/[0.08]",
          )}
        >
          {!isTouNaturallyCheaper ? (
            <div className="-mx-5 -mt-5 mb-4 bg-primary px-4 py-2 text-center text-xs font-bold text-primary-foreground">
              ⭐ แนะนำสำหรับบ้านคุณในปัจจุบัน · ประหยัดและไม่ต้องเสียค่าเปลี่ยนมิเตอร์
            </div>
          ) : null}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                ทางเลือกที่ 1 · ฐานอ้างอิง
              </span>
              <Badge variant="outline">มิเตอร์ปกติ</Badge>
            </div>
            <h3 className="mt-3 text-lg font-bold text-foreground">
              มิเตอร์ปกติ (ปัจจุบัน)
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              คิดอัตราขั้นบันได ไม่จำกัดช่วงเวลาเปิดใช้งาน
            </p>
            <div className="mt-4 rounded-xl border border-border/70 bg-muted/35 p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>ค่าไฟที่คาดว่าจะจ่าย</span>
                <span className="font-medium tabular-nums">
                  เฉลี่ย {formatRate(baseline.effectiveRatePerKwh)} บ./หน่วย
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
                  {formatNumber(card1Bill)}
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  บาท/เดือน
                </span>
              </div>
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                รวมประมาณ {formatNumber(baseline.annualEstimatedBill)} บาท/ปี
              </p>
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>ระดับค่าไฟต่อเดือน</span>
                  <span>ฐานอ้างอิง 100%</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-foreground/65"
                    style={{ width: `${card1BarPercent}%` }}
                  />
                </div>
              </div>
              <div className="mt-3 rounded-lg bg-background/80 px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                ไม่ต้องจ่ายค่าเปลี่ยนมิเตอร์ 2,500 บาท
              </div>
            </div>
            <ul className="mt-4 grid gap-2 text-xs leading-5 text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-500">✓</span>
                <span>
                  เปิดแอร์หรือเครื่องใช้ไฟฟ้าได้ทุกเวลาโดยไม่ต้องกังวลเรื่องช่วงแพง
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-500">✓</span>
                <span>
                  ไม่มีค่าใช้จ่ายเปลี่ยนมิเตอร์กับการไฟฟ้า (ประหยัด 2,500 บ.)
                </span>
              </li>
            </ul>
          </div>
          <div className="mt-4 border-t border-border/60 pt-3">
            <span
              className={cn(
                "inline-flex w-full items-center justify-center rounded-lg py-2 text-xs font-semibold",
                !isTouNaturallyCheaper
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted/60 text-muted-foreground",
              )}
            >
              {verdict === "CONDITIONAL_SHIFT" || verdict === "NOT_RECOMMENDED"
                ? "⭐ ทางเลือกที่แนะนำในปัจจุบัน"
                : "สถานะปัจจุบันของคุณ"}
            </span>
          </div>
        </div>

        {/* Card 2: TOU (Current Habits) */}
        <div
          className={cn(
            "relative flex flex-col justify-between overflow-hidden rounded-[24px] border bg-card p-5 shadow-panel transition-all dark:bg-[#252C2E] dark:shadow-none",
            isTouNaturallyCheaper
              ? "border-[#3FB5A5]/60 bg-[#3FB5A5]/[0.05] ring-2 ring-[#3FB5A5]/30"
              : "border-[#F17837]/40 bg-[#F17837]/[0.04]",
          )}
        >
          {isTouNaturallyCheaper ? (
            <div className="-mx-5 -mt-5 mb-4 bg-[#3FB5A5] px-4 py-2 text-center text-xs font-bold text-[#141A1C]">
              🏆 แนะนำสำหรับบ้านคุณ · เปลี่ยนเป็น TOU ประหยัดได้ทันทีโดยไม่ต้องเปลี่ยนเวลาใช้ไฟ
            </div>
          ) : null}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                  isTouNaturallyCheaper
                    ? "bg-[#3FB5A5]/15 text-emerald-700 dark:text-[#7CE5D7]"
                    : "bg-[#F17837]/15 text-amber-800 dark:text-[#FF9E66]",
                )}
              >
                ทางเลือกที่ 2 · พฤติกรรมเดิม
              </span>
              <Badge variant="outline">TOU ไม่ปรับเวลา</Badge>
            </div>
            <h3 className="mt-3 text-lg font-bold text-foreground">
              มิเตอร์ TOU (ใช้ชีวิตแบบเดิม)
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              เปลี่ยนเป็นมิเตอร์ TOU แต่ยังเปิดแอร์และใช้ไฟเวลาเดิม
            </p>
            <div className="mt-4 rounded-2xl border border-border/70 bg-muted/35 p-4 dark:border-white/[0.08] dark:bg-[#192022]">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>ค่าไฟที่คาดว่าจะจ่าย</span>
                <span className="font-medium tabular-nums">
                  เฉลี่ย {formatRate(currentTou?.effectiveRatePerKwh)} บ./หน่วย
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span
                  className={cn(
                    "text-3xl font-bold tracking-tight tabular-nums",
                    isTouNaturallyCheaper
                      ? "text-[#3FB5A5]"
                      : "text-[#F17837]",
                  )}
                >
                  {formatNumber(card2Bill)}
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  บาท/เดือน
                </span>
              </div>
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                รวมประมาณ {formatNumber(currentTou?.annualEstimatedBill ?? 0)}{" "}
                บาท/ปี
              </p>
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>ระดับค่าไฟต่อเดือน</span>
                  <span>ไฟช่วงถูก Off-Peak {formatNumber(offPeakPercent)}%</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      isTouNaturallyCheaper ? "bg-emerald-500" : "bg-amber-500",
                    )}
                    style={{ width: `${card2BarPercent}%` }}
                  />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5">
                {currentTouSavings > 0 ? (
                  <span className="inline-flex items-center rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    ↓ ประหยัด {formatNumber(currentTouSavings)} บ./ด. (~
                    {formatNumber(currentTou?.savingsAnnual ?? 0)} บ./ปี)
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-lg bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-700 dark:text-rose-300">
                    ↑ แพงขึ้น {formatNumber(currentTouLossMonthly)} บ./ด.
                  </span>
                )}
                {isTouNaturallyCheaper && comparison.breakEven.paybackMonths ? (
                  <span className="text-[11px] font-medium text-muted-foreground">
                    คืนทุนค่ามิเตอร์ ~
                    {formatNumber(comparison.breakEven.paybackMonths)} เดือน
                  </span>
                ) : null}
              </div>
            </div>
            <ul className="mt-4 grid gap-2 text-xs leading-5 text-muted-foreground">
              <li className="flex items-start gap-2">
                {isTouNaturallyCheaper ? (
                  <>
                    <span className="font-bold text-emerald-500">✓</span>
                    <span>
                      พฤติกรรมปัจจุบันใช้ไฟช่วง Off-Peak สูง ประหยัดได้ทันที
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-bold text-rose-500">✗</span>
                    <span>
                      ค่าไฟแพงขึ้นเพราะใช้ไฟช่วง On-Peak (จ.-ศ. กลางวัน)
                      เกินจุดคุ้มทุน
                    </span>
                  </>
                )}
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-amber-500">!</span>
                <span>
                  มีค่าบริการเปลี่ยนมิเตอร์กับการไฟฟ้าประมาณ 2,500 บาท
                </span>
              </li>
            </ul>
          </div>
          <div className="mt-4 border-t border-border/60 pt-3">
            <span
              className={cn(
                "inline-flex w-full items-center justify-center rounded-lg py-2 text-xs font-semibold",
                isTouNaturallyCheaper
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-rose-500/10 text-rose-700",
              )}
            >
              {isTouNaturallyCheaper
                ? "⭐ ทางเลือกที่แนะนำสำหรับคุณ"
                : "❌ ยังไม่คุ้มค่าหากไม่เปลี่ยนพฤติกรรม"}
            </span>
          </div>
        </div>

        {/* Card 3: TOU (With Load Shift) */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#3FB5A5]/40 bg-[#3FB5A5]/[0.04] p-5 shadow-panel transition-all hover:border-[#3FB5A5] dark:bg-[#252C2E] dark:shadow-none">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary">
                ทางเลือกที่ 3 · โอกาสประหยัดสูงสุด
              </span>
              <Badge variant="outline">TOU ย้ายเวลา</Badge>
            </div>
            <h3 className="mt-3 text-lg font-bold text-foreground">
              มิเตอร์ TOU (ปรับเวลาใช้ไฟ)
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              ย้ายการใช้ไฟหนัก (ซักผ้า, อบผ้า, ชาร์จ EV) ไปช่วง Off-Peak
            </p>
            <div className="mt-4 rounded-xl border border-border/70 bg-muted/35 p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>ค่าไฟที่คาดว่าจะจ่าย</span>
                <span className="font-medium tabular-nums">
                  เฉลี่ย{" "}
                  {formatRate(
                    shifted?.effectiveRatePerKwh ??
                      bestScenario.effectiveRatePerKwh,
                  )}{" "}
                  บ./หน่วย
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold tracking-tight tabular-nums text-primary">
                  {formatNumber(card3Bill)}
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  บาท/เดือน
                </span>
              </div>
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                รวมประมาณ{" "}
                {formatNumber(
                  shifted?.annualEstimatedBill ??
                    bestScenario.annualEstimatedBill,
                )}{" "}
                บาท/ปี
              </p>
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>ระดับค่าไฟต่อเดือน</span>
                  <span>
                    ไฟช่วงถูก Off-Peak {formatNumber(shiftedOffPeakPercent)}%
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${card3BarPercent}%` }}
                  />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {card3SavingsMonthly > 0 ? (
                  <span className="inline-flex items-center rounded-lg bg-primary/15 px-2.5 py-1 text-xs font-bold text-primary">
                    ↓ ประหยัดสูงสุด {formatNumber(card3SavingsMonthly)} บ./ด. (~
                    {formatNumber(card3SavingsAnnual)} บ./ปี)
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-700">
                    แพงกว่าปกติ {formatNumber(Math.abs(card3SavingsMonthly))}{" "}
                    บ./ด.
                  </span>
                )}
              </div>
            </div>
            <ul className="mt-4 grid gap-2 text-xs leading-5 text-muted-foreground">
              <li className="flex items-start gap-2">
                {card3SavingsAnnual > 0 ? (
                  <>
                    <span className="font-bold text-emerald-500">✓</span>
                    <span>
                      ประหยัดได้สูงสุดถึง {formatNumber(card3SavingsAnnual)}{" "}
                      บาทต่อปี
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-bold text-amber-500">!</span>
                    <span>
                      แม้ย้ายเวลาใช้ไฟแล้ว มิเตอร์ปกติยังประหยัดกว่าประมาณ{" "}
                      {formatNumber(Math.abs(card3SavingsAnnual))} บาทต่อปี
                    </span>
                  </>
                )}
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-primary">💡</span>
                <span>
                  {displayShiftKwh > 0
                    ? `เงื่อนไข: ย้ายการใช้ไฟช่วงกลางวันประมาณ ${formatNumber(displayShiftKwh)} kWh/เดือน ไปหลัง 22:00 น. หรือวันหยุด`
                    : "เงื่อนไข: ย้ายเครื่องใช้ไฟฟ้าหนักช่วงกลางวันไปเปิดหลัง 22:00 น. หรือวันหยุด"}
                </span>
              </li>
            </ul>
          </div>
          <div className="mt-4 border-t border-border/60 pt-3">
            <span className="inline-flex w-full items-center justify-center rounded-lg bg-primary/15 py-2 text-xs font-semibold text-primary">
              ⚡ ศักยภาพสูงสุดเมื่อปรับพฤติกรรม
            </span>
          </div>
        </div>
      </section>

        {/* Break-even Visual Gauge Section */}
      <section
        aria-label="การวิเคราะห์จุดคุ้มทุนมิเตอร์ TOU"
        className="rounded-xl border border-border/90 bg-card p-5 shadow-panel dark:border-white/10 dark:shadow-none md:p-6"
      >
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Scale aria-hidden="true" className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">
                การวิเคราะห์จุดคุ้มทุนมิเตอร์ TOU
              </h3>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              มิเตอร์ TOU จะประหยัดกว่ามิเตอร์ปกติต่อเมื่อมีสัดส่วนการใช้ไฟช่วง
              Off-Peak (หลัง 4 ทุ่มและวันหยุด) สูงกว่าเกณฑ์คุ้มทุน
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={currentRatio >= requiredRatio ? "success" : "warning"}
            >
              {currentRatio >= requiredRatio
                ? "ผ่านเกณฑ์คุ้มทุน"
                : `ขาดอีก ${formatNumber(ratioDiff)}%`}
            </Badge>
          </div>
        </div>

        {/* Visual progress track */}
        <div className="mt-6 rounded-xl border border-border/70 bg-muted/30 p-4 md:p-5">
          <div className="flex justify-between text-xs font-medium text-muted-foreground">
            <span>0% (ไฟแพงทั้งหมด)</span>
            <span className="font-semibold text-foreground">
              เกณฑ์คุ้มทุน: {formatNumber(requiredRatio)}%
            </span>
            <span>100% (ไฟถูกทั้งหมด)</span>
          </div>
          <div className="relative mt-2 h-4 w-full overflow-hidden rounded-full bg-muted">
            {/* Target marker line */}
            <div
              className="absolute bottom-0 top-0 z-10 w-1 bg-foreground/70"
              style={{
                left: `${Math.min(100, Math.max(0, requiredRatio))}%`,
              }}
              title={`จุดคุ้มทุน ${formatNumber(requiredRatio)}%`}
            />
            {/* Current bar */}
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                currentRatio >= requiredRatio
                  ? "bg-gradient-to-r from-emerald-500 to-emerald-400"
                  : "bg-gradient-to-r from-amber-500 to-amber-400",
              )}
              style={{
                width: `${Math.min(100, Math.max(2, currentRatio))}%`,
              }}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "inline-block h-3 w-3 rounded-full",
                  currentRatio >= requiredRatio
                    ? "bg-emerald-500"
                    : "bg-amber-500",
                )}
              />
              <span>
                สัดส่วน Off-Peak ปัจจุบันของคุณ:{" "}
                <strong className="text-sm text-foreground">
                  {formatNumber(currentRatio)}%
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-1 bg-foreground/70" />
              <span>
                เกณฑ์คุ้มทุนที่ต้องการ:{" "}
                <strong className="text-sm text-foreground">
                  {formatNumber(requiredRatio)}%
                </strong>
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-border/70 bg-muted/40 p-4 text-sm leading-6">
          {currentRatio >= requiredRatio ? (
            <p className="text-foreground/90">
              🎉{" "}
              <strong className="text-emerald-600">
                ผ่านเกณฑ์คุ้มทุนแล้ว!
              </strong>{" "}
              ปัจจุบันคุณใช้ไฟช่วง Off-Peak อยู่ที่ {formatNumber(currentRatio)}
              % ซึ่งสูงกว่าเกณฑ์คุ้มทุน {formatNumber(requiredRatio)}%
              สามารถเปลี่ยนเป็นมิเตอร์ TOU เพื่อประหยัดค่าไฟได้ทันที
              โดยคืนทุนค่าเปลี่ยนมิเตอร์ในเวลาประมาณ{" "}
              {comparison.breakEven.paybackMonths ?? "-"} เดือน
            </p>
          ) : (
            <p className="text-foreground/90">
              ⚠️{" "}
              <strong className="text-amber-600">ยังไม่ถึงจุดคุ้มทุน:</strong>{" "}
              ปัจจุบันคุณใช้ไฟช่วง Off-Peak อยู่ที่ {formatNumber(currentRatio)}
              % ยังต่ำกว่าเกณฑ์คุ้มทุนที่ {formatNumber(requiredRatio)}% (ขาดอีก{" "}
              {formatNumber(ratioDiff)}%) หากเปลี่ยนเป็น TOU ในตอนนี้
              ค่าไฟจะแพงกว่ามิเตอร์ปกติประมาณ{" "}
              {currentTouLossMonthly > 0
                ? formatNumber(currentTouLossMonthly)
                : "0"}{" "}
              บาท/เดือน หากต้องการให้คุ้มค่า ต้องย้ายการใช้ไฟประมาณ{" "}
              {formatNumber(shiftKwh)} kWh/เดือน (เช่น ซักผ้า อบผ้า หรือชาร์จรถ)
              ไปใช้ช่วงดึกหรือวันหยุด
            </p>
          )}
        </div>
      </section>

      {/* On-Peak vs Off-Peak Time Windows Section */}
      <section
        aria-label="ช่วงเวลา TOU และพฤติกรรมการใช้ไฟของคุณ"
        className="rounded-xl border border-border/90 bg-card p-5 shadow-panel dark:border-white/10 dark:shadow-none md:p-6"
      >
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Clock aria-hidden="true" className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">
                ช่วงเวลา TOU และพฤติกรรมการใช้ไฟของคุณ
              </h3>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              เทียบจากการใช้ไฟรวม {formatNumber(totalKwh)} kWh/เดือน
              บนฐานเดียวกันระหว่างมิเตอร์ปกติและ TOU (
              {authority === "PEA"
                ? "การไฟฟ้าส่วนภูมิภาค PEA"
                : "การไฟฟ้านครหลวง MEA"}{" "}
              ·{" "}
              {customerSegment === "residential"
                ? "บ้านพักอาศัย"
                : "ธุรกิจขนาดเล็ก"}
              )
            </p>
          </div>
          <Badge variant="outline" className="w-fit font-medium">
            <Scale
              aria-hidden="true"
              className="mr-1.5 h-3.5 w-3.5 text-primary"
            />
            เปรียบเทียบฐานเดียวกัน
          </Badge>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {/* On-Peak Card */}
          <div className="rounded-2xl border border-[#F17837]/35 bg-[#F17837]/[0.06] p-4 dark:bg-[#192022]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F17837]/15 text-[#F17837]">
                  <Sun aria-hidden="true" className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="font-semibold text-foreground">
                    ช่วง On-Peak (ช่วงไฟแพง)
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    จันทร์ – ศุกร์ 09:00 – 22:00 น.
                  </p>
                </div>
              </div>
              {peakRate ? (
                <span className="rounded-lg bg-[#F17837]/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-amber-800 dark:text-[#FF9E66]">
                  ~{formatRate(peakRate)} บ./หน่วย
                </span>
              ) : null}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#F17837]/20 pt-3 text-sm">
              <div>
                <span className="text-xs text-muted-foreground">
                  การใช้ไฟของคุณ
                </span>
                <p className="text-base font-semibold tabular-nums text-foreground">
                  {formatNumber(peakKwh)} kWh
                </p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">
                  คิดเป็นสัดส่วน
                </span>
                <p className="text-base font-semibold tabular-nums text-[#F17837]">
                  {formatNumber(peakPercent)}%
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              ⚠️ <strong>ข้อควรปฏิบัติ:</strong> ยกเว้นวันหยุดราชการตามประกาศ ·
              ควรหลีกเลี่ยงการใช้เครื่องใช้ไฟฟ้ากินไฟหนัก เช่น ซักผ้า อบผ้า
              ชาร์จ EV หรือเปิดแอร์พร้อมกันหลายตัว
            </p>
          </div>

          {/* Off-Peak Card */}
          <div className="rounded-2xl border border-[#3FB5A5]/35 bg-[#3FB5A5]/[0.06] p-4 dark:bg-[#192022]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#3FB5A5]/15 text-[#3FB5A5]">
                  <Moon aria-hidden="true" className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="font-semibold text-foreground">
                    ช่วง Off-Peak (ช่วงไฟถูก)
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    จันทร์ – ศุกร์ 22:00 – 09:00 น. และ ส.-อา./วันหยุด ตลอด 24
                    ชม.
                  </p>
                </div>
              </div>
              {offPeakRate ? (
                <span className="rounded-lg bg-[#3FB5A5]/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-emerald-700 dark:text-[#7CE5D7]">
                  ~{formatRate(offPeakRate)} บ./หน่วย
                </span>
              ) : null}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#3FB5A5]/20 pt-3 text-sm">
              <div>
                <span className="text-xs text-muted-foreground">
                  การใช้ไฟของคุณ
                </span>
                <p className="text-base font-semibold tabular-nums text-foreground">
                  {formatNumber(offPeakKwh)} kWh
                </p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">
                  คิดเป็นสัดส่วน
                </span>
                <p className="text-base font-semibold tabular-nums text-[#3FB5A5]">
                  {formatNumber(offPeakPercent)}%
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              ✨ <strong>โอกาสประหยัด:</strong> ค่าไฟถูกกว่าช่วงปกติเกือบครึ่ง!
              เหมาะมากสำหรับการตั้งเวลาซักผ้า อบผ้า ชาร์จอุปกรณ์/รถยนต์ไฟฟ้า
              และเปิดแอร์นอนตอนกลางคืน
            </p>
          </div>
        </div>
      </section>

      {/* Tariff rate reference card and recommendations */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Tariff Rate Proof Card - MUST contain "อัตราค่าไฟที่ใช้คำนวณ" and "มีผลตั้งแต่" for tests */}
        <Card className="energy-panel-neutral shadow-panel">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BadgeCheck aria-hidden="true" className="h-5 w-5 text-primary" />
              อัตราค่าไฟที่ใช้คำนวณ
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm leading-6">
            <dl className="grid gap-2">
              <BreakEvenRow
                label="การไฟฟ้า / โครงสร้าง"
                value={`${authority === "PEA" ? "กฟภ. (PEA)" : "กฟน. (MEA)"} · ${customerSegment === "residential" ? "บ้านพักอาศัย" : "ธุรกิจขนาดเล็ก"}`}
              />
              <BreakEvenRow
                label="เวอร์ชัน"
                value={bestScenario.calculationTrace.tariffVersionLabel}
              />
              <BreakEvenRow
                label="มีผลตั้งแต่"
                value={formatReferenceDate(
                  bestScenario.calculationTrace.tariffEffectiveFrom,
                )}
              />
              <BreakEvenRow
                label="สถานะ"
                value={formatTariffStatus(
                  bestScenario.calculationTrace.tariffStatus,
                )}
              />
              <BreakEvenRow
                label="ตรวจสอบล่าสุด"
                value={
                  bestScenario.calculationTrace.tariffVerifiedAt
                    ? formatReferenceDate(
                        bestScenario.calculationTrace.tariffVerifiedAt,
                      )
                    : "ตรวจสอบแล้วตามประกาศราชกิจจาฯ"
                }
              />
            </dl>
            {bestScenario.calculationTrace.sourceUrl ? (
              <a
                className="mt-2 inline-flex text-xs font-medium text-primary underline-offset-4 hover:underline"
                href={bestScenario.calculationTrace.sourceUrl}
                rel="noreferrer"
                target="_blank"
              >
                🔗 ตรวจสอบแหล่งอ้างอิงประกาศอัตราค่าไฟฟ้าอย่างเป็นทางการ
              </a>
            ) : null}
          </CardContent>
        </Card>

        {/* Action Guide / Steps to Switch */}
        <Card className="energy-panel-tou shadow-panel">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Info aria-hidden="true" className="h-5 w-5 text-primary" />
              คำแนะนำขั้นตอนหากต้องการเปลี่ยนมิเตอร์ TOU
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm leading-6 text-muted-foreground">
            <ol className="grid list-decimal gap-2 pl-4 text-xs">
              <li>
                <strong className="text-foreground">เตรียมเอกสาร:</strong>{" "}
                สำเนาบัตรประชาชน, สำเนาทะเบียนบ้านที่ขอติดตั้ง,
                และบิลค่าไฟเดือนล่าสุด
              </li>
              <li>
                <strong className="text-foreground">ยื่นคำขอ:</strong>{" "}
                ติดต่อสำนักงาน
                {authority === "PEA"
                  ? "การไฟฟ้าส่วนภูมิภาค (PEA)"
                  : "การไฟฟ้านครหลวง (MEA)"}{" "}
                ในพื้นที่ หรือยื่นออนไลน์ผ่านแอปพลิเคชัน
              </li>
              <li>
                <strong className="text-foreground">ชำระค่าธรรมเนียม:</strong>{" "}
                ค่าเปลี่ยนมิเตอร์อิเล็กทรอนิกส์ TOU ประมาณ 2,500 บาท (สำหรับ 1
                เฟส)
              </li>
              <li>
                <strong className="text-foreground">ข้อผูกพัน:</strong>{" "}
                หลังเปลี่ยนเป็น TOU แล้ว ต้องใช้งานอย่างน้อย 1
                ปีก่อนจึงจะสามารถยื่นขอกลับเป็นมิเตอร์ปกติได้
              </li>
            </ol>
          </CardContent>
        </Card>
      </div>

      {/* Collapsible Details: Full Comparison Table and Charts */}
      <details className="group min-w-0 max-w-full rounded-xl border border-border/90 bg-card/90 shadow-panel dark:border-white/10 dark:shadow-none">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 font-semibold md:p-6">
          <span className="flex items-center gap-2">
            <TrendingDown aria-hidden="true" className="h-5 w-5 text-primary" />
            ดูตารางตัวเลขและกราฟเปรียบเทียบอย่างละเอียด
          </span>
          <span className="text-sm font-medium text-muted-foreground group-open:hidden">
            เปิดดูตารางและกราฟ
          </span>
          <span className="hidden text-sm font-medium text-muted-foreground group-open:inline">
            ซ่อนตารางและกราฟ
          </span>
        </summary>
        <div className="grid min-w-0 gap-5 border-t border-border/80 p-5 md:p-6">
          <div className="min-w-0 max-w-full overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[1080px] border-collapse text-left text-sm">
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">ทางเลือก</th>
                  <th className="px-3 py-2">ค่าไฟ/เดือน</th>
                  <th className="px-3 py-2">ค่าไฟ/ปี</th>
                  <th className="px-3 py-2">Peak kWh</th>
                  <th className="px-3 py-2">Off-Peak kWh</th>
                  <th className="px-3 py-2">ค่าเฉลี่ย/หน่วย</th>
                  <th className="px-3 py-2">ประหยัด/เดือน</th>
                  <th className="px-3 py-2">ประหยัด/ปี</th>
                  <th className="px-3 py-2">คืนทุน</th>
                  <th className="px-3 py-2">สถานะ</th>
                </tr>
              </thead>
              <tbody>
                {allScenarios.map((scenario) => (
                  <tr key={scenario.id} className="border-t border-border">
                    <td className="px-3 py-2 font-medium">
                      {formatScenarioName(scenario.name)}
                    </td>
                    <td className="px-3 py-2">
                      {formatNumber(scenario.monthlyEstimatedBill)}
                    </td>
                    <td className="px-3 py-2">
                      {formatNumber(scenario.annualEstimatedBill)}
                    </td>
                    <td className="px-3 py-2">
                      {formatNumber(scenario.peakKwh)}
                    </td>
                    <td className="px-3 py-2">
                      {formatNumber(scenario.offPeakKwh)}
                    </td>
                    <td className="px-3 py-2">
                      {formatNumber(scenario.effectiveRatePerKwh)}
                    </td>
                    <td className="px-3 py-2">
                      {formatSigned(scenario.savingsMonthly)}
                    </td>
                    <td className="px-3 py-2">
                      {formatSigned(scenario.savingsAnnual)}
                    </td>
                    <td className="px-3 py-2">
                      {scenario.paybackMonths
                        ? `${formatNumber(scenario.paybackMonths)} เดือน`
                        : "-"}
                    </td>
                    <td className="px-3 py-2">
                      {scenario.id === comparison.bestScenario.id
                        ? "เหมาะสมที่สุด"
                        : "เปรียบเทียบ"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ScenarioComparisonCharts
            scenarios={allScenarios.map((scenario) => ({
              name: formatScenarioName(scenario.name),
              monthlyBill: scenario.monthlyEstimatedBill,
              annualBill: scenario.annualEstimatedBill,
              peakKwh: scenario.peakKwh,
              offPeakKwh: scenario.offPeakKwh,
              annualSavings: scenario.savingsAnnual,
            }))}
            loadShift={
              loadShift
                ? [
                    {
                      label: "ก่อน Shift",
                      peakKwh: loadShift.sourcePeakKwhBefore,
                      offPeakKwh: loadShift.targetOffPeakKwhBefore,
                    },
                    {
                      label: "หลัง Shift",
                      peakKwh: loadShift.sourcePeakKwhAfter,
                      offPeakKwh: loadShift.targetOffPeakKwhAfter,
                    },
                  ]
                : [
                    {
                      label: "แบบปกติ",
                      peakKwh: comparison.baseline.peakKwh,
                      offPeakKwh: comparison.baseline.offPeakKwh,
                    },
                    {
                      label: "ทางเลือกที่เหมาะ",
                      peakKwh: comparison.bestScenario.peakKwh,
                      offPeakKwh: comparison.bestScenario.offPeakKwh,
                    },
                  ]
            }
          />
        </div>
      </details>

      {/* Collapsible Details: Formulas and Line Items */}
      <details className="group min-w-0 max-w-full rounded-xl border border-border/90 bg-card/90 shadow-panel dark:border-white/10 dark:shadow-none">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 font-semibold md:p-6">
          <span className="flex items-center gap-2">
            <ReceiptText aria-hidden="true" className="h-5 w-5 text-primary" />
            รายละเอียดสูตรและการคำนวณค่าไฟฟ้า (แจกแจงค่าไฟฟ้าฐาน, Ft, ค่าบริการ
            และ VAT 7%)
          </span>
          <span className="text-sm font-medium text-muted-foreground group-open:hidden">
            เปิดรายละเอียดสูตร
          </span>
          <span className="hidden text-sm font-medium text-muted-foreground group-open:inline">
            ซ่อนรายละเอียดสูตร
          </span>
        </summary>
        <div className="grid min-w-0 gap-5 border-t border-border/80 p-5 md:p-6">
          <div className="rounded-xl border border-border/70 bg-muted/40 p-4 text-xs leading-6 text-muted-foreground md:text-sm">
            <h4 className="font-semibold text-foreground">
              โครงสร้างสูตรการคำนวณค่าไฟฟ้าของประเทศไทย
            </h4>
            <ul className="mt-2 grid list-disc gap-1.5 pl-5">
              <li>
                <strong className="text-foreground">
                  มิเตอร์ปกติ (แบบก้าวหน้า/ขั้นบันได):
                </strong>{" "}
                คิดค่าพลังงานไฟฟ้าตามช่วงหน่วยสะสมในเดือน (เช่น 150 หน่วยแรก,
                250 หน่วยถัดไป) + ค่าบริการรายเดือน + ค่า Ft
                (ตามจำนวนหน่วยทั้งหมด) + ภาษีมูลค่าเพิ่ม (VAT 7%)
              </li>
              <li>
                <strong className="text-foreground">
                  มิเตอร์ TOU (คิดตามช่วงเวลา):
                </strong>{" "}
                (พลังงานช่วง Peak × อัตรา Peak) + (พลังงานช่วง Off-Peak × อัตรา
                Off-Peak) + ค่าบริการรายเดือน + ค่า Ft + ภาษีมูลค่าเพิ่ม (VAT
                7%)
              </li>
              <li>
                <strong className="text-foreground">
                  ภาษีมูลค่าเพิ่ม (VAT 7%):
                </strong>{" "}
                คำนวณจาก (ค่าพลังงานไฟฟ้า + ค่าบริการรายเดือน + ค่า Ft) × 7%
              </li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 font-semibold text-foreground">
              แจกแจงรายการค่าไฟของ{" "}
              {formatScenarioName(comparison.bestScenario.name)}
            </h4>
            <BreakdownTable scenario={comparison.bestScenario} />
          </div>
        </div>
      </details>
    </div>
  );
}

function formatReferenceDate(value: string) {
  const date = new Date(
    value.length === 10 ? `${value}T00:00:00+07:00` : value,
  );
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("th-TH-u-ca-gregory", { dateStyle: "medium" });
}

function formatTariffStatus(value: string) {
  if (value === "published") return "ประกาศใช้แล้ว";
  if (value === "verified") return "ตรวจสอบแล้ว";
  if (value === "retired") return "ยกเลิกใช้แล้ว";
  return "ฉบับร่าง";
}

function BreakdownTable({ scenario }: { scenario: ScenarioResult }) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th className="px-3 py-2">องค์ประกอบค่าไฟ</th>
            <th className="px-3 py-2 text-right">ปริมาณ</th>
            <th className="px-3 py-2 text-right">อัตรา</th>
            <th className="px-3 py-2 text-right">จำนวนเงิน (บาท)</th>
          </tr>
        </thead>
        <tbody>
          {scenario.calculationTrace.lineItems.map((item) => (
            <tr key={item.component} className="border-t border-border">
              <td className="px-3 py-2">{item.labelTh}</td>
              <td className="px-3 py-2 text-right tabular-nums">
                {formatQuantity(item.quantity)} {item.unit}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">
                {formatRate(item.rate)}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">
                {formatMoney(Number(item.amountThb))}
              </td>
            </tr>
          ))}
          <tr className="border-t border-border font-medium">
            <td className="px-3 py-2">VAT</td>
            <td className="px-3 py-2 text-right">-</td>
            <td className="px-3 py-2 text-right">-</td>
            <td className="px-3 py-2 text-right tabular-nums">
              {formatMoney(scenario.vat)}
            </td>
          </tr>
          <tr className="border-t border-border font-semibold">
            <td className="px-3 py-2">รวมสุทธิ</td>
            <td className="px-3 py-2 text-right">-</td>
            <td className="px-3 py-2 text-right">-</td>
            <td className="px-3 py-2 text-right tabular-nums">
              {formatMoney(scenario.grandTotal)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function BreakEvenRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function formatScenarioName(value: string) {
  if (value.includes("Load Shift")) return "ย้ายการใช้ไฟไปช่วง Off-Peak";
  if (value.includes("Switch to TOU")) return "เปลี่ยนเป็นมิเตอร์ TOU";
  if (value.includes("Current TOU"))
    return "มิเตอร์ TOU ตามรูปแบบการใช้ไฟปัจจุบัน";
  if (value.includes("Current Normal"))
    return "มิเตอร์ปกติตามรูปแบบการใช้ไฟปัจจุบัน";
  return value;
}

function formatDataLimitation(
  limitation: string,
  comparison: ScenarioComparisonResult,
) {
  if (
    limitation ===
    "Interval data is shorter than 30 days, so monthly behavior is estimated."
  ) {
    return `ข้อมูลรายช่วงเวลาครอบคลุม ${comparison.dataQuality.metrics.intervalDays} วัน ซึ่งน้อยกว่า 30 วัน ระบบจึงประมาณพฤติกรรมการใช้ไฟรายเดือนจากข้อมูลที่มี`;
  }

  if (
    limitation ===
    "Some missing or irregular intervals may affect scenario accuracy."
  ) {
    return "ข้อมูลบางช่วงขาดหายหรือมีระยะเวลาไม่สม่ำเสมอ จึงอาจกระทบความแม่นยำของผลเปรียบเทียบ";
  }

  return limitation;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(
    value,
  );
}

function formatQuantity(value: number | string) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "-";
  return new Intl.NumberFormat("th-TH", {
    maximumFractionDigits: 2,
  }).format(numericValue);
}

function formatRate(value: number | string | null | undefined) {
  if (value === null || value === undefined) return "-";
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "-";
  return new Intl.NumberFormat("th-TH", {
    maximumFractionDigits: 4,
  }).format(numericValue);
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatSigned(value: number) {
  return `${value >= 0 ? "+" : ""}${formatNumber(value)}`;
}
