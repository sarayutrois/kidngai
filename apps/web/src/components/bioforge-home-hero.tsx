"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  BatteryCharging,
  Building2,
  Clock3,
  FileSpreadsheet,
  Gauge,
  Home as HomeIcon,
  PlayCircle,
  PlugZap,
  ReceiptText,
  Store,
  SunMedium,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { HeroBackgroundVideo } from "@/components/hero-background-video";
import {
  analysisGoalCopy,
  readAnalysisGoal,
  saveAnalysisGoal,
  type AnalysisGoal,
} from "@/lib/analysis-preferences";
import {
  buildAnalysisStartHref,
  type AnalysisAudience,
} from "@/lib/analysis-start";
import { readActiveProject } from "@/lib/active-project";
import { analysisStorageChangedEvent } from "@/lib/analysis-storage";
import {
  billReportStorageKey,
  billWorkspaceStorageKey,
  type StoredBillWorkspace,
} from "@/lib/local-analysis-snapshot";
import { readStoredApplianceWorkspace } from "@/lib/local-appliance-workspace";
import { readStoredBillWorkspace } from "@/lib/local-bill-workspace";
import { readLocalLoadProfileSnapshot } from "@/lib/local-load-profile";
import {
  readStoredSolarAnalysis,
  readStoredSolarAssumptions,
} from "@/lib/local-solar-analysis";
import {
  buildDemoSmartHome3DData,
  buildUserSmartHome3DData,
  estimateSolarDcKwForPeak,
  type SmartHome3DDataModel,
} from "@/lib/smart-home-3d-data";
import { cn } from "@/lib/utils";

const goalOptions: Array<{ value: AnalysisGoal; shortLabel: string; icon: LucideIcon }> = [
  { value: "save", shortLabel: "ลดค่าไฟ", icon: Zap },
  { value: "tou", shortLabel: "เทียบ TOU", icon: Gauge },
  { value: "solar", shortLabel: "ประเมิน Solar", icon: SunMedium },
  { value: "understand", shortLabel: "เข้าใจค่าไฟบ้าน", icon: PlugZap },
];

const audienceOptions: Array<{
  value: AnalysisAudience;
  label: string;
  icon: LucideIcon;
}> = [
  { value: "home", label: "บ้านพักอาศัย", icon: HomeIcon },
  { value: "shop", label: "ร้านค้า", icon: Store },
  { value: "business", label: "ธุรกิจขนาดเล็ก", icon: Building2 },
];

export function BioForgeHomeHero({ fresh = false }: { fresh?: boolean }) {
  const [goal, setGoal] = useState<AnalysisGoal>("save");
  const [audience, setAudience] = useState<AnalysisAudience>("home");
  const [hour, setHour] = useState<12 | 19>(12);
  const [model, setModel] = useState<SmartHome3DDataModel>(() =>
    buildDemoSmartHome3DData(),
  );

  useEffect(() => {
    const storedGoal = readAnalysisGoal();
    if (storedGoal) setGoal(storedGoal);

    const syncModel = () => {
      try {
        const projectId = readActiveProject(window.localStorage)?.id;
        const userModel = buildUserSmartHome3DData({
          applianceWorkspace: readStoredApplianceWorkspace(),
          loadProfile: readLocalLoadProfileSnapshot(),
          solarAnalysis: readStoredSolarAnalysis(window.localStorage, projectId),
          solarAssumptions: readStoredSolarAssumptions(
            window.localStorage,
            projectId,
          ),
          billWorkspace: readStoredBillWorkspace(),
        });
        setModel(userModel ?? buildDemoSmartHome3DData());
      } catch {
        setModel(buildDemoSmartHome3DData());
      }
    };

    syncModel();
    window.addEventListener(analysisStorageChangedEvent, syncModel);
    window.addEventListener("storage", syncModel);
    return () => {
      window.removeEventListener(analysisStorageChangedEvent, syncModel);
      window.removeEventListener("storage", syncModel);
    };
  }, []);

  const appliancesHref = useMemo(
    () =>
      buildAnalysisStartHref(
        "/analysis/load-data/appliances",
        audience,
        "appliances",
      ),
    [audience],
  );
  const importHref = useMemo(
    () =>
      buildAnalysisStartHref(
        "/analysis/load-data/import",
        audience,
        "interval",
      ),
    [audience],
  );
  const billHref = useMemo(
    () =>
      buildAnalysisStartHref("/analysis/load-data/bills", audience, "bills"),
    [audience],
  );

  function chooseGoal(value: AnalysisGoal) {
    setGoal(value);
    saveAnalysisGoal(value);
  }

  function startDemoWorkspace() {
    const payload: StoredBillWorkspace = {
      audience,
      mode: "sample",
      rows: buildDemoBillRows(audience),
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(
      billWorkspaceStorageKey,
      JSON.stringify(payload),
    );
    window.localStorage.removeItem(billReportStorageKey);
    window.location.href = "/analysis/load-data/dashboard";
  }

  const homeKw = Number(
    (
      model.rooms.reduce(
        (sum, room) => sum + (room.weekdayHourlyWatts[hour] ?? 0),
        0,
      ) / 1000
    ).toFixed(1),
  );
  const solarKw = Number(
    estimateSolarDcKwForPeak(hour, model.solarPeakDcKw).toFixed(1),
  );
  const gridKw = Number(Math.max(0, homeKw - solarKw).toFixed(1));
  const excessKw = Number(Math.max(0, solarKw - homeKw).toFixed(1));

  return (
    <MotionConfig reducedMotion="user">
      {fresh ? (
        <div
          className="mx-auto mt-3 w-[calc(100%-1.5rem)] max-w-[1380px] rounded-2xl border border-[#3FB5A5]/40 bg-[#3FB5A5]/10 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-[#7CE5D7] sm:w-[calc(100%-2rem)]"
          role="status"
        >
          เริ่มการวิเคราะห์ใหม่แล้ว ข้อมูลการวิเคราะห์เดิมถูกล้างเรียบร้อย
          โดยธีมและการตั้งค่า UI ยังอยู่
        </div>
      ) : null}

      <section
        id="start-analysis"
        aria-labelledby="hero-title"
        className="mx-auto w-full max-w-[1380px] px-3 pt-4 sm:px-4 sm:pt-5"
      >
        <div className="grid items-stretch gap-4 lg:grid-cols-[0.46fr_0.54fr]">
          {/* Left Panel: Unified Editorial Hero + Direct Start Picker */}
          <div className="flex min-w-0 flex-col justify-between gap-6 rounded-[28px] border border-border/80 bg-card/90 p-5 shadow-sm backdrop-blur-xl sm:p-8 lg:min-h-[640px] dark:border-white/[0.1] dark:bg-[#182023]/90">
            {/* Layer 1: Clean Editorial Title */}
            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#F17837]/30 bg-[#F17837]/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#F17837]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F17837]" />
                อ้างอิงอัตราค่าไฟ PEA / MEA · ใช้งานฟรี ไม่ต้องสมัคร
              </span>
              <h1
                id="hero-title"
                className="text-3xl font-bold leading-[1.18] tracking-tight text-foreground sm:text-[38px]"
              >
                วางแผนค่าไฟ
                <span className="text-[#F17837]">ให้เข้าใจง่าย</span>
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                เลือกเป้าหมายและประเภทสถานที่ แล้วเริ่มคำนวณจากเครื่องใช้ไฟฟ้าหรือบิลจริงเพื่อดูความคุ้มทุน
                TOU และ Solar ได้ทันที
              </p>
            </div>

            {/* Layer 2: Compact Goal & Audience Selector */}
            <div className="space-y-4 border-y border-border/70 py-5 dark:border-white/[0.08]">
              {/* Step 1: Goal */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    01 · เป้าหมายของคุณคืออะไร
                  </h2>
                  <span className="text-[11px] font-medium text-[#F17837]">
                    {analysisGoalCopy[goal].label}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {goalOptions.map((item) => {
                    const selected = item.value === goal;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => chooseGoal(item.value)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-ring sm:text-[13px]",
                          selected
                            ? "border-[#F17837] bg-[#F17837]/12 text-foreground shadow-sm dark:bg-[#F17837]/18"
                            : "border-border/80 bg-background/60 text-muted-foreground hover:border-border hover:text-foreground dark:border-white/[0.08] dark:bg-white/[0.03]",
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                            selected
                              ? "bg-[#F17837] text-white"
                              : "bg-muted text-muted-foreground dark:bg-white/[0.08]",
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="truncate">{item.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Audience */}
              <div className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  02 · ประเภทสถานที่
                </h2>
                <div className="grid grid-cols-3 gap-2">
                  {audienceOptions.map((item) => {
                    const selected = item.value === audience;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setAudience(item.value)}
                        className={cn(
                          "flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-ring",
                          selected
                            ? "border-[#F17837] bg-[#F17837]/12 text-foreground shadow-sm dark:bg-[#F17837]/18"
                            : "border-border/80 bg-background/60 text-muted-foreground hover:border-border hover:text-foreground dark:border-white/[0.08] dark:bg-white/[0.03]",
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            selected ? "text-[#F17837]" : "text-muted-foreground",
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Layer 3: Direct Launch Actions */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href={appliancesHref}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#F17837] px-5 text-sm font-semibold text-white shadow-md shadow-[#F17837]/25 transition hover:bg-[#FF8847] focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {analysisGoalCopy[goal].nextStep}
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <Link
                  href={importHref}
                  className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border bg-muted/60 px-4 text-xs font-semibold text-foreground transition hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/[0.12] sm:text-sm"
                >
                  <FileSpreadsheet aria-hidden="true" className="h-4 w-4" />
                  อัปโหลดไฟล์โหลด
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <Link
                  href={billHref}
                  className="inline-flex items-center gap-1.5 font-medium hover:text-foreground"
                >
                  <ReceiptText aria-hidden="true" className="h-3.5 w-3.5 text-[#F17837]" />
                  เพิ่มบิลค่าไฟย้อนหลัง
                </Link>
                <button
                  type="button"
                  onClick={startDemoWorkspace}
                  className="inline-flex items-center gap-1.5 font-medium hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring rounded-md"
                >
                  <PlayCircle aria-hidden="true" className="h-3.5 w-3.5 text-[#F17837]" />
                  ดู Dashboard จากบิลตัวอย่าง
                </button>
              </div>
            </div>
          </div>

          {/* Right Panel: Luminous Solar Visual + Elevated 4-Node Circular Glass HUD */}
          <div className="relative flex min-h-[480px] flex-col justify-between overflow-hidden rounded-[28px] border border-border/80 bg-[#11171A] shadow-lg sm:min-h-[560px] lg:min-h-[640px] dark:border-white/[0.1]">
            <HeroBackgroundVideo />
            <div className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-b from-[#0D1316]/55 via-[#0D1316]/20 to-[#0D1316]/85" />

            {/* Top Status Row */}
            <div className="relative z-10 flex items-center justify-between p-5 pr-16">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#101619]/65 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-[#F17837]" />
                {model.hasUserData ? "ข้อมูลพลังงานของคุณ" : "ตัวอย่างการไหลพลังงาน"}
              </span>
            </div>

            {/* Center Floating 4-Node Circular Glass Telemetry */}
            <div className="relative z-10 mx-auto my-auto flex w-full max-w-[420px] items-center justify-center px-4 py-6">
              <div className="relative h-[320px] w-[320px] sm:h-[372px] sm:w-[372px]">
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox="0 0 360 360"
                >
                  <path
                    d="M 180 96 C 180 148, 180 154, 108 180"
                    fill="none"
                    stroke="rgba(255,255,255,0.48)"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M 180 96 C 180 148, 180 154, 252 180"
                    fill="none"
                    stroke="rgba(255,255,255,0.48)"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M 108 180 C 172 190, 178 212, 180 264"
                    fill="none"
                    stroke="rgba(255,255,255,0.48)"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M 252 180 C 188 190, 182 212, 180 264"
                    fill="none"
                    stroke="rgba(255,255,255,0.48)"
                    strokeWidth="1.4"
                  />
                  <circle cx="180" cy="116" r="4.5" fill="#F17837" />
                  <circle cx="122" cy="180" r="4.5" fill="#F17837" />
                  <circle cx="238" cy="180" r="4.5" fill="#F17837" />
                  <circle cx="180" cy="244" r="4.5" fill="#F17837" />
                </svg>

                <TelemetryCircle
                  className="left-1/2 top-0 -translate-x-1/2"
                  delay={0.05}
                  highlight={solarKw > 0}
                  icon={<SunMedium aria-hidden="true" className="h-4 w-4 text-amber-300" />}
                  label="SOLAR"
                  value={`${solarKw.toFixed(1)} kW`}
                />
                <TelemetryCircle
                  className="left-0 top-1/2 -translate-y-1/2"
                  delay={0.12}
                  icon={<Zap aria-hidden="true" className="h-4 w-4 text-sky-300" />}
                  label="GRID"
                  value={`${gridKw.toFixed(1)} kW`}
                />
                <TelemetryCircle
                  className="right-0 top-1/2 -translate-y-1/2"
                  delay={0.18}
                  icon={<HomeIcon aria-hidden="true" className="h-4 w-4 text-white/90" />}
                  label="HOME"
                  value={`${homeKw.toFixed(1)} kW`}
                />
                <TelemetryCircle
                  className="bottom-0 left-1/2 -translate-x-1/2"
                  delay={0.24}
                  highlight={excessKw > 0}
                  icon={
                    <BatteryCharging
                      aria-hidden="true"
                      className="h-4 w-4 text-emerald-300"
                    />
                  }
                  label="SURPLUS"
                  value={`${excessKw.toFixed(1)} kW`}
                />
              </div>
            </div>

            {/* Bottom Control Bar */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-5">
              <button
                type="button"
                onClick={() => setHour((prev) => (prev === 12 ? 19 : 12))}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#101619]/70 px-4 py-2 text-xs font-medium text-white shadow-sm backdrop-blur-md transition hover:bg-[#101619]/90 focus:outline-none focus:ring-2 focus:ring-white"
              >
                <Clock3 aria-hidden="true" className="h-3.5 w-3.5 text-[#F17837]" />
                <span>
                  จำลองเวลา {hour === 12 ? "12:00 น. (กลางวัน)" : "19:00 น. (หัวค่ำ)"}
                </span>
              </button>

              <Link
                href="#smart-home-3d"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#101619]/70 px-4 py-2 text-xs font-medium text-white shadow-sm backdrop-blur-md transition hover:bg-[#101619]/90 focus:outline-none focus:ring-2 focus:ring-white"
              >
                ดูแบบจำลอง 3 มิติ ↓
              </Link>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}

function TelemetryCircle({
  label,
  value,
  icon,
  className,
  delay = 0,
  highlight = false,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  className: string;
  delay?: number;
  highlight?: boolean;
}) {
  return (
    <div className={cn("absolute", className)}>
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 280, damping: 22, delay }}
        className={cn(
          "flex h-[110px] w-[110px] flex-col items-center justify-center rounded-full border text-center text-white shadow-[0_14px_34px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-transform hover:scale-105 sm:h-[124px] sm:w-[124px]",
          highlight
            ? "border-[#F17837]/60 bg-[#12191C]/72 ring-1 ring-[#F17837]/25"
            : "border-white/30 bg-[#12191C]/62",
        )}
      >
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white/80">
          {label}
        </span>
        <span className="my-1">{icon}</span>
        <span className="font-mono text-sm font-semibold tabular-nums text-white sm:text-base">
          {value}
        </span>
      </motion.div>
    </div>
  );
}

function buildDemoBillRows(
  audience: AnalysisAudience,
): StoredBillWorkspace["rows"] {
  const profile = {
    home: { baseKwh: 420, baseCost: 1810, stepKwh: 38, stepCost: 170 },
    shop: { baseKwh: 980, baseCost: 4550, stepKwh: 72, stepCost: 335 },
    business: { baseKwh: 1480, baseCost: 7020, stepKwh: 95, stepCost: 460 },
  }[audience];

  return ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"].map(
    (month, index) => ({
      id: `demo-${audience}-${month}`,
      month,
      energyKwh: String(
        profile.baseKwh +
          index * profile.stepKwh +
          (index === 3 ? profile.stepKwh : 0),
      ),
      totalCostThb: String(
        profile.baseCost +
          index * profile.stepCost +
          (index === 3 ? profile.stepCost : 0),
      ),
      authority: "PEA",
      meterMode: audience === "home" ? "normal" : "tou",
    }),
  );
}
