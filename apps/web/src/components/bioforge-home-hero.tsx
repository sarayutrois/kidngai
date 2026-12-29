"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MotionConfig, motion } from "framer-motion";
import { ArrowRight, BatteryCharging, Home as HomeIcon, SunMedium } from "lucide-react";
import { readActiveProject } from "@/lib/active-project";
import { analysisStorageChangedEvent } from "@/lib/analysis-storage";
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

export function BioForgeHomeHero({ fresh = false }: { fresh?: boolean }) {
  const [model, setModel] = useState<SmartHome3DDataModel>(() =>
    buildDemoSmartHome3DData("home"),
  );

  useEffect(() => {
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
        setModel(userModel ?? buildDemoSmartHome3DData("home"));
      } catch {
        setModel(buildDemoSmartHome3DData("home"));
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

  const hour = 13;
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
        <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-gradient-to-b from-[#0b2742] via-[#0b1929] to-[#060b12] shadow-[0_28px_80px_rgba(2,8,23,0.65)]">
          {/* Subtle architectural 3D sky ambience & warm sunlight glow behind house */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-28 h-[520px] w-[520px] rounded-full bg-amber-300/20 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 bottom-0 h-[360px] w-[360px] rounded-full bg-sky-500/15 blur-[110px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)",
              backgroundSize: "52px 52px",
            }}
          />

          <div className="relative z-10 grid items-center gap-6 px-6 py-10 sm:px-10 sm:py-12 lg:min-h-[560px] lg:grid-cols-[0.44fr_0.56fr] lg:gap-4 lg:px-14 lg:py-10">
            {/* Left Column: Clean Editorial Headline + SINGLE 3D Primary Button */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
              className="flex flex-col items-start space-y-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-slate-200 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F97316] shadow-[0_0_8px_#F97316]" />
                อ้างอิงอัตราค่าไฟ PEA / MEA · ใช้งานฟรี ไม่ต้องสมัคร
              </span>

              <div className="space-y-3.5">
                <h1
                  id="hero-title"
                  className="text-4xl font-bold leading-[1.15] tracking-tight text-white sm:text-5xl lg:text-[52px]"
                >
                  วางแผนค่าไฟ
                  <br />
                  <span className="bg-gradient-to-r from-[#FF9D5C] via-[#F97316] to-[#FBBF24] bg-clip-text text-transparent">
                    ให้เข้าใจง่าย
                  </span>
                </h1>
                <p className="max-w-md text-sm leading-7 text-slate-300 sm:text-[15px]">
                  จำลองการใช้ไฟบ้าน ร้านค้า และธุรกิจในรูปแบบ 3 มิติ
                  พร้อมคำนวณความคุ้มทุน TOU และ Solar จากข้อมูลจริงของคุณ
                </p>
              </div>

              {/* THE SINGLE 3D TACTILE CTA BUTTON */}
              <div className="pt-1">
                <Link
                  href="/analysis/load-data/appliances"
                  className="group relative inline-flex h-14 items-center justify-center gap-3 rounded-2xl border-t border-white/40 bg-gradient-to-b from-[#FF944D] to-[#EA580C] px-8 text-base font-semibold text-white shadow-[0_6px_0_#9A3412,0_18px_36px_rgba(249,115,22,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#FFA061] hover:to-[#F97316] hover:shadow-[0_8px_0_#9A3412,0_22px_42px_rgba(249,115,22,0.52)] active:translate-y-1 active:shadow-[0_2px_0_#9A3412,0_8px_20px_rgba(249,115,22,0.35)] focus:outline-none focus:ring-2 focus:ring-amber-300 focus:ring-offset-2 focus:ring-offset-[#0b1929]"
                >
                  <span>เริ่มวิเคราะห์ค่าไฟ</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>
              </div>

              {/* Quiet Non-Interactive 3-Metric Strip */}
              <div className="grid w-full max-w-md grid-cols-3 gap-4 border-t border-white/10 pt-5">
                <div>
                  <p className="text-[11px] text-slate-400">ระบบ Solar</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                    {model.solarSizeKwp.toFixed(1)} kWp
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">อัตราอ้างอิง</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                    PEA · MEA
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">แบบจำลอง</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-amber-300">
                    3D สด
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Right Column: Floating Transparent 3D House Studio Render */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, ease: "easeOut", delay: 0.08 }}
              className="relative flex items-center justify-center"
            >
              {/* Soft ground reflection ellipse under plinth */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-1/2 h-14 w-[78%] -translate-x-1/2 rounded-full bg-black/55 blur-2xl"
              />

              {/* Subtle decorative glowing sun orb matching 3D scene */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-[12%] top-[4%] h-14 w-14 rounded-full bg-gradient-to-br from-[#fef08a] to-[#f59e0b] opacity-90 shadow-[0_0_48px_rgba(251,191,36,0.65)] sm:h-16 sm:w-16"
              />

              <img
                src="/images/hero-house-3d.png"
                alt="แบบจำลองบ้านอัจฉริยะพลังงานแสงอาทิตย์ 3 มิติ KIDNGAI"
                className="relative z-10 h-auto w-full max-w-[760px] select-none object-contain drop-shadow-[0_26px_46px_rgba(0,0,0,0.62)]"
              />

              {/* Non-interactive frosted-glass 3D telemetry chips in outer corners */}
              <div className="pointer-events-none absolute left-1 top-3 z-20 hidden items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/75 px-3.5 py-2 backdrop-blur-md sm:flex">
                <SunMedium aria-hidden="true" className="h-4 w-4 text-amber-300" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Solar 13:00
                  </p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-white">
                    {solarKw.toFixed(1)} kW
                  </p>
                </div>
              </div>

              <div className="pointer-events-none absolute bottom-4 right-1 z-20 hidden items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/75 px-4 py-2.5 backdrop-blur-md sm:flex">
                <div className="flex items-center gap-1.5">
                  <HomeIcon aria-hidden="true" className="h-3.5 w-3.5 text-sky-300" />
                  <span className="font-mono text-xs text-slate-200">
                    {homeKw.toFixed(1)} kW
                  </span>
                </div>
                <span className="h-3.5 w-px bg-white/15" />
                <div className="flex items-center gap-1.5">
                  <BatteryCharging
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-emerald-300"
                  />
                  <span className="font-mono text-xs font-semibold text-emerald-300">
                    {excessKw > 0 ? `+${excessKw.toFixed(1)} kW` : "สมดุล"}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
