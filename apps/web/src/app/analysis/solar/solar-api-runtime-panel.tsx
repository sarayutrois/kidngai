"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  FileUp,
  Lightbulb,
  RefreshCw,
  ServerCog,
} from "lucide-react";
import {
  canonicalLoadProfileToLoadIntervals,
  directionLabelTh,
  type SolarAnalysisResult,
} from "@thai-energy-planner/calculation-engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResultInsightModal } from "@/components/result-insight-modal";
import { assessAnalysisDataTrust } from "@/lib/analysis-data-trust";
import {
  localLoadProfileMatchesProject,
  readLocalLoadProfileSnapshot,
  type LocalLoadProfileSnapshot,
} from "@/lib/local-load-profile";
import {
  readStoredBillWorkspace,
  storedBillWorkspaceMatchesProject,
} from "@/lib/local-bill-workspace";
import type { SolarAssumptionSettings } from "@/lib/solar-assumptions";
import {
  compactSolarCalculationSuccess,
  getSolarBenefitBreakdown,
  persistSolarAnalysis,
  readStoredSolarAnalysis,
  readStoredSolarAssumptions,
  solarSettingsFingerprint,
  storedSolarAnalysisMatches,
  type SolarCalculationSuccess,
} from "@/lib/local-solar-analysis";
import { LocalBillResultContext } from "@/components/local-bill-result-context";
import type { LocalAnalysisReportDraft } from "@/lib/local-analysis-snapshot";
import {
  buildSolarSystemRecommendation,
  type SolarSystemRecommendation,
} from "@/lib/solar-system-recommendation";
import {
  activeProjectChangedEvent,
  readActiveProject,
  type ActiveProject,
} from "@/lib/active-project";
import { SizingTable } from "./solar-page-parts";

type SolarAnalyzeResponse =
  | SolarCalculationSuccess
  | {
      ok: false;
      error: string;
      issues?: Array<{ path: string; message: string }>;
    };

const solarApiTimeoutMs = 30_000;

function solarOnlySettings(
  settings: SolarAssumptionSettings,
): SolarAssumptionSettings {
  if (settings.backupRequirement === "none") {
    return settings;
  }
  return {
    ...settings,
    backupRequirement: "none",
  };
}

export function SolarApiRuntimePanel({
  settings,
  preferInitialSettings = false,
}: {
  settings: SolarAssumptionSettings;
  preferInitialSettings?: boolean;
}) {
  const [activeSettings, setActiveSettings] = useState(() =>
    solarOnlySettings(settings),
  );
  const [snapshot, setSnapshot] = useState<LocalLoadProfileSnapshot | null>(
    null,
  );
  const [calculatedResult, setCalculatedResult] =
    useState<SolarCalculationSuccess | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [activeProject, setActiveProject] = useState<ActiveProject | null>(
    null,
  );
  const [isStale, setIsStale] = useState(false);

  const runAnalysis = useCallback(
    async (profileSnapshot: LocalLoadProfileSnapshot) => {
      setIsLoading(true);
      setError(null);
      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        solarApiTimeoutMs,
      );
      try {
        const monthlyBills = readSavedBills(activeProject?.id);
        const billAuthority = readSavedBillAuthority(activeProject?.id);
        const response = await fetch("/api/solar/analyze", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            province: activeSettings.province,
            profile: activeSettings.profile,
            modelMode: activeSettings.modelMode,
            ...(activeSettings.latitude === undefined
              ? {}
              : { latitude: activeSettings.latitude }),
            ...(activeSettings.longitude === undefined
              ? {}
              : { longitude: activeSettings.longitude }),
            billDate:
              profileSnapshot.canonicalProfile?.period.startInclusive.slice(
                0,
                10,
              ) ?? "2026-07-01",
            voltageLevel: "low_voltage",
            customerSegment:
              activeSettings.profile === "daytime_shop"
                ? "small_business"
                : "residential",
            systemSizeKwp: activeSettings.systemSizeKwp,
            roofAreaSqm: activeSettings.roofAreaSqm,
            roofAzimuth: activeSettings.roofAzimuth,
            roofTilt: activeSettings.roofTilt,
            systemLossPercent: activeSettings.systemLossPercent,
            shadingLossPercent: activeSettings.shadingLossPercent,
            degradationPercentPerYear: activeSettings.degradationPercentPerYear,
            capexThb: activeSettings.capexThb,
            oAndMCostPerYear: activeSettings.oAndMCostPerYear,
            projectLifeYears: activeSettings.projectLifeYears,
            discountRatePercent: activeSettings.discountRatePercent,
            electricityEscalationRatePercent:
              activeSettings.electricityEscalationRatePercent,
            inverterReplacementCostThb:
              activeSettings.inverterReplacementCostThb,
            inverterReplacementYear: activeSettings.inverterReplacementYear,
            exportEnabled: activeSettings.exportEnabled,
            exportRateThbPerKwh: activeSettings.exportRateThbPerKwh,
            exportLimitKw: activeSettings.exportLimitKw,
            loadIntervals: profileSnapshot.canonicalProfile
              ? canonicalLoadProfileToLoadIntervals(
                  profileSnapshot.canonicalProfile,
                )
              : profileSnapshot.rows,
            ...(monthlyBills.length ? { monthlyBills } : {}),
            ...(billAuthority ? { authority: billAuthority } : {}),
          }),
        });
        const result = (await response.json()) as SolarAnalyzeResponse;
        if (!response.ok || !result.ok)
          throw new Error(result.ok ? "" : result.error);
        setCalculatedResult(result);
        setIsStale(false);
        const persisted = persistSolarAnalysis(
          window.localStorage,
          {
            profileSnapshotId: profileSnapshot.id,
            settingsFingerprint: solarSettingsFingerprint(activeSettings),
            result: compactSolarCalculationSuccess(result),
          },
          activeProject?.id,
        );
        setStorageError(
          persisted
            ? null
            : "คำนวณสำเร็จ แต่บันทึกผลในอุปกรณ์นี้ไม่ได้ กรุณาส่งออกข้อมูลสำรองก่อนปิดหน้า",
        );
      } catch (caught) {
        setCalculatedResult(null);
        setError(
          caught instanceof DOMException && caught.name === "AbortError"
            ? "การคำนวณใช้เวลานานเกินไป กรุณาลองอีกครั้ง"
            : caught instanceof Error && caught.message
              ? caught.message
              : "ไม่สามารถคำนวณ Solar ได้ในขณะนี้",
        );
      } finally {
        window.clearTimeout(timeoutId);
        setIsLoading(false);
      }
    },
    [activeProject?.id, activeSettings],
  );

  useEffect(() => {
    const restoreProjectState = () => {
      const project = readActiveProject(window.localStorage);
      const restoredSettings = solarOnlySettings(
        preferInitialSettings
          ? settings
          : (readStoredSolarAssumptions(window.localStorage, project?.id) ??
              settings),
      );
      const localSnapshot = readLocalLoadProfileSnapshot();
      const restoredSnapshot = localLoadProfileMatchesProject(
        localSnapshot,
        project?.id,
      )
        ? localSnapshot
        : null;
      const storedResult = readStoredSolarAnalysis(
        window.localStorage,
        project?.id,
      );
      setActiveProject(project);
      setActiveSettings(restoredSettings);
      setSnapshot(restoredSnapshot);
      const isMatch = Boolean(
        restoredSnapshot &&
        storedResult &&
        storedSolarAnalysisMatches(
          storedResult,
          restoredSnapshot.id,
          restoredSettings,
        ),
      );
      setCalculatedResult(isMatch ? storedResult!.result : null);
      setIsStale(Boolean(restoredSnapshot && storedResult && !isMatch));
      setError(null);
      setStorageError(null);
      setIsHydrated(true);
    };
    restoreProjectState();
    window.addEventListener(activeProjectChangedEvent, restoreProjectState);
    return () =>
      window.removeEventListener(
        activeProjectChangedEvent,
        restoreProjectState,
      );
  }, [preferInitialSettings, settings]);

  if (!isHydrated)
    return (
      <Card className="border-dashed">
        <CardContent className="p-6 text-sm text-muted-foreground">
          กำลังตรวจข้อมูลการใช้ไฟที่บันทึกไว้…
        </CardContent>
      </Card>
    );

  if (!snapshot)
    return (
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileUp className="h-5 w-5 text-primary" />
            {activeProject
              ? `เลือก Load Profile ของโปรเจกต์ “${activeProject.name}”`
              : "เพิ่มข้อมูลก่อนเริ่มประเมิน Solar"}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm leading-6 text-muted-foreground">
          <p>
            {activeProject
              ? "Load Profile ที่อยู่ในอุปกรณ์นี้ไม่ได้ผูกกับโปรเจกต์ที่กำลังใช้ กรุณาดึงข้อมูลของโปรเจกต์มาก่อนเพื่อป้องกันการคำนวณข้ามโปรเจกต์"
              : "สร้างรูปแบบการใช้ไฟจากเครื่องใช้ไฟฟ้าก่อน เพื่อใช้คำนวณความคุ้มทุน Solar ที่เหมาะกับบ้านของคุณ"}
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              className="inline-flex h-10 items-center rounded-md bg-primary px-4 font-medium text-primary-foreground hover:bg-primary/90"
              href={
                activeProject
                  ? "/analysis/load-data/dashboard"
                  : "/analysis/load-data/appliances"
              }
            >
              {activeProject ? "เลือกข้อมูลของโปรเจกต์" : "สร้าง Load Profile"}
            </a>
            <a
              className="inline-flex h-10 items-center rounded-md border border-border bg-card px-4 font-medium text-foreground hover:bg-muted"
              href="/analysis/load-data/import"
            >
              นำเข้าข้อมูลการใช้ไฟ
            </a>
          </div>
        </CardContent>
      </Card>
    );

  const savedBills = readSavedBills(activeProject?.id);
  const savedBillInputs = readSavedBillInputs(activeProject?.id);
  const hasBills = savedBills.length > 0;
  const dataTrust = assessAnalysisDataTrust({
    profileSnapshot: snapshot,
    bills: savedBillInputs,
  });
  const systemRecommendation = calculatedResult
    ? buildSolarSystemRecommendation({
        analysis: calculatedResult.analysis,
        settings: activeSettings,
        hasCalibratedBills: Boolean(snapshot.calibration && hasBills),
        dataTrustLevel: dataTrust.level,
      })
    : undefined;
  const reportDraft = calculatedResult
    ? buildSolarRuntimeReportDraft(
        calculatedResult.analysis,
        calculatedResult.trace,
        snapshot,
        systemRecommendation!,
      )
    : undefined;

  return (
    <Card className="rounded-[24px] border-cyan-500/30 bg-card dark:border-cyan-400/28 dark:bg-gradient-to-b dark:from-[#121e2b] dark:to-[#0c141f]">
      <CardHeader>
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ServerCog className="h-5 w-5 text-cyan-500 dark:text-cyan-300" />
              {calculatedResult
                ? "ผลการประเมิน Solar จากข้อมูลที่เลือก"
                : "ตรวจข้อมูลก่อนเริ่มประเมิน Solar"}
            </CardTitle>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {calculatedResult
                ? "ผลลัพธ์นี้ใช้"
                : "ระบบพบข้อมูลที่เคยบันทึกไว้ แต่ยังไม่ได้เริ่มคำนวณ ใช้"}{" "}
              “{snapshot.sourceName}” จำนวน{" "}
              {snapshot.rowCount.toLocaleString("th-TH")} ช่วงข้อมูล · อัปเดต{" "}
              {formatDate(snapshot.updatedAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {activeProject ? (
              <Badge variant="information">โปรเจกต์ {activeProject.name}</Badge>
            ) : null}
            <Badge variant="outline">
              {formatNumber(snapshot.totalKwh)} kWh
            </Badge>
            {calculatedResult ? (
              <Badge variant="success">
                อัตราค่าไฟ {calculatedResult.trace.authority}
              </Badge>
            ) : null}
            {calculatedResult?.analysis.solarProfile.source.authority ===
            "PVGIS (European Commission)" ? (
              <Badge variant="success">ข้อมูลดาวเทียม PVGIS</Badge>
            ) : activeSettings.latitude !== undefined &&
              activeSettings.longitude !== undefined ? (
              <Badge variant="outline">
                พิกัด {activeSettings.latitude.toFixed(4)},{" "}
                {activeSettings.longitude.toFixed(4)}
              </Badge>
            ) : null}
            <Badge variant="outline">
              หลังคา{directionLabelTh(activeSettings.roofAzimuth)} (
              {activeSettings.roofAzimuth}° · เอียง {activeSettings.roofTilt}°)
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4">
        {!calculatedResult ? (
          <div className="rounded-xl border border-primary/25 bg-background p-4">
            <p className="font-semibold">ข้อมูลที่จะใช้ในการประเมินครั้งนี้</p>
            <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Metric label="แหล่งข้อมูล" value={snapshot.sourceName} />
              <Metric
                label="ปริมาณการใช้ไฟในชุดข้อมูล"
                value={`${formatNumber(snapshot.totalKwh)} kWh`}
              />
              <Metric
                label="ขนาด Solar เริ่มต้น"
                value={`${formatNumber(activeSettings.systemSizeKwp)} kWp`}
              />
              <Metric
                label="เงินลงทุนตั้งต้น"
                value={`${formatNumber(activeSettings.capexThb)} บาท`}
              />
            </div>
          </div>
        ) : null}
        {isLoading ? (
          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
            กำลังคำนวณจากข้อมูลการใช้ไฟที่เลือก…
          </div>
        ) : null}
        {error ? (
          <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}
        {storageError ? (
          <div className="rounded-md border border-warning bg-warning/10 p-3 text-sm leading-6 text-warning-foreground">
            {storageError}
          </div>
        ) : null}
        {isStale && !calculatedResult && !isLoading ? (
          <div className="rounded-md border border-warning bg-warning/10 p-3 text-sm leading-6 text-warning-foreground">
            ข้อมูลการใช้ไฟหรือการตั้งค่าหลังคามีการปรับเปลี่ยน
            ผลประเมินเดิมจึงล้าสมัยและไม่ถูกนำมาแสดง กรุณากดปุ่ม{" "}
            <strong>“เริ่มประเมิน Solar”</strong> เพื่อคำนวณใหม่
          </div>
        ) : null}
        {calculatedResult ? (
          <RuntimeMetrics
            analysis={calculatedResult.analysis}
            trace={calculatedResult.trace}
            snapshot={snapshot}
            hasBills={hasBills}
            systemRecommendation={systemRecommendation!}
          />
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={isLoading}
            onClick={() => void runAnalysis(snapshot)}
            variant={calculatedResult ? "outline" : "default"}
          >
            <RefreshCw className="h-4 w-4" />
            {isLoading
              ? "กำลังประเมิน..."
              : error
                ? "ลองคำนวณใหม่"
                : calculatedResult
                  ? "คำนวณใหม่"
                  : "เริ่มประเมิน Solar"}
          </Button>
          <Link
            className="inline-flex h-10 items-center rounded-md border border-border bg-card px-4 text-sm font-medium hover:bg-muted"
            href="/analysis/load-data/appliances"
          >
            แก้ไขข้อมูลการใช้ไฟ
          </Link>
          <Link
            className="inline-flex h-10 items-center rounded-md border border-border bg-card px-4 text-sm font-medium hover:bg-muted"
            href="/analysis/solar/config"
          >
            ปรับขนาดและหลังคาใหม่
          </Link>
        </div>
        <LocalBillResultContext
          enabled={Boolean(reportDraft)}
          moduleName="Solar"
          reportDraft={reportDraft}
        />
      </CardContent>
    </Card>
  );
}



function RuntimeMetrics({
  analysis,
  trace,
  snapshot,
  hasBills,
  systemRecommendation,
}: {
  analysis: SolarAnalysisResult;
  trace: Extract<SolarAnalyzeResponse, { ok: true }>["trace"];
  snapshot: LocalLoadProfileSnapshot;
  hasBills: boolean;
  systemRecommendation: SolarSystemRecommendation;
}) {
  const [showInsightModal, setShowInsightModal] = useState(false);
  const comparison = analysis.billComparison;
  const benefitBreakdown = getSolarBenefitBreakdown(comparison);
  const monthlyBillBefore = comparison.bestWithoutSolar.monthlyBillThb;
  const evaluatedSizeKwp =
    analysis.solarProfile.assumptionsSnapshot.systemSizeKwp;
  const recommendedOption =
    systemRecommendation.verdict !== "not_recommended"
      ? analysis.sizing.recommended
      : null;
  const displaySizeKwp = recommendedOption?.systemSizeKwp ?? evaluatedSizeKwp;
  const displayAnnualBillSavings = recommendedOption
    ? Math.max(0, recommendedOption.annualBillSavingsThb)
    : benefitBreakdown.billSavings;
  const displayMonthlySavings = displayAnnualBillSavings / 12;
  const displayMonthlyBillAfter = Math.max(
    0,
    monthlyBillBefore - displayMonthlySavings,
  );
  const displaySelfConsumptionPct =
    (recommendedOption?.selfConsumptionRatio ??
      analysis.selfConsumption.selfConsumptionRatio) * 100;
  const displayCapexThb =
    recommendedOption?.capexThb ?? analysis.financial.initialInvestmentThb;
  const displayPaybackYears = recommendedOption
    ? recommendedOption.simplePaybackYears
    : analysis.financial.simplePaybackYears;
  const displayDiffersFromEvaluated =
    recommendedOption !== null &&
    Math.abs(recommendedOption.systemSizeKwp - evaluatedSizeKwp) >= 0.05;
  const afterRatioPct =
    monthlyBillBefore > 0
      ? Math.min(
          100,
          Math.max(0, (displayMonthlyBillAfter / monthlyBillBefore) * 100),
        )
      : 100;

  const plainSummary =
    systemRecommendation.verdict === "not_recommended"
      ? `จากขนาดที่ตั้งไว้ ${formatNumber(evaluatedSizeKwp)} kWp บ้านคุณใช้ไฟช่วงกลางวันน้อย จึงใช้ไฟจากแผงเองได้เพียง ${formatNumber(displaySelfConsumptionPct)}% ลดค่าไฟได้ประมาณ ${formatNumber(displayMonthlySavings)} บาท/เดือน (${formatNumber(displayAnnualBillSavings)} บาท/ปี) ซึ่งยังไม่คุ้มกับงบลงทุน`
      : systemRecommendation.verdict === "recommend"
        ? `ขนาด ${formatNumber(displaySizeKwp)} kWp ช่วยลดค่าไฟได้ประมาณ ${formatNumber(displayMonthlySavings)} บาท/เดือน (${formatNumber(displayAnnualBillSavings)} บาท/ปี) ใช้ไฟจากแผงเอง ${formatNumber(displaySelfConsumptionPct)}% และคืนทุนราว ${systemRecommendation.combinedPaybackLabel}`
        : `จากขนาดแนะนำ ${formatNumber(displaySizeKwp)} kWp ลดค่าไฟได้ประมาณ ${formatNumber(displayMonthlySavings)} บาท/เดือน ใช้ไฟจากแผงเอง ${formatNumber(displaySelfConsumptionPct)}% ควรปรับขนาดระบบหรือเทียบกับมิเตอร์ TOU เพิ่มเติมก่อนตัดสินใจ`;

  const selfConsumptionCue =
    displaySelfConsumptionPct < 35
      ? "กลางวันใช้ไฟน้อย ไฟที่ผลิตได้ส่วนใหญ่เหลือทิ้ง"
      : displaySelfConsumptionPct < 60
        ? "ใช้ไฟกลางวันปานกลาง พอช่วยลดค่าไฟได้"
        : "ใช้ไฟกลางวันสูง ตรงช่วงแดด คุ้มค่าดี";

  const panelDisplay =
    systemRecommendation.panelCount === null
      ? "— (ยังไม่แนะนำติดตั้ง)"
      : systemRecommendation.estimatedRoofAreaSqm !== null
        ? `${systemRecommendation.panelCount.toLocaleString("th-TH")} แผง × ${formatNumber(systemRecommendation.panelWatt ?? 0)} W · พื้นที่ ~${formatNumber(systemRecommendation.estimatedRoofAreaSqm)} ตร.ม.`
        : `${systemRecommendation.panelCount.toLocaleString("th-TH")} แผง × ${formatNumber(systemRecommendation.panelWatt ?? 0)} W`;

  const recommendationTone =
    systemRecommendation.verdict === "recommend"
      ? "energy-panel-success border-success/40"
      : systemRecommendation.verdict === "not_recommended"
        ? "energy-panel-solar border-warning/45"
        : "energy-panel-load border-primary/30";
  return (
    <>
      <section
        className={`rounded-xl border p-5 shadow-float dark:shadow-none md:p-6 ${recommendationTone}`}
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              คำตอบ Solar สำหรับคุณ
            </p>
            <h3 className="mt-1 text-xl font-semibold text-card-foreground">
              {systemRecommendation.headline}
            </h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              {plainSummary}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge
              variant={
                systemRecommendation.verdict === "recommend"
                  ? "success"
                  : systemRecommendation.verdict === "not_recommended"
                    ? "warning"
                    : "outline"
              }
            >
              {systemRecommendation.verdictLabel}
            </Badge>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-orange-500/45 bg-orange-500/[0.04] p-3.5 dark:border-orange-400/50 dark:bg-gradient-to-br dark:from-[#261b14]/95 dark:to-[#101821]">
            <p className="text-xs font-medium text-muted-foreground">
              ค่าไฟต่อเดือน (ก่อน → หลัง)
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-card-foreground">
              {formatNumber(monthlyBillBefore)} →{" "}
              {formatNumber(displayMonthlyBillAfter)} บ./ด.
            </p>
            <p className="mt-1 text-xs leading-5 text-orange-700 dark:text-orange-300">
              ประหยัดประมาณ {formatNumber(displayMonthlySavings)} บาท/เดือน
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/45 bg-emerald-500/[0.04] p-3.5 dark:border-emerald-400/50 dark:bg-gradient-to-br dark:from-[#10241c]/95 dark:to-[#101821]">
            <p className="text-xs font-medium text-muted-foreground">
              สัดส่วนไฟ Solar ที่ใช้เอง
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-card-foreground">
              {formatNumber(displaySelfConsumptionPct)}%
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-500/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-green-400 to-lime-300 shadow-[0_0_10px_rgba(74,222,128,0.55)] transition-all"
                style={{
                  width: `${Math.min(100, Math.max(4, displaySelfConsumptionPct))}%`,
                }}
              />
            </div>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
              {selfConsumptionCue}
            </p>
          </div>
          <div className="rounded-xl border border-cyan-500/45 bg-cyan-500/[0.04] p-3.5 dark:border-cyan-400/50 dark:bg-gradient-to-br dark:from-[#0f222e]/95 dark:to-[#101821]">
            <p className="text-xs font-medium text-muted-foreground">
              ระยะคืนทุนโดยประมาณ
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-card-foreground">
              {systemRecommendation.combinedPaybackLabel}
            </p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              ประเมินที่ {formatNumber(displaySizeKwp)} kWp · งบตั้งต้น{" "}
              {formatNumber(displayCapexThb)} บ.
              {displayDiffersFromEvaluated
                ? ` (ขนาดที่ตั้งต้นไว้เดิม ${formatNumber(evaluatedSizeKwp)} kWp)`
                : ""}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <Info
            className="rounded-xl border border-cyan-500/30 bg-cyan-500/[0.03] p-2.5 dark:border-cyan-400/30 dark:bg-[#0e1724]"
            label="ระบบที่แนะนำ"
            value={systemRecommendation.systemTypeLabel}
          />
          <Info
            className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.03] p-2.5 dark:border-emerald-400/30 dark:bg-[#0e1724]"
            label="จำนวนแผงโดยประมาณ"
            value={panelDisplay}
          />
          <Info
            className="rounded-xl border border-violet-500/30 bg-violet-500/[0.03] p-2.5 dark:border-violet-400/30 dark:bg-[#0e1724]"
            label="Inverter โดยประมาณ"
            value={
              systemRecommendation.inverterSizeKw === null
                ? "— (ยังไม่แนะนำติดตั้ง)"
                : `${formatNumber(systemRecommendation.inverterSizeKw)} kW`
            }
          />
          <Info
            className="rounded-xl border border-amber-500/30 bg-amber-500/[0.03] p-2.5 dark:border-amber-400/30 dark:bg-[#0e1724]"
            label="งบติดตั้งเบื้องต้น"
            value={formatRecommendationBudget(systemRecommendation)}
          />
        </div>
        {systemRecommendation.systemType !== "not_recommended" ? (
          <SolarSystemFlow recommendation={systemRecommendation} />
        ) : null}
        <div className="mt-5 border-t border-border/70 pt-4">
          <p className="text-sm font-semibold">ทำไมระบบถึงสรุปแบบนี้</p>
          <ul className="mt-2 grid gap-1 text-sm leading-6 text-muted-foreground">
            {systemRecommendation.reasons.map((reason) => (
              <li key={reason}>• {reason}</li>
            ))}
          </ul>
        </div>
        <p className="mt-4 rounded-md bg-background/70 p-3 text-sm font-medium leading-6">
          ขั้นต่อไป: {systemRecommendation.nextAction}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 px-4 text-sm font-semibold text-slate-950 shadow-sm transition hover:brightness-105"
            onClick={() => setShowInsightModal(true)}
            type="button"
          >
            <Lightbulb aria-hidden="true" className="h-4 w-4" />
            สรุปผลแบบเข้าใจง่าย
          </button>
          <Link
            className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-background/80 px-4 text-sm font-semibold transition hover:bg-muted"
            href="#save-analysis-report"
          >
            บันทึกผล Solar
          </Link>
          {systemRecommendation.verdict === "not_recommended" ? (
            <Link
              className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              href="/analysis/scenarios"
            >
              เปรียบเทียบมิเตอร์ TOU แทน
            </Link>
          ) : null}
        </div>
      </section>
      <ResultInsightModal
        open={showInsightModal}
        onClose={() => setShowInsightModal(false)}
        title={
          systemRecommendation.verdict === "not_recommended"
            ? "ทำไมยังไม่แนะนำให้ติดตั้ง Solar จากข้อมูลชุดนี้?"
            : systemRecommendation.verdict === "recommend"
              ? "ทำไมระบบ Solar ขนาดนี้จึงคุ้มค่าสำหรับบ้านคุณ?"
              : "สรุปผลประเมิน Solar ของบ้านคุณ"
        }
        subtitle="สรุปเหตุผลหลัก 3 ข้อ พร้อมข้อเสนอแนะที่ช่วยให้คุ้มค่าขึ้น"
        card1={{
          variant: "solar",
          title:
            displaySelfConsumptionPct < 40
              ? `ใช้ไฟกลางวันน้อยเกินไป (${formatNumber(displaySelfConsumptionPct)}%)`
              : `ใช้ไฟกลางวันได้ตรงช่วงแดด (${formatNumber(displaySelfConsumptionPct)}%)`,
          donutPrimaryLabel: "กลางวัน",
          donutPrimaryPct: displaySelfConsumptionPct,
          donutSecondaryLabel: "ช่วงอื่น",
          donutSecondaryPct: Math.max(0, 100 - displaySelfConsumptionPct),
          donutPrimaryTone: displaySelfConsumptionPct < 40 ? "amber" : "emerald",
          description:
            displaySelfConsumptionPct < 40
              ? `แผงโซลาร์ผลิตไฟตอนกลางวัน แต่บ้านคุณใช้ไฟจากแผงเองเพียง ${formatNumber(displaySelfConsumptionPct)}% ไฟส่วนใหญ่จึงเหลือทิ้งเปล่า`
              : `บ้านคุณใช้ไฟช่วงกลางวันตรงกับเวลาที่แผงผลิตได้ดี (${formatNumber(displaySelfConsumptionPct)}%) ช่วยลดการซื้อไฟจากการไฟฟ้าได้มาก`,
        }}
        card2={{
          title:
            systemRecommendation.verdict === "not_recommended"
              ? "ระยะเวลาคืนทุนนานเกินไป"
              : "ความคุ้มค่าและระยะคืนทุน",
          highlight:
            displayPaybackYears !== null
              ? `คืนทุน ~${formatNumber(displayPaybackYears)} ปี`
              : "คืนทุน > 20 ปี",
          sublabel:
            systemRecommendation.verdict === "not_recommended"
              ? "(ไม่คุ้มในอายุโครงการ)"
              : `ประเมินที่ขนาด ${formatNumber(displaySizeKwp)} kWp`,
          barLeftLabel: `ลดค่าไฟ ${formatNumber(displayMonthlySavings)} บ./ด.`,
          barRightLabel: `งบลงทุน ${formatNumber(displayCapexThb)} บ.`,
          barTopPct:
            displayCapexThb > 0
              ? Math.min(
                  100,
                  Math.max(
                    12,
                    ((displayAnnualBillSavings * 10) / displayCapexThb) * 100,
                  ),
                )
              : 18,
          barBottomPct: 100,
          description: `ค่าไฟลดลงประมาณ ${formatNumber(displayMonthlySavings)} บาท/เดือน (${formatNumber(displayAnnualBillSavings)} บาท/ปี) เทียบกับค่าลงทุน ${formatNumber(displayCapexThb)} บาท`,
        }}
        card3={{
          title:
            systemRecommendation.verdict === "not_recommended"
              ? "วิธีแก้ไขเพื่อให้คุ้มค่ามากขึ้น"
              : "คำแนะนำก่อนติดตั้งจริง",
          tips:
            systemRecommendation.verdict === "not_recommended"
              ? [
                  "เพิ่มพฤติกรรมใช้ไฟช่วงกลางวันให้มากขึ้น",
                  "เปลี่ยนมาใช้เครื่องใช้ไฟฟ้าหนักช่วงแดดจัด (ซักผ้า, ชาร์จรถ, เปิดแอร์)",
                  "หรือลดขนาดระบบลงแล้วลองประเมินใหม่ / เทียบมิเตอร์ TOU",
                ]
              : [
                  "ตรวจพื้นที่หลังคาและเงาบังช่วง 09:00–15:00 น. ก่อนสรุปขนาด",
                  "ขอใบเสนอราคาเทียบ 2–3 เจ้าโดยใช้งบตั้งต้นนี้เป็นเกณฑ์",
                  "เปิดเครื่องใช้ไฟฟ้าหนักช่วงแดดจัดเพื่อเพิ่มสัดส่วนใช้ไฟเอง",
                ],
        }}
        nextSteps={
          systemRecommendation.verdict === "not_recommended"
            ? [
                { icon: "trend", label: "1. เพิ่มข้อมูลการใช้ไฟกลางวัน" },
                { icon: "search", label: "2. ตรวจสอบเงาบังหลังคา" },
                { icon: "scale", label: "3. ทดลองประเมินขนาดระบบที่เล็กลง" },
              ]
            : [
                { icon: "sun", label: "1. ตรวจสภาพและทิศหลังคาจริง" },
                { icon: "scale", label: "2. เทียบใบเสนอราคา 2–3 เจ้า" },
                { icon: "file", label: "3. บันทึกรายงานไว้ประกอบตัดสินใจ" },
              ]
        }
        primaryCta={{
          label:
            systemRecommendation.verdict === "not_recommended"
              ? "ปรับขนาดระบบใหม่"
              : "ดูรายละเอียดทั้งหมด",
          ...(systemRecommendation.verdict === "not_recommended"
            ? { href: "/analysis/solar/config" }
            : { onClick: () => setShowInsightModal(false) }),
        }}
      />
      <section className="rounded-md border border-border bg-background p-4 text-sm">
        <h3 className="font-semibold">
          เปรียบเทียบก่อนและหลังติดตั้ง Solar
          {displayDiffersFromEvaluated
            ? ` (ขนาดแนะนำ ${formatNumber(displaySizeKwp)} kWp)`
            : ""}
        </h3>
        <div className="mt-3 grid gap-2 rounded-lg border border-border/60 bg-muted/20 p-3">
          <div className="grid gap-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">ก่อนติดตั้ง</span>
              <span className="font-semibold">
                {formatNumber(monthlyBillBefore)} บาท/เดือน
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full w-full rounded-full bg-muted-foreground/50" />
            </div>
          </div>
          <div className="grid gap-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">หลังติดตั้ง</span>
              <span className="font-semibold text-primary">
                {formatNumber(displayMonthlyBillAfter)} บาท/เดือน
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${Math.max(4, afterRatioPct)}%` }}
              />
            </div>
          </div>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <Info
            label="ค่าไฟก่อนติดตั้ง"
            value={`${formatNumber(monthlyBillBefore)} บาท/เดือน`}
          />
          <Info
            label="ค่าไฟหลังติดตั้ง"
            value={`${formatNumber(displayMonthlyBillAfter)} บาท/เดือน`}
          />
          <Info
            label="ประหยัดค่าไฟรายปี"
            value={`${formatNumber(displayAnnualBillSavings)} บาท/ปี`}
          />
          <Info
            label="รายได้จากการส่งออกไฟรายปี"
            value={`${formatNumber(recommendedOption ? recommendedOption.annualExportRevenueThb : benefitBreakdown.exportRevenue)} บาท/ปี`}
          />
        </div>
      </section>
      {analysis.sizing.options.length > 0 ? (
        <SizingTable analysis={analysis} />
      ) : null}
      <details className="group rounded-md border border-border bg-background text-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
          <span>ดูตัวเลขและที่มาข้อมูลเพิ่มเติม</span>
          <span className="text-xs text-muted-foreground group-open:hidden">
            เปิดรายละเอียด
          </span>
          <span className="hidden text-xs text-muted-foreground group-open:inline">
            ซ่อนรายละเอียด
          </span>
        </summary>
        <div className="grid gap-4 border-t border-border p-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            <Metric
              label="ใช้ไฟโดยประมาณ"
              value={`${formatNumber(comparison.bestWithoutSolar.monthlyEnergyKwh)} kWh/เดือน`}
            />
            <Metric
              label="ค่าไฟหลัง Solar"
              value={`${formatNumber(comparison.bestWithSolar.monthlyBillThb)} บาท/เดือน`}
            />
            <Metric
              label="ขนาดที่กำลังประเมิน"
              value={`${formatNumber(analysis.solarProfile.assumptionsSnapshot.systemSizeKwp)} kWp`}
            />
            <Metric
              label="ประหยัดรวมค่าขายไฟ"
              value={`${formatNumber(comparison.netAnnualBenefit / 12)} บาท/เดือน`}
            />
            <Metric
              label="ลดไฟจากโครงข่าย"
              value={`${formatNumber(analysis.selfConsumption.selfSufficiencyRatio * 100)}%`}
            />
            <Metric
              label="เงินลงทุนโดยประมาณ"
              value={`${formatNumber(analysis.financial.initialInvestmentThb)} บาท`}
            />
            <Metric
              label="ระยะคืนทุน"
              value={
                analysis.financial.simplePaybackYears
                  ? `${formatNumber(analysis.financial.simplePaybackYears)} ปี`
                  : "ยังไม่คืนทุนภายใน 20 ปี"
              }
            />
            <Metric
              label="Solar ที่ใช้เอง"
              value={`${formatNumber(analysis.selfConsumption.selfConsumptionRatio * 100)}%`}
            />
            <Metric
              label="ช่วงข้อมูลที่ใช้"
              value={`${trace.inputIntervalCount.toLocaleString("th-TH")} ช่วง`}
            />
          </div>
          <div>
            <h3 className="font-semibold">ที่มาข้อมูลและการตั้งค่าที่ใช้</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              <Info
                label="ข้อมูลการใช้ไฟ"
                value={`${snapshot.sourceName} (${snapshot.canonicalProfile?.quality.level === "measured" ? "ข้อมูลวัดจริง" : snapshot.canonicalProfile?.quality.level === "modeled" ? "รูปแบบจำลอง" : "ค่าประมาณ"})`}
              />
              <Info
                label="ข้อมูลจากบิล"
                value={
                  hasBills ? "ใช้เพื่อปรับสัดส่วนรายเดือน" : "ยังไม่มีข้อมูลบิล"
                }
              />
              <Info
                label="อัตราค่าไฟ"
                value={`${trace.authority} · วันที่อ้างอิง ${trace.billDate}`}
              />
              <Info
                label="ข้อมูลแสงอาทิตย์"
                value={`${solarSourceLabel(analysis.solarProfile.source.authority)} · ${sourceStatus(analysis.solarProfile.source.status)}${analysis.solarProfile.source.verifiedAt ? ` · ตรวจสอบ ${analysis.solarProfile.source.verifiedAt}` : ""}`}
              />
            </div>
          </div>
          <div className="rounded-md border border-border bg-muted/30 p-3 text-xs leading-5 text-muted-foreground">
            คำนวณเมื่อ {formatDate(trace.calculatedAt)} · เขตเวลา{" "}
            {trace.timezone} · Engine {trace.calculationEngineVersion} · Tariff{" "}
            {trace.tariffVersionIds.join(", ")} · Ft{" "}
            {trace.ftVersionIds.join(", ")}
          </div>
        </div>
      </details>
    </>
  );
}

function SolarSystemFlow({
  recommendation,
}: {
  recommendation: SolarSystemRecommendation;
}) {
  const nodes = [
    {
      label: "แผง Solar",
      value: `${recommendation.panelCount?.toLocaleString("th-TH") ?? "—"} แผง · ${formatNumber(recommendation.systemSizeKwp ?? 0)} kWp`,
    },
    {
      label: "Inverter",
      value: `${formatNumber(recommendation.inverterSizeKw ?? 0)} kW`,
    },
    { label: "โหลดภายใน", value: "ใช้ไฟ Solar ก่อน" },
    { label: "โครงข่ายไฟฟ้า", value: "รับหรือส่งไฟส่วนเกิน" },
  ];

  return (
    <div
      aria-label="ภาพการทำงานของระบบ Solar ที่แนะนำ"
      className="mt-5 rounded-2xl border border-cyan-500/20 bg-background/75 p-4 dark:border-cyan-400/20 dark:bg-[#0d1522]/90"
    >
      <p className="text-sm font-semibold">
        ภาพรวมระบบ {recommendation.systemTypeLabel.split(" — ")[0]}
      </p>
      <div className="mt-3 grid gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] md:items-stretch">
        {nodes.map((node, index) => {
          const nodeTheme = [
            {
              card: "border-amber-500/35 bg-amber-500/[0.06] dark:border-amber-400/35 dark:bg-[#1f1916]",
              badge: "bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950",
            },
            {
              card: "border-cyan-500/35 bg-cyan-500/[0.06] dark:border-cyan-400/35 dark:bg-[#10202e]",
              badge: "bg-gradient-to-br from-cyan-400 to-sky-500 text-slate-950",
            },
            {
              card: "border-emerald-500/35 bg-emerald-500/[0.06] dark:border-emerald-400/35 dark:bg-[#10241d]",
              badge: "bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950",
            },
            {
              card: "border-violet-500/35 bg-violet-500/[0.06] dark:border-violet-400/35 dark:bg-[#19162b]",
              badge: "bg-gradient-to-br from-violet-400 to-indigo-500 text-white",
            },
          ][index % 4]!;
          return (
            <div className="contents" key={node.label}>
              <div className={`rounded-xl border p-3 text-center ${nodeTheme.card}`}>
                <span
                  className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-bold shadow-sm ${nodeTheme.badge}`}
                >
                  {index + 1}
                </span>
                <p className="mt-2 text-sm font-semibold">{node.label}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {node.value}
                </p>
              </div>
              {index < nodes.length - 1 ? (
                <ArrowRight
                  aria-hidden="true"
                  className="mx-auto h-4 w-4 rotate-90 self-center text-cyan-400 md:rotate-0"
                />
              ) : null}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        ระบบ On-grid จะหยุดจ่ายไฟเมื่อไฟดับเพื่อความปลอดภัย
        ผลประเมินนี้จึงเน้นการลดค่าไฟและระยะคืนทุนจาก Solar
      </p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-card p-4 dark:border-white/10">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 text-sm font-semibold tabular-nums text-card-foreground">{value}</p>
    </div>
  );
}
function Info({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium tabular-nums text-card-foreground">{value}</p>
    </div>
  );
}
function formatNumber(value: number) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(
    value,
  );
}
function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "ไม่ทราบ"
    : date.toLocaleString("th-TH-u-ca-gregory", {
        dateStyle: "medium",
        timeStyle: "short",
      });
}
function getSolarDataStatus(
  snapshot: LocalLoadProfileSnapshot,
  hasBills: boolean,
) {
  if (
    snapshot.isSample ||
    snapshot.canonicalProfile?.source.kind === "demo" ||
    snapshot.sourceName.includes("ตัวอย่าง")
  )
    return { label: "ข้อมูลตัวอย่าง", warning: true };
  if (snapshot.canonicalProfile?.quality.level === "measured")
    return { label: "ข้อมูลจริงจาก Load Profile", warning: false };
  if (hasBills) return { label: "ข้อมูลประมาณการจากบิล", warning: true };
  return { label: "ข้อมูลยังไม่เพียงพอ", warning: true };
}
function readSavedBills(projectId?: string) {
  const workspace = readStoredBillWorkspace();
  if (
    workspace?.mode !== "user" ||
    !storedBillWorkspaceMatchesProject(workspace, projectId)
  )
    return [];
  return workspace.rows
    .map((row) => ({ month: row.month, billThb: Number(row.totalCostThb) }))
    .filter(
      (row): row is { month: string; billThb: number } =>
        /^\d{4}-(0[1-9]|1[0-2])$/.test(row.month) &&
        Number.isFinite(row.billThb) &&
        row.billThb > 0,
    )
    .slice(0, 12);
}
function readSavedBillInputs(projectId?: string) {
  const workspace = readStoredBillWorkspace();
  if (
    workspace?.mode !== "user" ||
    !storedBillWorkspaceMatchesProject(workspace, projectId)
  )
    return [];
  return workspace.rows
    .map((row) => ({
      month: row.month,
      energyKwh: Number(row.energyKwh),
      totalCostThb: Number(row.totalCostThb),
      authority: row.authority,
      meterMode: row.meterMode,
    }))
    .filter(
      (row) =>
        /^\d{4}-(0[1-9]|1[0-2])$/.test(row.month) &&
        Number.isFinite(row.energyKwh) &&
        row.energyKwh >= 0 &&
        Number.isFinite(row.totalCostThb) &&
        row.totalCostThb >= 0,
    )
    .slice(0, 12);
}
function readSavedBillAuthority(projectId?: string): "PEA" | "MEA" | undefined {
  const workspace = readStoredBillWorkspace();
  if (
    workspace?.mode !== "user" ||
    !storedBillWorkspaceMatchesProject(workspace, projectId)
  )
    return undefined;
  const authorities = workspace.rows.map((row) => row.authority);
  return authorities.length > 0 &&
    authorities.every((authority) => authority === authorities[0])
    ? authorities[0]
    : undefined;
}

function sourceStatus(status: "demo" | "draft" | "verified" | "published") {
  return status === "published" || status === "verified"
    ? "ข้อมูลอ้างอิง"
    : status === "draft"
      ? "ข้อมูลรอตรวจสอบ"
      : "ค่ามาตรฐานสำหรับประมาณการ";
}

function solarSourceLabel(authority: string) {
  return authority.toLowerCase().includes("demo")
    ? "ข้อมูลแสงอาทิตย์มาตรฐานของระบบ"
    : authority;
}

function solarWarningCopy(warning: string) {
  if (warning.includes("PVGIS site data was unavailable"))
    return "ไม่สามารถใช้ข้อมูลแสงอาทิตย์ตามตำแหน่งที่ระบุได้ จึงใช้ค่าประมาณแสงอาทิตย์มาตรฐานแทน";
  if (warning.includes("Solar yield is using"))
    return "ขณะนี้ใช้ค่าประมาณแสงอาทิตย์มาตรฐาน ความแม่นยำจะเพิ่มขึ้นเมื่อระบุตำแหน่งติดตั้ง";
  if (warning.includes("Factory/large-building tariffs"))
    return "อัตราค่าไฟสำหรับโรงงานหรืออาคารขนาดใหญ่ยังไม่รองรับ ผลนี้จึงใช้อัตราธุรกิจขนาดเล็กเป็นค่าประมาณ";
  return warning;
}

function buildSolarRuntimeReportDraft(
  analysis: SolarAnalysisResult,
  trace: Extract<SolarAnalyzeResponse, { ok: true }>["trace"],
  snapshot: LocalLoadProfileSnapshot,
  systemRecommendation: SolarSystemRecommendation,
): LocalAnalysisReportDraft {
  const comparison = analysis.billComparison;
  const benefitBreakdown = getSolarBenefitBreakdown(comparison);
  const enteredRoofAreaSqm =
    analysis.solarProfile.assumptionsSnapshot.roofAreaSqm ?? 0;
  const hasEnteredRoofArea =
    Number.isFinite(enteredRoofAreaSqm) && enteredRoofAreaSqm > 0;
  const roofAzimuth =
    analysis.solarProfile.assumptionsSnapshot.roofAzimuth ?? 180;
  const roofTilt = analysis.solarProfile.assumptionsSnapshot.roofTilt ?? 12;
  return {
    module: "solar",
    moduleLabel: "Solar",
    title: "รายงานประเมินโซลาร์เซลล์",
    summary: `${systemRecommendation.headline} ประเมินจาก ${snapshot.sourceName}`,
    metrics: [
      {
        label: "คำแนะนำ",
        value: systemRecommendation.verdictLabel,
      },
      {
        label: "ประเภทระบบ",
        value: systemRecommendation.systemTypeLabel,
      },
      {
        label: "ขนาดระบบที่แนะนำ",
        value:
          systemRecommendation.systemSizeKwp === null
            ? "ยังไม่แนะนำขนาด"
            : `${formatNumber(systemRecommendation.systemSizeKwp)} kWp · ${systemRecommendation.panelCount} แผง · Inverter ${formatNumber(systemRecommendation.inverterSizeKw ?? 0)} kW`,
      },
      {
        label: "พื้นที่หลังคาโดยประมาณ",
        value:
          systemRecommendation.estimatedRoofAreaSqm !== null
            ? `~${formatNumber(systemRecommendation.estimatedRoofAreaSqm)} ตร.ม.`
            : hasEnteredRoofArea
              ? `${formatNumber(enteredRoofAreaSqm)} ตร.ม. (พื้นที่หลังคาที่ระบุ)`
              : "—",
      },
      {
        label: "งบติดตั้งเบื้องต้น",
        value: formatRecommendationBudget(systemRecommendation),
      },
      {
        label: "ประหยัดค่าไฟรายปี",
        value: `${formatNumber(benefitBreakdown.billSavings)} บาท/ปี`,
      },
      {
        label: "ค่าไฟก่อนติดตั้ง",
        value: `${formatNumber(comparison.bestWithoutSolar.monthlyBillThb)} บาท/เดือน`,
      },
      {
        label: "ค่าไฟหลังติดตั้ง",
        value: `${formatNumber(comparison.bestWithSolar.monthlyBillThb)} บาท/เดือน`,
      },
      {
        label: "ประหยัดรวมค่าขายไฟ",
        value: `${formatNumber(comparison.netAnnualBenefit)} บาท/ปี`,
      },
      {
        label: "ระยะเวลาคืนทุน",
        value: systemRecommendation.combinedPaybackLabel,
      },
    ],
    assumptions: [
      { label: "ข้อมูลการใช้ไฟ", value: snapshot.sourceName },
      {
        label: "จำนวนช่วงข้อมูล",
        value: trace.inputIntervalCount.toLocaleString("th-TH"),
      },
      {
        label: "ขนาดระบบ",
        value: `${formatNumber(analysis.solarProfile.assumptionsSnapshot.systemSizeKwp)} kWp`,
      },
      ...(hasEnteredRoofArea
        ? [
            {
              label: "พื้นที่หลังคาที่ระบุ",
              value: `${formatNumber(enteredRoofAreaSqm)} ตร.ม.`,
            },
          ]
        : []),
      {
        label: "ทิศและมุมเอียงหลังคา",
        value: `${directionLabelTh(roofAzimuth)} (${roofAzimuth}° · เอียง ${roofTilt}°)`,
      },
      { label: "การไฟฟ้า", value: trace.authority },
    ],
    resultRows: [
      {
        monthlyBillBeforeThb: roundReportNumber(
          comparison.bestWithoutSolar.monthlyBillThb,
        ),
        monthlyBillAfterThb: roundReportNumber(
          comparison.bestWithSolar.monthlyBillThb,
        ),
        annualBillSavingsThb: roundReportNumber(benefitBreakdown.billSavings),
        annualBenefitThb: roundReportNumber(comparison.netAnnualBenefit),
        systemSizeKwp: roundReportNumber(
          analysis.solarProfile.assumptionsSnapshot.systemSizeKwp,
        ),
        roofAreaSqm:
          systemRecommendation.estimatedRoofAreaSqm ??
          (hasEnteredRoofArea ? roundReportNumber(enteredRoofAreaSqm) : null),
      },
    ],
    recommendations: [
      {
        title: systemRecommendation.headline,
        description: systemRecommendation.reasons.join(" "),
        nextAction: systemRecommendation.nextAction,
      },
      ...analysis.recommendations.map((item) => ({
        title: item.title,
        description: item.explanation,
        nextAction: item.nextAction,
      })),
    ],
    limitations: systemRecommendation.limitations
      .filter((item) => !item.includes("คะแนนความน่าเชื่อถือ"))
      .map((limitation) => ({
        title: "ข้อจำกัดของผลประเมิน",
        description: limitation,
      })),
    references: [
      {
        label: "อัตราค่าไฟอ้างอิง",
        value: `${trace.authority} · วันที่ ${trace.billDate}`,
      },
    ],
  };
}

function roundReportNumber(value: number) {
  return Number(value.toFixed(2));
}

function formatRecommendationBudget(recommendation: SolarSystemRecommendation) {
  if (
    recommendation.budgetLowThb === null ||
    recommendation.budgetHighThb === null
  )
    return "ยังไม่แนะนำให้ออกงบลงทุน";
  return `${formatNumber(recommendation.budgetLowThb)}–${formatNumber(recommendation.budgetHighThb)} บาท`;
}
