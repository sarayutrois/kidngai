"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  estimateThaiTurnkeyCapexThb,
  type SolarAnalysisResult,
} from "@thai-energy-planner/calculation-engine";
import {
  AlertTriangle,
  BarChart3,
  Calculator,
  CircleDollarSign,
  Info,
  Settings,
  SunMedium,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SolarAnalysisChartPanel } from "@/components/solar-analysis-chart-panel";
import { SolarRoofMapPicker } from "@/components/solar-roof-map-picker";
import {
  getSolarAssumptionDraft,
  solarProfileOptions,
  type SolarAssumptionSettings,
} from "@/lib/solar-assumptions";
import {
  clearStoredSolarAssumptions,
  persistSolarAssumptions,
  readStoredSolarAssumptions,
} from "@/lib/local-solar-analysis";
import {
  formatApproximateMoneyRange,
  solarReadinessCopy,
} from "@/lib/solar-readiness-copy";
import { PageHeader } from "@/components/ui/page-layout";
import { DecisionStory } from "@/components/decision-story";
import { BadgeCheck } from "lucide-react";
import {
  activeProjectChangedEvent,
  readActiveProject,
} from "@/lib/active-project";
import {
  localLoadProfileMatchesProject,
  readLocalLoadProfileSnapshot,
} from "@/lib/local-load-profile";

type SavedBillContext = {
  audience?: string | undefined;
  source?: string | undefined;
};

const tabs = [
  {
    key: "config",
    href: "/analysis/solar/config",
    label: "1. ตั้งค่าหลังคาและระบบ",
  },
  {
    key: "overview",
    href: "/analysis/solar",
    label: "2. ประเมิน Solar",
  },
];

export function SolarPageShell({
  active,
  children,
}: {
  active: string;
  children: ReactNode;
}) {
  return (
    <main className="energy-workspace-bg min-h-screen">
      <section className="mx-auto w-full max-w-[90rem] px-4 py-8 md:px-6 lg:px-8 lg:py-10">
        <PageHeader
          eyebrow={<Badge>ประเมินโซลาร์เซลล์</Badge>}
          title="จำลองการติดตั้งโซลาร์เซลล์บนหลังคา"
          description="ประเมินสัดส่วนไฟ Solar ที่ใช้เอง ระยะเวลาคืนทุน และขนาดระบบที่เหมาะสมกับรูปแบบการใช้ไฟของคุณ"
        />
        <div className="mt-4 rounded-2xl border border-cyan-500/25 bg-card p-4 shadow-panel dark:border-cyan-400/22 dark:bg-gradient-to-r dark:from-[#121e2b] dark:to-[#0f1724] dark:shadow-[0_14px_34px_rgba(0,0,0,0.4)]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-600 dark:text-cyan-300">
                ขั้นตอนการประเมิน Solar
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {active === "config"
                  ? "ขั้นที่ 1: ปักหมุดหลังคา กำหนดขนาดระบบ งบลงทุน และตั้งค่าเพิ่มเติม แล้วกดบันทึกเพื่อไปประเมิน Solar ในขั้นที่ 2"
                  : "ขั้นที่ 2: ตรวจข้อมูลการใช้ไฟแล้วกดเริ่มประเมิน Solar · หากต้องการปรับขนาด kWp พื้นที่หลังคา หรืองบลงทุน กลับไปที่ 1. ตั้งค่าหลังคาและระบบ"}
              </p>
            </div>
            <nav
              aria-label="ขั้นตอนการประเมิน Solar"
              className="flex flex-wrap gap-2"
            >
              {tabs.map((tab) => (
                <a
                  key={tab.href}
                  href={tab.href}
                  aria-current={active === tab.key ? "step" : undefined}
                  className={`inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-medium transition ${
                    active === tab.key
                      ? tab.key === "config"
                        ? "border-cyan-400/60 bg-gradient-to-r from-cyan-500 to-sky-500 font-semibold text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.28)]"
                        : "border-amber-400/60 bg-gradient-to-r from-amber-500 to-orange-500 font-semibold text-slate-950 shadow-[0_0_16px_rgba(249,115,22,0.28)]"
                      : "border-border bg-background/80 text-muted-foreground hover:bg-muted hover:text-foreground dark:border-white/10 dark:bg-[#0d1623]"
                  }`}
                >
                  {tab.label}
                </a>
              ))}
            </nav>
          </div>
        </div>
        <div className="mt-6 grid gap-6">{children}</div>
      </section>
    </main>
  );
}

export function SolarControls({
  settings,
  action,
  preferInitialSettings = false,
  savedBillContext,
  submitLabel = "คำนวณผลใหม่",
  showSizingLink = true,
}: {
  settings: SolarAssumptionSettings;
  action: string;
  preferInitialSettings?: boolean;
  savedBillContext?: SavedBillContext | undefined;
  submitLabel?: string;
  showSizingLink?: boolean;
}) {
  const [formSettings, setFormSettings] = useState(settings);
  const [resetRevision, setResetRevision] = useState(0);
  const [province, setProvince] = useState(settings.province);
  const [latitude, setLatitude] = useState<number | undefined>(
    settings.latitude,
  );
  const [longitude, setLongitude] = useState<number | undefined>(
    settings.longitude,
  );
  const [roofAzimuth, setRoofAzimuth] = useState(settings.roofAzimuth);
  const [roofTilt, setRoofTilt] = useState(settings.roofTilt);
  const [roofAreaSqm, setRoofAreaSqm] = useState(settings.roofAreaSqm);
  const [systemSizeKwp, setSystemSizeKwp] = useState(settings.systemSizeKwp);
  const [capexThb, setCapexThb] = useState(settings.capexThb);
  const [shadingLossPercent, setShadingLossPercent] = useState(
    settings.shadingLossPercent,
  );
  const [exportEnabled, setExportEnabled] = useState(settings.exportEnabled);
  const [exportRateThbPerKwh, setExportRateThbPerKwh] = useState(
    settings.exportRateThbPerKwh,
  );
  const [phaseMode, setPhaseMode] = useState<"1phase" | "3phase">(
    settings.systemSizeKwp > 5 ? "3phase" : "1phase",
  );
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(
    undefined,
  );
  const [hasLoadProfile, setHasLoadProfile] = useState(true);

  const syncLocalControls = (next: SolarAssumptionSettings) => {
    setFormSettings(next);
    setProvince(next.province);
    setLatitude(next.latitude);
    setLongitude(next.longitude);
    setRoofAzimuth(next.roofAzimuth);
    setRoofTilt(next.roofTilt);
    setRoofAreaSqm(next.roofAreaSqm);
    setSystemSizeKwp(next.systemSizeKwp);
    setCapexThb(next.capexThb);
    setShadingLossPercent(next.shadingLossPercent);
    setExportEnabled(next.exportEnabled);
    setExportRateThbPerKwh(next.exportRateThbPerKwh);
    setPhaseMode(next.systemSizeKwp > 5 ? "3phase" : "1phase");
  };

  useEffect(() => {
    const restoreProjectSettings = () => {
      const project = readActiveProject(window.localStorage);
      setActiveProjectId(project?.id);
      const snapshot = readLocalLoadProfileSnapshot();
      setHasLoadProfile(
        Boolean(
          localLoadProfileMatchesProject(snapshot, project?.id) &&
            snapshot?.canonicalProfile,
        ),
      );
      if (preferInitialSettings) {
        syncLocalControls(settings);
        setIsHydrated(true);
        return;
      }
      const stored = readStoredSolarAssumptions(
        window.localStorage,
        project?.id,
      );
      syncLocalControls(stored ?? settings);
      setStorageError(null);
      setIsHydrated(true);
    };
    restoreProjectSettings();
    window.addEventListener(activeProjectChangedEvent, restoreProjectSettings);
    return () =>
      window.removeEventListener(
        activeProjectChangedEvent,
        restoreProjectSettings,
      );
  }, [preferInitialSettings, settings]);

  function submitAssumptions(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const params = Object.fromEntries(
      Array.from(formData.entries()).flatMap(([key, value]) =>
        typeof value === "string" ? [[key, value]] : [],
      ),
    );
    const nextSettings = getSolarAssumptionDraft(params).settings;
    if (
      !persistSolarAssumptions(
        window.localStorage,
        nextSettings,
        activeProjectId,
      )
    ) {
      setStorageError(
        "บันทึกสมมติฐานในอุปกรณ์นี้ไม่ได้ กรุณาตรวจพื้นที่จัดเก็บหรือการตั้งค่าความเป็นส่วนตัวแล้วลองใหม่",
      );
      return;
    }
    const destination = new URL(action, window.location.origin);
    if (formData.get("source") === "bills") {
      destination.searchParams.set("source", "bills");
      const audience = formData.get("audience");
      if (typeof audience === "string" && audience)
        destination.searchParams.set("audience", audience);
    }
    window.location.assign(`${destination.pathname}${destination.search}`);
  }

  function restoreSystemDefaults() {
    clearStoredSolarAssumptions(window.localStorage, activeProjectId);
    const defaults = getSolarAssumptionDraft({}).settings;
    syncLocalControls(defaults);
    setResetRevision((r) => r + 1);
    setStorageError(null);
  }

  const suggestedMarketCapex = estimateThaiTurnkeyCapexThb(systemSizeKwp);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-600 ring-1 ring-cyan-400/35 dark:bg-cyan-400/15 dark:text-cyan-300">
            <Settings aria-hidden="true" className="h-4 w-4" />
          </span>
          ตั้งค่าหลังคาและระบบโซลาร์
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isHydrated && !hasLoadProfile ? (
          <div className="mb-4 rounded-xl border border-warning bg-warning/10 p-4 text-sm leading-6">
            <p className="flex items-center gap-2 font-semibold text-foreground">
              <AlertTriangle
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-warning"
              />
              ยังไม่ได้กรอกข้อมูลการใช้ไฟ (Load Profile)
            </p>
            <p className="mt-1 text-muted-foreground">
              หน้านี้ใช้สำหรับปรับขนาดระบบและสมมติฐาน Solar เท่านั้น
              คุณยังต้องเพิ่มข้อมูลการใช้ไฟจากเครื่องใช้ไฟฟ้าหรือไฟล์มิเตอร์ก่อน
              ระบบจึงจะคำนวณผลประเมิน Solar ได้
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                className="inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                href="/analysis/load-data/appliances?next=solar"
              >
                ไปสร้างจากเครื่องใช้ไฟฟ้า
              </a>
            </div>
          </div>
        ) : null}
        <div className="mb-4 flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={restoreSystemDefaults}
          >
            คืนค่าแนะนำของระบบ
          </Button>
        </div>
        {storageError ? (
          <div className="mb-4 rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
            {storageError}
          </div>
        ) : null}
        {formSettings.validationMessages.length > 0 ? (
          <div className="mb-4 rounded-md border border-destructive bg-destructive/10 p-3 text-sm leading-6 text-destructive">
            {formSettings.validationMessages.map((message) => (
              <p key={message}>{message}</p>
            ))}
          </div>
        ) : null}
        <form
          key={resetRevision}
          onSubmit={submitAssumptions}
          className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4"
        >
          <SavedBillHiddenInputs context={savedBillContext} />
          <input name="province" type="hidden" value={province} />
          {latitude !== undefined ? (
            <input name="latitude" type="hidden" value={String(latitude)} />
          ) : null}
          {longitude !== undefined ? (
            <input name="longitude" type="hidden" value={String(longitude)} />
          ) : null}
          <input name="roofAzimuth" type="hidden" value={String(roofAzimuth)} />
          <input name="roofTilt" type="hidden" value={String(roofTilt)} />
          <input name="backupRequirement" type="hidden" value="none" />

          <div className="col-span-full">
            <SolarRoofMapPicker
              province={province}
              latitude={latitude}
              longitude={longitude}
              roofAzimuth={roofAzimuth}
              roofTilt={roofTilt}
              roofAreaSqm={roofAreaSqm}
              onProvinceChange={setProvince}
              onCoordsChange={(lat, lon) => {
                setLatitude(lat);
                setLongitude(lon);
              }}
              onRoofAzimuthChange={setRoofAzimuth}
              onRoofTiltChange={setRoofTilt}
              onRoofAreaChange={setRoofAreaSqm}
              onApplyRecommendedSize={(kwp) => {
                const clamped =
                  phaseMode === "1phase" ? Math.min(5, kwp) : kwp;
                setSystemSizeKwp(clamped);
                setCapexThb(estimateThaiTurnkeyCapexThb(clamped));
              }}
            />
          </div>

          <div className="col-span-full grid gap-4 lg:grid-cols-2">
            <div className="grid items-start gap-4 rounded-2xl border border-cyan-500/35 bg-cyan-500/[0.03] p-4 sm:grid-cols-2 dark:border-cyan-400/35 dark:bg-gradient-to-br dark:from-[#0f212e]/90 dark:to-[#0d1520]">
              <p className="col-span-full text-xs font-semibold uppercase tracking-[0.1em] text-cyan-700 dark:text-cyan-300">
                ข้อมูลบ้านและการเชื่อมต่อการไฟฟ้า
              </p>
              <Field label="รูปแบบการใช้ไฟในบ้าน">
                <select
                  name="profile"
                  defaultValue={
                    formSettings.profile === "daytime_shop"
                      ? "daytime_home"
                      : formSettings.profile
                  }
                  className={inputClassName}
                >
                  {solarProfileOptions
                    .filter((option) => option.value !== "daytime_shop")
                    .map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="มิเตอร์ปัจจุบัน">
                <select
                  name="baseline"
                  defaultValue={formSettings.baseline}
                  className={inputClassName}
                >
                  <option value="normal">มิเตอร์ปกติ (Normal)</option>
                  <option value="tou">มิเตอร์ TOU</option>
                </select>
              </Field>
              <Field label="ระบบไฟฟ้าบ้าน">
                <select
                  value={phaseMode}
                  onChange={(e) => {
                    const next = e.target.value as "1phase" | "3phase";
                    setPhaseMode(next);
                    if (next === "1phase" && systemSizeKwp > 5) {
                      setSystemSizeKwp(5);
                      setCapexThb(estimateThaiTurnkeyCapexThb(5));
                    }
                  }}
                  className={inputClassName}
                >
                  <option value="1phase">1 เฟส (ไม่เกิน 5 kW)</option>
                  <option value="3phase">3 เฟส (5–15+ kW)</option>
                </select>
              </Field>
              <Field label="โหมดเชื่อมต่อการไฟฟ้า">
                <select
                  value={exportEnabled ? "sell_back" : "zero_export"}
                  onChange={(e) => {
                    const sell = e.target.value === "sell_back";
                    setExportEnabled(sell);
                    setExportRateThbPerKwh(sell ? 2.2 : 0);
                  }}
                  className={inputClassName}
                >
                  <option value="zero_export">กันย้อน (Zero Export)</option>
                  <option value="sell_back">ขายไฟคืน (2.20 บ./หน่วย)</option>
                </select>
              </Field>
              <input name="modelMode" type="hidden" value={formSettings.modelMode} />
            </div>

            <div className="grid items-start gap-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.03] p-4 sm:grid-cols-2 dark:border-emerald-400/35 dark:bg-gradient-to-br dark:from-[#0f241d]/90 dark:to-[#0d1520]">
              <p className="col-span-full text-xs font-semibold uppercase tracking-[0.1em] text-emerald-700 dark:text-emerald-300">
                ขนาดแผง งบลงทุน และเงาบัง
              </p>
              <Field label="ขนาดระบบ Solar (kWp)">
                <input
                  name="systemSizeKwp"
                  type="number"
                  min="0.5"
                  max={phaseMode === "1phase" ? "5" : "100"}
                  step="0.5"
                  value={systemSizeKwp}
                  onChange={(e) => setSystemSizeKwp(Number(e.target.value) || 1)}
                  className={inputClassName}
                />
              </Field>
              <Field label="พื้นที่หลังคา (ตร.ม.)">
                <input
                  name="roofAreaSqm"
                  type="number"
                  min="0"
                  step="1"
                  value={roofAreaSqm}
                  onChange={(e) => setRoofAreaSqm(Number(e.target.value) || 0)}
                  className={inputClassName}
                />
              </Field>
              <Field label="เงินลงทุนเริ่มต้น (บาท)">
                <div className="grid gap-1.5">
                  <input
                    name="capexThb"
                    type="number"
                    min="0"
                    step="1000"
                    value={capexThb}
                    onChange={(e) => setCapexThb(Number(e.target.value) || 0)}
                    className={inputClassName}
                  />
                  <button
                    type="button"
                    onClick={() => setCapexThb(suggestedMarketCapex)}
                    className="w-fit text-left text-[11px] font-medium text-emerald-600 hover:underline dark:text-emerald-300"
                  >
                    ใช้ราคาตลาดแนะนำ (~{suggestedMarketCapex.toLocaleString("th-TH")} บ.)
                  </button>
                </div>
              </Field>
              <Field label="เงาบังรอบหลังคา">
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      {
                        label: "โล่ง",
                        value: 0,
                        activeClass:
                          "border-emerald-400 bg-emerald-500/20 text-emerald-800 ring-1 ring-emerald-400/40 dark:text-emerald-200",
                      },
                      {
                        label: "ปานกลาง",
                        value: 6,
                        activeClass:
                          "border-amber-400 bg-amber-500/20 text-amber-800 ring-1 ring-amber-400/40 dark:text-amber-200",
                      },
                      {
                        label: "บังหนัก",
                        value: 15,
                        activeClass:
                          "border-rose-400 bg-rose-500/20 text-rose-800 ring-1 ring-rose-400/40 dark:text-rose-200",
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setShadingLossPercent(opt.value)}
                      className={`h-10 rounded-xl border px-2 text-xs font-medium transition ${
                        shadingLossPercent === opt.value
                          ? opt.activeClass
                          : "border-border bg-background hover:bg-muted dark:border-white/10 dark:bg-[#0d1623]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </Field>
            </div>
          </div>
          <details className="group col-span-full rounded-xl border border-violet-500/25 bg-violet-500/[0.03] p-4 dark:border-violet-400/25 dark:bg-[#131726]/85">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 text-sm font-semibold">
              <span>
                ตั้งค่าสมมติฐานทางเทคนิคและการเงินขั้นสูง (ทิศหลังคา,
                ค่าความสูญเสีย, อายุโครงการ, อัตรารับซื้อไฟคืน)
              </span>
              <span className="text-xs font-medium text-violet-600 group-open:hidden dark:text-violet-300">
                เปิดปรับค่าขั้นสูง
              </span>
              <span className="hidden text-xs font-medium text-violet-600 group-open:inline dark:text-violet-300">
                ซ่อนค่าขั้นสูง
              </span>
            </summary>
            <div className="mt-4 grid items-start gap-4 border-t border-border pt-4 md:grid-cols-2 xl:grid-cols-4">
              <Field label="ทิศหลังคา (องศา)">
                <input
                  type="number"
                  min="0"
                  max="360"
                  step="1"
                  value={roofAzimuth}
                  onChange={(e) =>
                    setRoofAzimuth(
                      Math.max(0, Math.min(360, Number(e.target.value) || 0)),
                    )
                  }
                  className={inputClassName}
                />
              </Field>
              <Field label="ความเอียงหลังคา (องศา)">
                <input
                  type="number"
                  min="0"
                  max="60"
                  step="1"
                  value={roofTilt}
                  onChange={(e) =>
                    setRoofTilt(
                      Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                    )
                  }
                  className={inputClassName}
                />
              </Field>
              <Field label="ความสูญเสียในระบบ (%)">
                <input
                  name="systemLossPercent"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  defaultValue={formSettings.systemLossPercent}
                  className={inputClassName}
                />
              </Field>
              <Field label="ความสูญเสียจากเงาบัง (%)">
                <input
                  name="shadingLossPercent"
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={shadingLossPercent}
                  onChange={(e) =>
                    setShadingLossPercent(
                      Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                    )
                  }
                  className={inputClassName}
                />
              </Field>
              <Field label="แผงเสื่อมสภาพเฉลี่ย (%/ปี)">
                <input
                  name="degradationPercentPerYear"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  defaultValue={formSettings.degradationPercentPerYear}
                  className={inputClassName}
                />
              </Field>
              <Field label="ค่าดูแลรักษา (บาท/ปี)">
                <input
                  name="oAndMCostPerYear"
                  type="number"
                  min="0"
                  step="100"
                  defaultValue={formSettings.oAndMCostPerYear}
                  className={inputClassName}
                />
              </Field>
              <Field label="อายุโครงการ (ปี)">
                <input
                  name="projectLifeYears"
                  type="number"
                  min="1"
                  step="1"
                  defaultValue={formSettings.projectLifeYears}
                  className={inputClassName}
                />
              </Field>
              <Field label="ผลตอบแทนคาดหวัง / ดอกเบี้ยอ้างอิง (%)">
                <input
                  name="discountRatePercent"
                  type="number"
                  min="0"
                  step="0.1"
                  defaultValue={formSettings.discountRatePercent}
                  className={inputClassName}
                />
              </Field>
              <Field label="อัตราค่าไฟเพิ่มขึ้นต่อปี (%)">
                <input
                  name="electricityEscalationRatePercent"
                  type="number"
                  min="0"
                  step="0.1"
                  defaultValue={formSettings.electricityEscalationRatePercent}
                  className={inputClassName}
                />
              </Field>
              <Field label="ค่าเปลี่ยนอินเวอร์เตอร์ (บาท)">
                <input
                  name="inverterReplacementCostThb"
                  type="number"
                  min="0"
                  step="100"
                  defaultValue={formSettings.inverterReplacementCostThb}
                  className={inputClassName}
                />
              </Field>
              <Field label="ปีที่เปลี่ยนอินเวอร์เตอร์ (0 = ไม่เปลี่ยน)">
                <input
                  name="inverterReplacementYear"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={formSettings.inverterReplacementYear}
                  className={inputClassName}
                />
              </Field>
              <Field label="ขายไฟส่วนเกินคืนการไฟฟ้า">
                <select
                  name="exportEnabled"
                  value={String(exportEnabled)}
                  onChange={(e) => setExportEnabled(e.target.value === "true")}
                  className={inputClassName}
                >
                  <option value="true">เปิดใช้</option>
                  <option value="false">ไม่เปิดใช้</option>
                </select>
              </Field>
              <Field label="อัตรารับซื้อไฟฟ้า (บาท/kWh)">
                <input
                  name="exportRateThbPerKwh"
                  type="number"
                  min="0"
                  step="0.01"
                  value={exportRateThbPerKwh}
                  onChange={(e) =>
                    setExportRateThbPerKwh(Number(e.target.value) || 0)
                  }
                  className={inputClassName}
                />
              </Field>
              <Field label="ขายไฟคืนได้สูงสุด (kW)">
                <input
                  name="exportLimitKw"
                  type="number"
                  min="0"
                  step="0.1"
                  defaultValue={formSettings.exportLimitKw}
                  className={inputClassName}
                />
              </Field>
            </div>
          </details>
          <div className="col-span-full flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={!isHydrated}
            >
              {submitLabel}
            </Button>
            {showSizingLink ? (
              <a
                href={withSavedBillContext("/analysis/solar", savedBillContext)}
                className="inline-flex h-10 w-full items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium transition hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring sm:w-auto"
              >
                กลับไปตรวจข้อมูลและคำนวณ
              </a>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function SavedBillHiddenInputs({
  context,
}: {
  context?: SavedBillContext | undefined;
}) {
  if (context?.source !== "bills") return null;
  return (
    <>
      <input name="source" type="hidden" value="bills" />
      {context.audience ? (
        <input name="audience" type="hidden" value={context.audience} />
      ) : null}
    </>
  );
}

function withSavedBillContext(
  path: string,
  context?: SavedBillContext | undefined,
) {
  if (context?.source !== "bills") return path;

  const params = new URLSearchParams();
  params.set("source", "bills");
  if (context.audience) params.set("audience", context.audience);
  return `${path}?${params.toString()}`;
}

export function SolarSummary({ analysis }: { analysis: SolarAnalysisResult }) {
  const comparison = analysis.billComparison;
  const recommended = analysis.sizing.recommended;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Metric
        label="รูปแบบค่าไฟที่เหมาะหลังติด Solar"
        value={comparison.bestWithSolar.label}
      />
      <Metric
        helpText={solarReadinessCopy.estimatedSavingsHint}
        label="ผลประโยชน์รวมโดยประมาณ/ปี"
        value={`${formatApproximateMoneyRange(comparison.netAnnualBenefit)}/ปี`}
      />
      <Metric
        label="สัดส่วนไฟ Solar ที่ใช้ภายในสถานที่"
        value={formatPercent(analysis.selfConsumption.selfConsumptionRatio)}
      />
      <Metric
        label="ขนาดที่ผ่านเกณฑ์"
        value={
          recommended
            ? `${formatNumber(recommended.systemSizeKwp)} kWp`
            : "ยังไม่มี"
        }
      />
      <Metric
        label="ระยะเวลาคืนทุน"
        value={
          analysis.financial.simplePaybackYears
            ? `${analysis.financial.simplePaybackYears} ปี`
            : "-"
        }
      />
      <Metric
        label="NPV"
        value={`${formatNumber(analysis.financial.npvThb)} บาท`}
      />
      <Metric
        label="IRR"
        value={
          analysis.financial.irrPercent === null
            ? "-"
            : `${formatNumber(analysis.financial.irrPercent)}%`
        }
      />
    </div>
  );
}

export function SolarDecisionSummary({
  analysis,
}: {
  analysis: SolarAnalysisResult;
}) {
  const recommended = analysis.sizing.recommended;
  const recommendation = analysis.recommendations[0];
  const decision =
    recommendation?.title ??
    (recommended
      ? `Solar มีแนวโน้มเหมาะที่ขนาด ${formatNumber(recommended.systemSizeKwp)} kWp`
      : "ยังไม่แนะนำติดตั้ง Solar ตามข้อมูลปัจจุบัน");
  const reason =
    recommendation?.explanation ??
    (recommended
      ? "ขนาดนี้ผ่านเกณฑ์ความคุ้มค่าของแบบจำลองภายใต้สมมติฐานปัจจุบัน"
      : "ยังไม่มีขนาดระบบที่ผ่านเกณฑ์ความคุ้มค่าของแบบจำลอง");
  return (
    <DecisionStory
      eyebrow="คำแนะนำ Solar หลัก"
      title={decision}
      reason={reason}
      evidence={[
        {
          label: "ผลประโยชน์รวมโดยประมาณ",
          value: `${formatApproximateMoneyRange(analysis.billComparison.netAnnualBenefit)}/ปี`,
        },
        {
          label: "ระยะเวลาคืนทุน",
          value: analysis.financial.simplePaybackYears
            ? `${analysis.financial.simplePaybackYears} ปี`
            : "ยังประเมินไม่ได้",
        },
        {
          label: "ขนาดที่ผ่านเกณฑ์",
          value: recommended
            ? `${formatNumber(recommended.systemSizeKwp)} kWp`
            : "ไม่มี",
        },
      ]}
      limitations={[]}
      nextAction={
        recommendation?.nextAction ??
        "ตรวจสอบพื้นที่ติดตั้งและข้อมูลการใช้ไฟกลางวันก่อนขอใบเสนอราคา"
      }
      tone={recommended ? "positive" : "neutral"}
    />
  );
}

export function ModelQualityPanel({
  analysis: _analysis,
}: {
  analysis: SolarAnalysisResult;
}) {
  return null;
}

export function SolarChartsSection({
  analysis,
}: {
  analysis: SolarAnalysisResult;
}) {
  if (analysis.selfConsumption.intervalResults.length === 0) {
    return (
      <EmptyState
        title="ยังไม่มีข้อมูลรายช่วงเวลา"
        text="นำเข้าข้อมูลการใช้ไฟและข้อมูล Solar ก่อนแสดงกราฟ"
      />
    );
  }

  return (
    <SolarAnalysisChartPanel
      intervals={analysis.selfConsumption.intervalResults
        .slice(0, 48)
        .map((row) => ({
          label: formatBangkokHour(row.timestamp),
          loadKwh: row.loadKwh,
          solarKwh: row.solarKwh,
          gridImportKwh: row.gridImportKwh,
          gridExportKwh: row.gridExportKwh,
        }))}
      monthlyGeneration={analysis.solarProfile.monthlyGenerationKwh.map(
        (row) => ({
          month: row.month,
          generationKwh: row.generationKwh,
        }),
      )}
      selfConsumption={[
        { name: "Self-used", kwh: analysis.selfConsumption.selfConsumedKwh },
        { name: "Exported", kwh: analysis.selfConsumption.gridExportKwh },
      ]}
      cashFlows={analysis.financial.cashFlows.map((row) => ({
        year: row.year,
        netCashFlowThb: row.netCashFlowThb,
        cumulativeCashFlowThb: row.cumulativeCashFlowThb,
      }))}
      sizing={analysis.sizing.options.map((row) => ({
        systemSizeKwp: row.systemSizeKwp,
        npvThb: row.npvThb,
        paybackYears: row.simplePaybackYears,
        annualNetBenefitThb: row.annualNetBenefitThb,
      }))}
    />
  );
}

export function BillComparisonTable({
  analysis,
}: {
  analysis: SolarAnalysisResult;
}) {
  const rows = [
    analysis.billComparison.normalWithoutSolar,
    analysis.billComparison.touWithoutSolar,
    analysis.billComparison.normalWithSolar,
    analysis.billComparison.touWithSolar,
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator aria-hidden="true" className="h-5 w-5 text-primary" />
          เปรียบเทียบค่าไฟ
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <Th>ทางเลือก</Th>
              <Th>ค่าไฟ/เดือน</Th>
              <Th>ค่าไฟ/ปี</Th>
              <Th>ไฟฟ้าจากโครงข่าย (kWh/ปี)</Th>
              <Th>ไฟฟ้าที่ส่งกลับเข้าสู่ระบบ (kWh/ปี)</Th>
              <Th>ประหยัดค่าไฟ/ปี</Th>
              <Th>รายได้จากไฟฟ้าที่ส่งกลับ (บาท/ปี)</Th>
              <Th>สุทธิ/เดือน</Th>
              <Th>สถานะอัตราค่าไฟ</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <Td strong>{row.label}</Td>
                <Td>{formatNumber(row.monthlyBillThb)}</Td>
                <Td>{formatNumber(row.annualBillThb)}</Td>
                <Td>{formatNumber(row.annualGridImportKwh)}</Td>
                <Td>{formatNumber(row.annualGridExportKwh)}</Td>
                <Td>{formatSigned(row.annualBillSavingsThb)}</Td>
                <Td>{formatNumber(row.annualExportRevenueThb)}</Td>
                <Td>{formatNumber(row.netMonthlyCostThb)}</Td>
                <Td>{row.bill.tariffStatus}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function SizingTable({ analysis }: { analysis: SolarAnalysisResult }) {
  const recommended = analysis.sizing.recommended;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 aria-hidden="true" className="h-5 w-5 text-primary" />
          เปรียบเทียบขนาดระบบ Solar
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Metric
            label="ขนาดที่ผ่านเกณฑ์"
            value={
              recommended
                ? `${formatSizing(recommended.systemSizeKwp)} · NPV ${formatNumber(recommended.npvThb)}`
                : "ไม่มีขนาดที่ผ่านเกณฑ์"
            }
          />
          <Metric
            label="ขนาดที่คืนทุนเร็วที่สุด"
            value={formatSizing(analysis.sizing.fastestPayback?.systemSizeKwp)}
          />
          <Metric
            label="NPV สูงสุด"
            value={formatSizing(analysis.sizing.highestNpv?.systemSizeKwp)}
          />
          <Metric
            label="ผลประหยัดสูงสุด"
            value={formatSizing(
              analysis.sizing.highestAnnualSavings?.systemSizeKwp,
            )}
          />
          <Metric
            label="ใช้ไฟเองคุ้มสุด"
            value={formatSizing(
              analysis.sizing.bestSelfConsumption?.systemSizeKwp,
            )}
          />
        </div>
        {analysis.sizing.options.length === 0 ? (
          <EmptyState
            title="ยังไม่มีขนาดระบบที่ประเมินได้"
            text="ตรวจสอบพื้นที่หลังคา กำลังส่งกลับสูงสุด และช่วงขนาดระบบที่ตั้งไว้"
          />
        ) : null}
        <Table>
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <Th>kWp</Th>
              <Th>
                <span className="inline-flex items-center gap-1">
                  ผลิตไฟต่อปี
                  <HelpIcon text={solarReadinessCopy.yieldHint} />
                </span>
              </Th>
              <Th>ใช้เองต่อปี</Th>
              <Th>ไฟฟ้าที่ส่งกลับ/ปี</Th>
              <Th>ใช้เอง</Th>
              <Th>ผลประหยัดต่อปี</Th>
              <Th>ระยะเวลาคืนทุน</Th>
              <Th>NPV</Th>
              <Th>IRR</Th>
            </tr>
          </thead>
          <tbody>
            {analysis.sizing.options.map((row) => (
              <tr
                key={row.systemSizeKwp}
                className={`border-t border-border ${recommended?.systemSizeKwp === row.systemSizeKwp ? "bg-success/10" : ""}`}
              >
                <Td strong>{row.systemSizeKwp}</Td>
                <Td>{formatNumber(row.annualGenerationKwh)}</Td>
                <Td>{formatNumber(row.annualSelfConsumedKwh)}</Td>
                <Td>{formatNumber(row.annualExportedKwh)}</Td>
                <Td>{formatPercent(row.selfConsumptionRatio)}</Td>
                <Td>{formatNumber(row.annualNetBenefitThb)}</Td>
                <Td>{row.simplePaybackYears ?? "-"}</Td>
                <Td>{formatNumber(row.npvThb)}</Td>
                <Td>
                  {row.irrPercent === null
                    ? "-"
                    : `${formatNumber(row.irrPercent)}%`}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function FinancialTable({
  analysis,
}: {
  analysis: SolarAnalysisResult;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CircleDollarSign
            aria-hidden="true"
            className="h-5 w-5 text-primary"
          />
          ผลการประเมินทางการเงิน
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-3 md:grid-cols-4">
          <Metric
            label="เงินลงทุนเริ่มต้น"
            value={`${formatNumber(analysis.financial.initialInvestmentThb)} บาท`}
          />
          <Metric
            label="ระยะเวลาคืนทุนคิดลด"
            value={
              analysis.financial.discountedPaybackYears
                ? `${analysis.financial.discountedPaybackYears} ปี`
                : "-"
            }
          />
          <Metric
            label="ROI"
            value={`${formatNumber(analysis.financial.roiPercent)}%`}
          />
          <Metric
            label="IRR"
            value={
              analysis.financial.irrPercent === null
                ? "-"
                : `${formatNumber(analysis.financial.irrPercent)}%`
            }
          />
        </div>
        <Table>
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <Th>ปีที่</Th>
              <Th>ประหยัดค่าไฟ</Th>
              <Th>รายได้จากไฟฟ้าที่ส่งกลับ</Th>
              <Th>O&M</Th>
              <Th>Inverter</Th>
              <Th>กระแสเงินสดสุทธิ</Th>
              <Th>สะสม</Th>
              <Th>สะสมคิดลด</Th>
            </tr>
          </thead>
          <tbody>
            {analysis.financial.cashFlows.map((row) => (
              <tr key={row.year} className="border-t border-border">
                <Td strong>{row.year}</Td>
                <Td>{formatNumber(row.billSavingsThb)}</Td>
                <Td>{formatNumber(row.exportRevenueThb)}</Td>
                <Td>{formatNumber(row.oAndMCostThb)}</Td>
                <Td>{formatNumber(row.replacementCostThb)}</Td>
                <Td>{formatSigned(row.netCashFlowThb)}</Td>
                <Td>{formatSigned(row.cumulativeCashFlowThb)}</Td>
                <Td>{formatSigned(row.cumulativeDiscountedCashFlowThb)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function SensitivityTable({
  analysis,
}: {
  analysis: SolarAnalysisResult;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BadgeCheck aria-hidden="true" className="h-5 w-5 text-primary" />
          วิเคราะห์ความไวของผลตอบแทน
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-3 md:grid-cols-4">
          <Metric
            label="NPV ฐาน"
            value={`${formatNumber(analysis.sensitivity.baseNpvThb)} บาท`}
          />
          <Metric
            label="ปัจจัยที่มีผลมากสุด"
            value={analysis.sensitivity.mostImpactfulVariable ?? "-"}
          />
          <Metric
            label="งบลงทุนจุดคุ้มทุน"
            value={
              analysis.sensitivity.breakEvenCapexThb === null
                ? "-"
                : `${formatNumber(analysis.sensitivity.breakEvenCapexThb)} บาท`
            }
          />
          <Metric
            label="ช่วง NPV"
            value={`${formatNumber(analysis.sensitivity.npvRangeThb.low)} ถึง ${formatNumber(analysis.sensitivity.npvRangeThb.high)}`}
          />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <StressCase
            title="กรณีแย่ลง (Downside)"
            caseResult={analysis.sensitivity.downsideCase}
          />
          <StressCase
            title="กรณีดีขึ้น (Upside)"
            caseResult={analysis.sensitivity.upsideCase}
          />
        </div>
        <Table>
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <Th>Variable</Th>
              <Th>Case</Th>
              <Th>Value</Th>
              <Th>NPV</Th>
              <Th>Impact</Th>
              <Th>ระยะเวลาคืนทุน</Th>
              <Th>ROI</Th>
            </tr>
          </thead>
          <tbody>
            {analysis.sensitivity.cases.map((row) => (
              <tr
                key={`${row.variable}-${row.label}`}
                className="border-t border-border"
              >
                <Td strong>{row.variable}</Td>
                <Td>{row.label}</Td>
                <Td>{row.value}</Td>
                <Td>{formatNumber(row.npvThb)}</Td>
                <Td>{formatSigned(row.impactOnNpvThb)}</Td>
                <Td>{row.simplePaybackYears ?? "-"}</Td>
                <Td>{formatNumber(row.roiPercent)}%</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function RecommendationCards({
  analysis,
}: {
  analysis: SolarAnalysisResult;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <SunMedium aria-hidden="true" className="h-5 w-5 text-primary" />
          คำแนะนำ
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 lg:grid-cols-2">
        {analysis.recommendations.length === 0 ? (
          <EmptyState
            title="ยังไม่มีคำแนะนำ"
            text="เริ่มคำนวณเพื่อสร้างคำแนะนำจากข้อมูลของคุณ"
          />
        ) : null}
        {analysis.recommendations.map((recommendation) => (
          <div
            key={`${recommendation.type}-${recommendation.title}`}
            className="rounded-md border border-border p-4"
          >
            <div className="flex flex-wrap gap-2">
              <Badge>{recommendation.type}</Badge>
              <Badge
                variant={
                  recommendation.confidence === "high" ? "default" : "outline"
                }
              >
                {recommendation.confidence}
              </Badge>
            </div>
            <h3 className="mt-3 font-semibold">{recommendation.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {recommendation.explanation}
            </p>
            <p className="mt-2 text-sm font-medium">
              {recommendation.nextAction}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function ConfigDetails({ analysis }: { analysis: SolarAnalysisResult }) {
  const assumptions = analysis.solarProfile.assumptionsSnapshot;
  const financial = analysis.financial.assumptionsSnapshot;
  const exportPolicy = analysis.billComparison.exportPolicy;
  const rows = [
    ["Solar size", `${assumptions.systemSizeKwp} kWp`],
    ["Province / area", assumptions.province],
    ["พื้นที่หลังคา", `${assumptions.roofAreaSqm ?? "-"} ตร.ม.`],
    ["ทิศหลังคา", `${assumptions.roofAzimuth ?? "-"} องศา`],
    ["ความเอียงหลังคา", `${assumptions.roofTilt ?? "-"} องศา`],
    ["System loss", `${assumptions.systemLossPercent}%`],
    ["Shading loss", `${assumptions.shadingLossPercent}%`],
    ["การเสื่อมประสิทธิภาพ", `${assumptions.degradationPercentPerYear}%/ปี`],
    ["Yield data status", assumptions.yieldSource.status],
    [
      "Yield source",
      assumptions.yieldSource.sourceUrl ?? assumptions.yieldSource.notes,
    ],
    ["สถานะการรับไฟฟ้าที่ส่งกลับ", exportPolicy.status],
    ["อัตรารับซื้อไฟฟ้า", `${exportPolicy.exportRateThbPerKwh} บาท/kWh`],
    ["กำลังส่งกลับสูงสุด", `${exportPolicy.exportLimitKw ?? "-"} kW`],
    ["แหล่งอ้างอิงอัตรารับซื้อ", exportPolicy.sourceUrl ?? exportPolicy.notes],
    ["อายุโครงการ", `${financial.projectLifeYears} ปี`],
    ["อัตราคิดลด", `${financial.discountRatePercent}%`],
    [
      "Electricity escalation",
      `${financial.electricityEscalationRatePercent}%/ปี`,
    ],
    ["เงินลงทุน", `${formatNumber(financial.capexThb)} บาท`],
    ["ค่าดูแลรักษา", `${formatNumber(financial.oAndMCostPerYear)} บาท/ปี`],
    [
      "Inverter replacement",
      `${formatNumber(financial.inverterReplacementCostThb)} บาท ในปีที่ ${financial.inverterReplacementYear ?? "-"}`,
    ],
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>สมมติฐานและแหล่งข้อมูล</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <tbody>
            {rows.map(([label, value]) => (
              <tr
                key={label}
                className="border-t border-border first:border-t-0"
              >
                <td className="w-64 bg-muted px-3 py-2 font-medium text-muted-foreground">
                  {label}
                </td>
                <td className="px-3 py-2">{value}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </CardContent>
    </Card>
  );
}

function StressCase({
  title,
  caseResult,
}: {
  title: string;
  caseResult: SolarAnalysisResult["sensitivity"]["downsideCase"];
}) {
  return (
    <div className="rounded-md border border-border p-4">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">
        {caseResult.label}
      </p>
      <div className="mt-3 grid gap-2 text-sm">
        <InfoRow label="NPV" value={`${formatNumber(caseResult.npvThb)} บาท`} />
        <InfoRow
          label="ระยะเวลาคืนทุน"
          value={
            caseResult.simplePaybackYears === null
              ? "-"
              : `${caseResult.simplePaybackYears} ปี`
          }
        />
        <InfoRow
          label="IRR"
          value={
            caseResult.irrPercent === null
              ? "-"
              : `${formatNumber(caseResult.irrPercent)}%`
          }
        />
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 content-start gap-1.5 text-sm font-medium">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Metric({
  helpText,
  label,
  value,
}: {
  helpText?: string | undefined;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 dark:border-white/10">
      <p className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
        {label}
        {helpText ? <HelpIcon text={helpText} /> : null}
      </p>
      <p className="mt-2 text-lg font-semibold tracking-tight tabular-nums text-card-foreground">{value}</p>
    </div>
  );
}

function HelpIcon({ text }: { text: string }) {
  return (
    <span className="inline-flex" title={text}>
      <Info aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
      <span className="sr-only">{text}</span>
    </span>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-md border border-dashed border-border bg-muted/40 p-4 text-sm">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-muted-foreground">{text}</p>
    </div>
  );
}

function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full min-w-[900px] border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  );
}

function Th({ children }: { children: ReactNode }) {
  return <th className="px-3 py-2">{children}</th>;
}

function Td({
  children,
  strong,
}: {
  children: ReactNode;
  strong?: boolean | undefined;
}) {
  return (
    <td className={`px-3 py-2 ${strong ? "font-medium" : ""}`}>{children}</td>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

const inputClassName =
  "h-10 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 dark:border-cyan-400/20 dark:bg-[#0d1623]";

function formatSizing(value: number | undefined) {
  return value === undefined ? "-" : `${value} kWp`;
}

function formatPercent(value: number) {
  return `${formatNumber(value * 100)}%`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(
    value,
  );
}

function formatSigned(value: number) {
  return `${value >= 0 ? "+" : ""}${formatNumber(value)}`;
}

function formatBangkokHour(timestamp: string) {
  return new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(timestamp));
}
