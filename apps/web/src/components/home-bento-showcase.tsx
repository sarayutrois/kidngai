"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Home,
  Building2,
  Store,
  Car,
  Sparkles,
  Sun,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const springPop = {
  type: "spring" as const,
  stiffness: 290,
  damping: 22,
  mass: 0.85,
};

type ScenarioTabId = "home" | "office" | "shop" | "ev";

const scenarioTabs: Array<{
  id: ScenarioTabId;
  label: string;
  badge: string;
  icon: typeof Home;
  headline: string;
  description: string;
  savingsPerMonth: string;
  paybackYears: string;
  recommendedPlan: string;
  insight: string;
  href: string;
  ctaLabel: string;
  bars: Array<{ hour: string; pct: number; zone: "off" | "solar" | "peak" }>;
}> = [
  {
    id: "home",
    label: "บ้านพักอาศัย",
    badge: "RESIDENTIAL · PEA / MEA",
    icon: Home,
    headline: "บ้าน 2 ห้องนอน ลดค่าไฟได้เกือบครึ่งด้วย Solar + TOU",
    description:
      "วิเคราะห์โหลดแอร์ช่วงเย็นและกลางคืน เทียบขนาดระบบ Solar 3–5 kWp พร้อมจุดคุ้มทุนและแนวทางย้ายโหลดไปช่วง Off-Peak",
    savingsPerMonth: "฿1,840",
    paybackYears: "4.8 ปี",
    recommendedPlan: "Solar 5 kWp + TOU",
    insight: "ย้ายเครื่องซักผ้า + เปิดโหมดประหยัดแอร์หลัง 22:00 น. ลดเพิ่ม ฿662/เดือน",
    href: "/analysis/new",
    ctaLabel: "เริ่มคำนวณสำหรับบ้านพักอาศัย",
    bars: [
      { hour: "00", pct: 26, zone: "off" },
      { hour: "03", pct: 22, zone: "off" },
      { hour: "06", pct: 34, zone: "off" },
      { hour: "09", pct: 56, zone: "solar" },
      { hour: "11", pct: 86, zone: "solar" },
      { hour: "13", pct: 96, zone: "solar" },
      { hour: "15", pct: 80, zone: "solar" },
      { hour: "17", pct: 64, zone: "peak" },
      { hour: "19", pct: 92, zone: "peak" },
      { hour: "21", pct: 78, zone: "peak" },
      { hour: "23", pct: 44, zone: "off" },
    ],
  },
  {
    id: "office",
    label: "โฮมออฟฟิศ",
    badge: "DAYTIME LOAD · HIGH SELF-CONSUMPTION",
    icon: Building2,
    headline: "ทำงานกลางวัน ใช้ไฟตรงจากแผง Solar คุ้มที่สุด",
    description:
      "โหลดแอร์และคอมพิวเตอร์ช่วง 09:00–17:00 ตรงกับช่วงแดดแรงพอดี ทำให้ใช้ไฟที่ผลิตได้เองสูงกว่า 75% และคืนทุนไวกว่าปกติ",
    savingsPerMonth: "฿3,420",
    paybackYears: "3.7 ปี",
    recommendedPlan: "Solar 5–8 kWp (On-Grid)",
    insight: "Self-Consumption สูงถึง 78% แทบไม่ต้องพึ่งแบตเตอรี่ในช่วงเริ่มต้น",
    href: "/analysis/solar/config",
    ctaLabel: "ประเมินความคุ้มทุนโฮมออฟฟิศ",
    bars: [
      { hour: "00", pct: 18, zone: "off" },
      { hour: "03", pct: 16, zone: "off" },
      { hour: "06", pct: 28, zone: "off" },
      { hour: "09", pct: 78, zone: "solar" },
      { hour: "11", pct: 94, zone: "solar" },
      { hour: "13", pct: 100, zone: "solar" },
      { hour: "15", pct: 92, zone: "solar" },
      { hour: "17", pct: 68, zone: "peak" },
      { hour: "19", pct: 36, zone: "peak" },
      { hour: "21", pct: 26, zone: "peak" },
      { hour: "23", pct: 20, zone: "off" },
    ],
  },
  {
    id: "shop",
    label: "ร้านค้า / คาเฟ่",
    badge: "SMALL BUSINESS · 12-MONTH SEASONAL",
    icon: Store,
    headline: "คุมต้นทุนค่าไฟร้านค้าช่วงหน้าร้อนและวันหยุด",
    description:
      "รองรับบิลค่าไฟธุรกิจขนาดเล็ก เทียบค่าไฟรายฤดูกาลทั้ง 12 เดือน และคำนวณผลกระทบของตู้แช่ เครื่องชงกาแฟ และแอร์เชิงพาณิชย์",
    savingsPerMonth: "฿4,950",
    paybackYears: "3.4 ปี",
    recommendedPlan: "Solar 10 kWp (3 เฟส)",
    insight: "เดือน เม.ย.–พ.ค. แดดแรงและโหลดแอร์พุ่ง ช่วยตัดยอดบิลช่วงพีคได้ตรงจุด",
    href: "/analysis/load-data/bills",
    ctaLabel: "กรอกบิลร้านค้าเพื่อประเมิน",
    bars: [
      { hour: "00", pct: 28, zone: "off" },
      { hour: "03", pct: 26, zone: "off" },
      { hour: "06", pct: 46, zone: "off" },
      { hour: "09", pct: 84, zone: "solar" },
      { hour: "11", pct: 98, zone: "solar" },
      { hour: "13", pct: 100, zone: "solar" },
      { hour: "15", pct: 95, zone: "solar" },
      { hour: "17", pct: 82, zone: "peak" },
      { hour: "19", pct: 62, zone: "peak" },
      { hour: "21", pct: 34, zone: "peak" },
      { hour: "23", pct: 28, zone: "off" },
    ],
  },
  {
    id: "ev",
    label: "บ้านที่มีรถ EV",
    badge: "OFF-PEAK CHARGING · TOU OPTIMIZER",
    icon: Car,
    headline: "ชาร์จ EV ช่วง Off-Peak ลดต้นทุนค่าชาร์จได้เกือบ 50%",
    description:
      "วางแผนเวลาชาร์จหลัง 22:00 น. และวันเสาร์-อาทิตย์ คำนวณจุดคุ้มทุนค่าเปลี่ยนมิเตอร์ TOU อย่างแม่นยำตามอัตรา PEA/MEA",
    savingsPerMonth: "฿2,180",
    paybackYears: "1.2 เดือน",
    recommendedPlan: "มิเตอร์ TOU + ตั้งเวลาชาร์จ",
    insight: "ค่าเปลี่ยนมิเตอร์ TOU คืนทุนภายในไม่กี่เดือนเมื่อชาร์จ EV สัปดาห์ละ 2–3 ครั้ง",
    href: "/analysis/scenarios",
    ctaLabel: "เปรียบเทียบ Normal vs TOU",
    bars: [
      { hour: "00", pct: 92, zone: "off" },
      { hour: "03", pct: 86, zone: "off" },
      { hour: "06", pct: 38, zone: "off" },
      { hour: "09", pct: 42, zone: "solar" },
      { hour: "11", pct: 48, zone: "solar" },
      { hour: "13", pct: 52, zone: "solar" },
      { hour: "15", pct: 46, zone: "solar" },
      { hour: "17", pct: 58, zone: "peak" },
      { hour: "19", pct: 66, zone: "peak" },
      { hour: "21", pct: 54, zone: "peak" },
      { hour: "23", pct: 96, zone: "off" },
    ],
  },
];

const trajectoryNodes = [
  {
    step: "1",
    label: "กรอกบิลค่าไฟ",
    impact: "รู้ค่าเฉลี่ยจริง",
    saving: "0%",
    x: 8,
    y: 80,
    color: "from-sky-400 to-cyan-500",
  },
  {
    step: "2",
    label: "จำลองโหลด 24 ชม.",
    impact: "เห็นช่วง Peak",
    saving: "-8%",
    x: 25,
    y: 72,
    color: "from-cyan-400 to-teal-400",
  },
  {
    step: "3",
    label: "เปลี่ยนมิเตอร์ TOU",
    impact: "ลดเรตกลางคืน",
    saving: "-18%",
    x: 44,
    y: 58,
    color: "from-teal-400 to-emerald-400",
  },
  {
    step: "4",
    label: "ย้ายโหลด Off-Peak",
    impact: "ชาร์จ EV / ซักผ้า",
    saving: "-26%",
    x: 62,
    y: 42,
    color: "from-emerald-400 to-amber-400",
  },
  {
    step: "5",
    label: "ติด Solar 5 kWp",
    impact: "ผลิตไฟใช้กลางวัน",
    saving: "-49%",
    x: 79,
    y: 26,
    color: "from-amber-400 to-orange-500",
  },
  {
    step: "6",
    label: "Solar + แบตเตอรี่",
    impact: "สำรองไฟครบวงจร",
    saving: "-65%",
    x: 89,
    y: 16,
    color: "from-orange-500 to-rose-500",
  },
];

export function HomeBentoShowcase() {
  const [activeTabId, setActiveTabId] = useState<ScenarioTabId>("home");
  const [selectedNodeIdx, setSelectedNodeIdx] = useState<number>(4);

  const activeScenario =
    scenarioTabs.find((tab) => tab.id === activeTabId) ?? scenarioTabs[0]!;
  const selectedTrajectory =
    trajectoryNodes[selectedNodeIdx] ?? trajectoryNodes[4]!;

  return (
    <MotionConfig reducedMotion="user">
    <section
      aria-labelledby="bento-showcase-heading"
      className="relative mt-16 space-y-12"
    >
      {/* Subtle Ambient Glow Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-[#F17837]/15 blur-[110px]" />
        <div className="absolute bottom-24 left-0 h-72 w-72 rounded-full bg-emerald-500/12 blur-[110px]" />
        <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-sky-500/10 blur-[110px]" />
      </div>

      {/* Section Header */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={springPop}
        className="max-w-2xl"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F17837]/30 bg-[#F17837]/10 px-3 py-1 text-xs font-medium text-[#F17837]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          BENTO ENERGY EXPERIENCE
        </span>
        <h2
          id="bento-showcase-heading"
          className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          ครบทุกเครื่องมือวางแผนค่าไฟ{" "}
          <span className="text-[#F17837]">ในมุมมองเดียว</span>
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          สลับดูตัวอย่างสถานการณ์ตามประเภทบ้านและธุรกิจ พร้อมกราฟและตัวเลขความคุ้มทุนที่คำนวณจากอัตราค่าไฟจริง
        </p>
      </motion.div>

      {/* 1. Interactive Tabbed Glass Showcase (ZeBeyond-style Case Switcher) */}
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={springPop}
        className="overflow-hidden rounded-[28px] border border-border/80 bg-card/75 shadow-xl backdrop-blur-xl dark:border-white/[0.12] dark:bg-[#141C24]/75"
      >
        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label="เลือกประเภทสถานที่เพื่อดูตัวอย่างการประหยัดค่าไฟ"
          className="grid grid-cols-2 border-b border-border/80 bg-muted/40 p-1.5 dark:border-white/[0.08] dark:bg-white/[0.03] sm:grid-cols-4"
        >
          {scenarioTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTabId(tab.id)}
                className={cn(
                  "relative flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring sm:text-sm",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId="bento-active-tab-pill"
                    transition={springPop}
                    className="absolute inset-0 rounded-2xl border border-[#F17837]/35 bg-background shadow-sm dark:border-white/15 dark:bg-white/[0.09]"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "relative z-10 h-4 w-4",
                    isActive ? "text-[#F17837]" : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Animated Tab Panel */}
        <div className="p-6 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeScenario.id}
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="grid gap-8 lg:grid-cols-12 lg:items-center"
            >
              {/* Left Info */}
              <div className="space-y-5 lg:col-span-6">
                <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-emerald-600 dark:text-emerald-300">
                  {activeScenario.badge}
                </span>
                <h3 className="text-xl font-bold leading-snug text-foreground sm:text-2xl">
                  {activeScenario.headline}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {activeScenario.description}
                </p>

                {/* 3 Glass Mini KPIs */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-border/70 bg-background/60 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
                    <p className="text-[11px] text-muted-foreground">
                      ประหยัดเฉลี่ย
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-emerald-500 sm:text-xl">
                      {activeScenario.savingsPerMonth}
                    </p>
                    <p className="text-[10px] text-muted-foreground">ต่อเดือน</p>
                  </div>
                  <div className="rounded-2xl border border-border/70 bg-background/60 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
                    <p className="text-[11px] text-muted-foreground">
                      จุดคุ้มทุน
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-[#F17837] sm:text-xl">
                      {activeScenario.paybackYears}
                    </p>
                    <p className="text-[10px] text-muted-foreground">โดยประมาณ</p>
                  </div>
                  <div className="rounded-2xl border border-border/70 bg-background/60 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
                    <p className="text-[11px] text-muted-foreground">
                      แผนแนะนำ
                    </p>
                    <p className="mt-1 text-xs font-bold leading-tight text-foreground sm:text-sm">
                      {activeScenario.recommendedPlan}
                    </p>
                  </div>
                </div>

                <Link
                  href={activeScenario.href}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F17837] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#F17837]/25 transition hover:bg-[#ff8949]"
                >
                  {activeScenario.ctaLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              {/* Right Staggered 24h Glass Chart */}
              <div className="rounded-2xl border border-border/70 bg-muted/40 p-5 dark:border-white/[0.08] dark:bg-[#0B1117]/80 lg:col-span-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground">
                    โปรไฟล์โหลด 24 ชม. (ตัวอย่าง)
                  </span>
                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-sky-400" />
                      Off-Peak
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      Solar
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#F17837]" />
                      On-Peak
                    </span>
                  </div>
                </div>

                <div className="flex h-40 items-end gap-2">
                  {activeScenario.bars.map((bar, idx) => (
                    <div
                      key={`${activeScenario.id}-${bar.hour}`}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <div className="flex w-full flex-1 items-end">
                        <motion.div
                          initial={{ scaleY: 0, opacity: 0 }}
                          animate={{ scaleY: 1, opacity: 1 }}
                          transition={{
                            ...springPop,
                            delay: idx * 0.035,
                          }}
                          style={{
                            height: `${bar.pct}%`,
                            transformOrigin: "bottom",
                          }}
                          className={cn(
                            "w-full rounded-t-lg bg-gradient-to-t",
                            bar.zone === "solar"
                              ? "from-emerald-500/35 to-emerald-400"
                              : bar.zone === "peak"
                                ? "from-[#F17837]/35 to-[#F17837]"
                                : "from-sky-500/35 to-sky-400",
                          )}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {bar.hour}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-700 dark:text-sky-200">
                  {activeScenario.insight}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      {/* 2. Sequential Pop-In Energy Optimization Curve (clean single card, zero clutter) */}
      <div className="overflow-hidden rounded-[28px] border border-border/80 bg-card/75 p-6 shadow-xl backdrop-blur-xl md:p-8 dark:border-white/[0.12] dark:bg-[#131B23]/80">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              STEP-BY-STEP SAVINGS
            </span>
            <h3 className="mt-2.5 text-xl font-bold text-foreground sm:text-2xl">
              ค่อยๆ ลดค่าไฟเป็นขั้นบันได — เห็นผลชัดทุกสเต็ป
            </h3>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-[#F17837]/30 bg-[#F17837]/10 px-3.5 py-1.5 text-xs font-semibold text-[#F17837] sm:self-auto">
            <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              ขั้นที่ {selectedTrajectory.step}: {selectedTrajectory.label} ·{" "}
              {selectedTrajectory.impact} ({selectedTrajectory.saving})
            </span>
          </div>
        </div>

        <div>

          {/* Desktop Rising Curve with Staggered Pop Nodes */}
          <div className="relative hidden h-56 w-full md:block">
            <svg
              viewBox="0 0 1000 220"
              className="h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="kidngai-curve-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="50%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#F17837" />
                </linearGradient>
              </defs>
              <motion.path
                d="M 80 176 C 260 165, 420 130, 620 92 C 760 64, 850 42, 930 30"
                fill="none"
                stroke="url(#kidngai-curve-grad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.4 }}
                whileInView={{ pathLength: 1, opacity: 1 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>

            {trajectoryNodes.map((node, idx) => {
              const isSelected = idx === selectedNodeIdx;
              return (
                <div
                  key={node.step}
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <motion.button
                    type="button"
                    onClick={() => setSelectedNodeIdx(idx)}
                    initial={{ opacity: 0, scale: 0.45, y: 18 }}
                    whileInView={{ opacity: 1, scale: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{
                      type: "spring",
                      stiffness: 340,
                      damping: 18,
                      delay: 0.12 + idx * 0.11,
                    }}
                    whileHover={{ scale: 1.12, y: -4 }}
                    className="group flex flex-col items-center focus:outline-none"
                  >
                    <div
                      className={cn(
                        "flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-bold text-white shadow-lg transition-shadow",
                        node.color,
                        isSelected
                          ? "ring-4 ring-[#F17837]/35"
                          : "opacity-90 group-hover:opacity-100",
                      )}
                    >
                      {node.saving}
                    </div>
                    <div className="mt-2 whitespace-nowrap rounded-lg border border-border/70 bg-background/90 px-2.5 py-1 text-center text-[11px] font-semibold text-foreground shadow-sm backdrop-blur dark:border-white/10 dark:bg-[#101820]/90">
                      {node.label}
                    </div>
                  </motion.button>
                </div>
              );
            })}
          </div>

          {/* Mobile Compact Pop-In List */}
          <div className="grid grid-cols-2 gap-3 md:hidden">
            {trajectoryNodes.map((node, idx) => (
              <motion.button
                key={node.step}
                type="button"
                onClick={() => setSelectedNodeIdx(idx)}
                initial={{ opacity: 0, scale: 0.88, y: 12 }}
                whileInView={{ opacity: 1, scale: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  ...springPop,
                  delay: idx * 0.06,
                }}
                className={cn(
                  "rounded-2xl border p-3 text-left transition",
                  idx === selectedNodeIdx
                    ? "border-[#F17837]/60 bg-[#F17837]/10"
                    : "border-border/70 bg-background/50 dark:border-white/10",
                )}
              >
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F17837]">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  ขั้น {node.step} · {node.saving}
                </span>
                <p className="mt-1 text-xs font-semibold text-foreground">
                  {node.label}
                </p>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </section>
    </MotionConfig>
  );
}
