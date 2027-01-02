"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarRange,
  ChevronDown,
  ChevronRight,
  Clock3,
  Gauge,
  Moon,
  ReceiptText,
  Sun,
  Sunrise,
  Sunset,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  annotateHourlyLoadTrend,
  type HourlyLoadInputRow,
  type HourlyLoadPoint,
  type HourlyTrendDirection,
} from "@/lib/hourly-load-trend";

export type HourlyLoadDashboardProps = {
  hasAppliances: boolean;
  displayedEstimatedBillThb: number;
  displayedMonthlyKwh: number;
  rawMonthlyKwh: number;
  displayedDailyKwh: number;
  displayedPeakKw: number;
  activeBillScaleFactor: number;
  quickBillMatchPercent: number | null;
  billBenchmark: { monthCount: number; avgKwh: number } | null;
  billMatchPercent: number | null;
  peakBreakdown: {
    onPeakKwh: number;
    offPeakKwh: number;
    onPeakPercent: number;
    offPeakPercent: number;
  };
  chartData: HourlyLoadInputRow[];
  simulationDays: number;
  isFullMonthWindow: boolean;
  onSelectFullMonth: () => void;
  onSelectWeekly: () => void;
};

function formatNum(value: number) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(
    Number.isFinite(value) ? value : 0,
  );
}

function barFillForTrend(trend: HourlyTrendDirection): string {
  switch (trend) {
    case "up":
      return "url(#trendBarUp)";
    case "flat_high":
      return "url(#trendBarFlatHigh)";
    case "down":
      return "url(#trendBarDown)";
    case "flat_low":
    default:
      return "url(#trendBarFlatLow)";
  }
}

function barStrokeForTrend(trend: HourlyTrendDirection): string {
  switch (trend) {
    case "up":
      return "#4ADE80";
    case "flat_high":
      return "#34D399";
    case "down":
      return "#FB7185";
    case "flat_low":
    default:
      return "#F87171";
  }
}

function TrendHourlyLoadTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: HourlyLoadPoint }>;
}) {
  if (!active || !payload?.length || !payload[0]?.payload) return null;
  const point = payload[0].payload;
  const nextHour = `${String((point.hourIndex + 1) % 24).padStart(2, "0")}:00`;
  const isUp = point.trend === "up";
  const isDown = point.trend === "down";
  const deltaSign = point.deltaKw > 0 ? "+" : "";

  return (
    <div className="rounded-xl border border-slate-600/70 bg-slate-950/95 px-3.5 py-2.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-4">
        <span className="font-mono font-bold text-white">
          {point.hour}–{nextHour} น.
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            point.isOnPeak
              ? "bg-orange-500/20 text-orange-300 ring-1 ring-orange-400/35"
              : "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/35"
          }`}
        >
          {point.periodLabel}
        </span>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-4">
        <span className="font-mono text-base font-bold text-white">
          {formatNum(point.loadKw)} kW
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
            isUp
              ? "bg-emerald-500/20 text-emerald-300"
              : isDown
                ? "bg-rose-500/20 text-rose-300"
                : point.isRising
                  ? "bg-emerald-500/15 text-emerald-200"
                  : "bg-rose-500/15 text-rose-200"
          }`}
        >
          {isUp ? (
            <>
              <TrendingUp className="h-3 w-3" />
              ขึ้น {deltaSign}
              {formatNum(point.deltaKw)} kW
            </>
          ) : isDown ? (
            <>
              <TrendingDown className="h-3 w-3" />
              ลง {formatNum(point.deltaKw)} kW
            </>
          ) : point.isRising ? (
            "━ คงที่ (สูงกว่าเฉลี่ย)"
          ) : (
            "━ คงที่ (ต่ำกว่าเฉลี่ย)"
          )}
        </span>
      </div>
      <p className="mt-1.5 text-[11px] text-slate-300">
        อัตรา TOU ประมาณ {point.isOnPeak ? "5.79" : "2.63"} บาท/หน่วย
      </p>
    </div>
  );
}

function findBestAvgLabelRatio(points: HourlyLoadPoint[]): number {
  if (points.length < 6) return 0.5;
  let bestIndex = Math.floor(points.length / 2);
  let bestLocalMax = Number.POSITIVE_INFINITY;
  let bestCenterDist = Number.POSITIVE_INFINITY;
  const start = 3;
  const end = Math.min(20, points.length - 2);
  const center = Math.floor(points.length / 2);
  for (let i = start; i <= end; i += 1) {
    const localMax = Math.max(
      points[i - 1]?.loadKw ?? 0,
      points[i]?.loadKw ?? 0,
      points[i + 1]?.loadKw ?? 0,
    );
    const centerDist = Math.abs(i - center);
    if (
      localMax < bestLocalMax - 0.01 ||
      (Math.abs(localMax - bestLocalMax) <= 0.01 && centerDist < bestCenterDist)
    ) {
      bestLocalMax = localMax;
      bestCenterDist = centerDist;
      bestIndex = i;
    }
  }
  return (bestIndex + 0.5) / points.length;
}

function AvgLineLabel({
  viewBox,
  text,
  ratio,
}: {
  viewBox?:
    | {
        x?: number | undefined;
        y?: number | undefined;
        width?: number | undefined;
      }
    | undefined;
  text: string;
  ratio: number;
}) {
  const vx = viewBox?.x;
  const vy = viewBox?.y;
  const vw = viewBox?.width;
  if (typeof vx !== "number" || typeof vy !== "number" || typeof vw !== "number") {
    return null;
  }
  const pillWidth = Math.max(88, text.length * 6.4 + 16);
  const pillHeight = 20;
  const minX = vx + 6;
  const maxX = Math.max(minX, vx + vw - pillWidth - 6);
  const pillX = Math.min(maxX, Math.max(minX, vx + vw * ratio - pillWidth / 2));
  const pillY = Math.max(4, vy - 24);

  return (
    <g pointerEvents="none">
      <rect
        x={pillX}
        y={pillY}
        width={pillWidth}
        height={pillHeight}
        rx={7}
        fill="#0B1522"
        fillOpacity={0.92}
        stroke="#38BDF8"
        strokeWidth={1}
      />
      <text
        x={pillX + pillWidth / 2}
        y={pillY + 13.5}
        textAnchor="middle"
        fill="#7DD3FC"
        fontSize={11}
        fontWeight={600}
      >
        {text}
      </text>
    </g>
  );
}

function PeakCalloutShape({
  cx,
  cy,
  peakKw,
  hourIndex,
}: {
  cx?: number | undefined;
  cy?: number | undefined;
  peakKw: number;
  hourIndex: number;
}) {
  if (typeof cx !== "number" || typeof cy !== "number") return null;
  const label = `Peak ${formatNum(peakKw)} kW`;
  const pillWidth = Math.max(92, label.length * 6.8 + 18);
  const pillHeight = 24;
  // Clamp horizontally so the badge never clips past left or right chart edges
  let pillX = cx - pillWidth / 2;
  if (hourIndex <= 2) pillX = Math.max(cx - 16, 4);
  if (hourIndex >= 21) pillX = cx - pillWidth + 16;
  const pillY = Math.max(2, cy - pillHeight - 10);

  return (
    <g pointerEvents="none">
      <line
        x1={cx}
        x2={cx}
        y1={cy - 4}
        y2={pillY + pillHeight}
        stroke="#FDBA74"
        strokeWidth={1.25}
        strokeOpacity={0.75}
      />
      <circle
        cx={cx}
        cy={cy}
        r={7}
        fill="#F97316"
        fillOpacity={0.28}
      />
      <circle
        cx={cx}
        cy={cy}
        r={4}
        fill="#F97316"
        stroke="#FFFFFF"
        strokeWidth={1.8}
      />
      <rect
        x={pillX}
        y={pillY}
        width={pillWidth}
        height={pillHeight}
        rx={8}
        fill="#1E1B18"
        fillOpacity={0.94}
        stroke="#FB923C"
        strokeWidth={1.25}
      />
      <text
        x={pillX + pillWidth / 2}
        y={pillY + 15.5}
        textAnchor="middle"
        fill="#FFEDD5"
        fontSize={11}
        fontWeight={700}
      >
        {label}
      </text>
    </g>
  );
}

function CostDonutRing({
  percent,
  subLabel,
  hasData,
}: {
  percent: number;
  subLabel: string;
  hasData: boolean;
}) {
  const clamped = hasData ? Math.min(100, Math.max(0, Math.round(percent))) : 0;
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-[62px] w-[62px] shrink-0 items-center justify-center">
      <svg
        width="62"
        height="62"
        viewBox="0 0 62 62"
        className="-rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="costDonutGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="55%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#FACC15" />
          </linearGradient>
        </defs>
        <circle
          cx="31"
          cy="31"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-orange-500/20"
          strokeWidth="5.5"
        />
        {hasData ? (
          <circle
            cx="31"
            cy="31"
            r={radius}
            fill="none"
            stroke="url(#costDonutGrad)"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-[12px] font-bold tabular-nums text-foreground">
          {hasData ? `${clamped}%` : "—"}
        </span>
        <span className="mt-0.5 text-[9px] font-medium text-muted-foreground">
          {subLabel}
        </span>
      </div>
    </div>
  );
}

function PeakArcGauge({
  percent,
  hasData,
}: {
  percent: number;
  hasData: boolean;
}) {
  const clamped = hasData ? Math.min(100, Math.max(0, percent)) : 0;
  // Semi-circle path from (9, 44) to (67, 44), radius 29
  const arcLen = Math.PI * 29;
  const dashOffset = arcLen - (clamped / 100) * arcLen;

  return (
    <div className="flex shrink-0 flex-col items-center justify-center">
      <div className="relative h-[46px] w-[76px]">
        <svg
          width="76"
          height="46"
          viewBox="0 0 76 46"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="peakGaugeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#22C55E" />
              <stop offset="48%" stopColor="#FACC15" />
              <stop offset="78%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#F43F5E" />
            </linearGradient>
          </defs>
          <path
            d="M 9 41 A 29 29 0 0 1 67 41"
            fill="none"
            stroke="currentColor"
            className="text-slate-500/25"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {hasData ? (
            <path
              d="M 9 41 A 29 29 0 0 1 67 41"
              fill="none"
              stroke="url(#peakGaugeGrad)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={arcLen}
              strokeDashoffset={dashOffset}
            />
          ) : null}
        </svg>
        <div className="absolute inset-x-0 bottom-0 flex justify-center">
          <AlertTriangle
            className={`h-4 w-4 ${
              clamped >= 70
                ? "text-rose-400"
                : clamped >= 40
                  ? "text-amber-400"
                  : "text-emerald-400"
            }`}
          />
        </div>
      </div>
      <span className="-mt-0.5 text-[10px] font-semibold text-amber-500 dark:text-amber-300">
        Peak
      </span>
    </div>
  );
}

export function HourlyLoadDashboard({
  hasAppliances,
  displayedEstimatedBillThb,
  displayedMonthlyKwh,
  rawMonthlyKwh,
  displayedDailyKwh,
  displayedPeakKw,
  activeBillScaleFactor,
  quickBillMatchPercent,
  billBenchmark,
  billMatchPercent,
  peakBreakdown,
  chartData,
  simulationDays,
  isFullMonthWindow,
  onSelectFullMonth,
  onSelectWeekly,
}: HourlyLoadDashboardProps) {
  const [showWindowSettings, setShowWindowSettings] = useState(false);

  const analytics = useMemo(
    () => annotateHourlyLoadTrend(chartData),
    [chartData],
  );
  const avgLabelRatio = useMemo(
    () => findBestAvgLabelRatio(analytics.points),
    [analytics.points],
  );
  const hasChartLoad =
    hasAppliances && analytics.points.some((row) => row.loadKw > 0);
  const costBadgePercent =
    quickBillMatchPercent !== null
      ? quickBillMatchPercent
      : peakBreakdown.onPeakPercent;
  const costBadgeLabel = quickBillMatchPercent !== null ? "ตรงบิล" : "On-Peak";

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border/80 bg-card p-4 shadow-panel md:p-6 dark:border-cyan-500/25 dark:bg-gradient-to-b dark:from-[#111923] dark:via-[#0e1620] dark:to-[#0b121a] dark:shadow-[0_22px_54px_rgba(0,0,0,0.48)]">
      {/* Subtle ambient corner glow in dark mode */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 hidden h-64 w-64 rounded-full bg-orange-500/10 blur-3xl dark:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-10 hidden h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl dark:block"
      />

      {/* Section Header */}
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FF944D] to-[#EA580C] text-white shadow-[0_0_16px_rgba(249,115,22,0.45)]">
            <Zap className="h-4 w-4 fill-current" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground md:text-xl">
              3. สรุปค่าไฟและกราฟการใช้ไฟ 24 ชั่วโมง
            </h2>
            <p className="mt-0.5 text-xs font-medium text-muted-foreground sm:text-sm">
              สรุปค่าใช้จ่ายและพลังงานจากรายการเครื่องใช้ไฟฟ้าที่เลือก
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <button
            type="button"
            aria-expanded={showWindowSettings}
            onClick={() => setShowWindowSettings((prev) => !prev)}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/5 px-3 text-[11px] font-medium text-foreground transition hover:border-orange-400/70 hover:bg-orange-500/10 dark:border-orange-400/35 dark:bg-slate-900/70"
          >
            {showWindowSettings ? (
              <ChevronDown className="h-3.5 w-3.5 text-orange-400" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-orange-400" />
            )}
            <span>
              ตั้งค่าช่วงวันจำลองเพิ่มเติม ·{" "}
              {isFullMonthWindow
                ? `เต็มเดือน (${simulationDays} วัน)`
                : `รายสัปดาห์ (${simulationDays} วัน)`}
            </span>
          </button>
          <span className="inline-flex items-center rounded-full border border-border/80 bg-muted/50 px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground dark:border-white/10 dark:bg-white/[0.04]">
            {activeBillScaleFactor !== 1
              ? `ปรับสเกล ×${activeBillScaleFactor.toFixed(2)} ตามค่าไฟจริง`
              : "คำนวณจากเรทบ้านอยู่อาศัย PEA"}
          </span>
        </div>
      </div>

      {/* 4 Glowing Gradient-Border KPI Cards */}
      <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Monthly Cost */}
        <div className="rounded-2xl border border-orange-500/45 bg-orange-500/[0.04] p-4 shadow-[0_0_24px_rgba(249,115,22,0.08)] dark:border-orange-400/55 dark:bg-gradient-to-br dark:from-[#261b14]/95 dark:via-[#171920]/95 dark:to-[#101821]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500/20 text-orange-500 dark:text-orange-400">
                <ReceiptText className="h-3.5 w-3.5" />
              </span>
              <p className="text-xs font-semibold text-foreground">
                ค่าไฟประมาณ/เดือน
              </p>
            </div>
            {hasChartLoad && analytics.sparklinePoints.length > 1 ? (
              <svg
                width="50"
                height="20"
                viewBox="0 0 50 20"
                aria-hidden="true"
                className="shrink-0"
              >
                {analytics.sparklinePoints.slice(1).map((pt, idx) => {
                  const prev = analytics.sparklinePoints[idx]!;
                  return (
                    <line
                      key={idx}
                      x1={prev.x + 1}
                      y1={prev.y}
                      x2={pt.x + 1}
                      y2={pt.y}
                      stroke={pt.trend === "up" ? "#4ADE80" : "#FB7185"}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>
            ) : null}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {hasAppliances
                  ? `~฿${displayedEstimatedBillThb.toLocaleString("th-TH")}`
                  : "—"}
              </p>
              <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                {activeBillScaleFactor !== 1
                  ? `ปรับสเกล ×${activeBillScaleFactor.toFixed(2)}`
                  : "คำนวณจากเรทบ้านอยู่อาศัย PEA"}
              </p>
            </div>
            <CostDonutRing
              percent={costBadgePercent}
              subLabel={costBadgeLabel}
              hasData={hasChartLoad}
            />
          </div>
        </div>

        {/* Card 2: Total Monthly kWh */}
        <div className="rounded-2xl border border-cyan-500/45 bg-cyan-500/[0.04] p-4 shadow-[0_0_24px_rgba(6,182,212,0.08)] dark:border-cyan-400/55 dark:bg-gradient-to-br dark:from-[#0f222e]/95 dark:via-[#111c26]/95 dark:to-[#101821]">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-600 dark:text-cyan-300">
              <BarChart3 className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-semibold text-foreground">
              ใช้ไฟรวมต่อเดือน (หน่วย)
            </p>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {hasAppliances ? `${formatNum(displayedMonthlyKwh)} kWh` : "—"}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {activeBillScaleFactor !== 1
                  ? `เดิม ${formatNum(rawMonthlyKwh)} kWh`
                  : "แบ่งช่วง 3 ชม. (เขียวขึ้น · แดงลง)"}
              </p>
            </div>
            <div
              className="flex h-12 shrink-0 items-end gap-1 pb-0.5"
              aria-hidden="true"
            >
              {(analytics.miniBars.length
                ? analytics.miniBars
                : Array.from({ length: 8 }, (_, idx) => ({
                    label: String(idx),
                    avgKw: 0,
                    ratio: 0.25,
                    trend: "up" as const,
                  }))
              ).map((bar) => {
                const heightPx = hasChartLoad
                  ? Math.max(8, Math.round(bar.ratio * 42))
                  : 10;
                return (
                  <div
                    key={bar.label}
                    className="relative flex h-[44px] w-1.5 items-end overflow-hidden rounded-full bg-slate-500/20"
                  >
                    <span
                      className={`w-full rounded-full transition-all duration-300 ${
                        !hasChartLoad
                          ? "bg-slate-400/40"
                          : bar.trend === "up"
                            ? "bg-gradient-to-t from-emerald-500 to-green-300 shadow-[0_0_8px_rgba(74,222,128,0.6)]"
                            : "bg-gradient-to-t from-rose-600 to-rose-300 shadow-[0_0_8px_rgba(251,113,133,0.6)]"
                      }`}
                      style={{ height: `${heightPx}px` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Card 3: Daily Average kWh + Load Factor Slider Bar */}
        <div className="rounded-2xl border border-emerald-500/45 bg-emerald-500/[0.04] p-4 shadow-[0_0_24px_rgba(16,185,129,0.08)] dark:border-emerald-400/55 dark:bg-gradient-to-br dark:from-[#10241c]/95 dark:via-[#111e1f]/95 dark:to-[#101821]">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300">
              <Clock3 className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-semibold text-foreground">
              ใช้ไฟเฉลี่ยต่อวัน
            </p>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums text-foreground">
            {hasAppliances ? `${formatNum(displayedDailyKwh)} kWh/วัน` : "—"}
          </p>
          <div className="mt-3" title="ความสม่ำเสมอของโหลด (Load Factor = เฉลี่ย ÷ พีค)">
            <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-muted-foreground">
              <span>ความสม่ำเสมอโหลด</span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-300">
                {hasChartLoad ? `${analytics.loadFactorPct}%` : "—"}
              </span>
            </div>
            <div className="relative h-2 w-full rounded-full bg-slate-500/25">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-green-400 to-lime-300 shadow-[0_0_10px_rgba(74,222,128,0.55)] transition-all duration-300"
                style={{
                  width: `${hasChartLoad ? analytics.loadFactorPct : 0}%`,
                }}
              />
              {hasChartLoad ? (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-lime-300 shadow-[0_0_10px_rgba(190,242,100,0.9)]"
                  style={{
                    left: `${Math.min(97, Math.max(3, analytics.loadFactorPct))}%`,
                  }}
                />
              ) : null}
            </div>
          </div>
        </div>

        {/* Card 4: Peak kW + Speedometer Arc Gauge */}
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/[0.04] p-4 shadow-[0_0_24px_rgba(244,63,94,0.08)] dark:border-rose-400/50 dark:bg-gradient-to-br dark:from-[#261720]/95 dark:via-[#1a1820]/95 dark:to-[#101821]">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-500/20 text-rose-500 dark:text-rose-300">
              <Gauge className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-semibold text-foreground">
              ไฟพีคสูงสุด (kW)
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {hasAppliances ? `${formatNum(displayedPeakKw)} kW` : "—"}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {analytics.peakPoint
                  ? `พีคช่วงเวลา ${analytics.peakPoint.hour} น.`
                  : "เทียบเกณฑ์บ้าน 1 เฟส ~5 kW"}
              </p>
            </div>
            <PeakArcGauge
              percent={analytics.peakCapacityPct}
              hasData={hasChartLoad}
            />
          </div>
        </div>
      </div>

      {/* Existing Bill Benchmark Progress Bar (when user saved bills) */}
      {billBenchmark && hasAppliances ? (
        <div className="relative mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-foreground">
              เทียบเป้าหมายค่าเฉลี่ยบิลจริง ({billBenchmark.monthCount} เดือน:{" "}
              {formatNum(billBenchmark.avgKwh)} kWh/เดือน)
            </span>
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
              จัดได้ {formatNum(rawMonthlyKwh)} kWh/เดือน · ใกล้เคียง{" "}
              {formatNum(billMatchPercent ?? 0)}%
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-background/80 ring-1 ring-border">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round((rawMonthlyKwh / billBenchmark.avgKwh) * 100))}%`,
              }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {rawMonthlyKwh < billBenchmark.avgKwh * 0.85
              ? `ยังขาดอยู่ราว ${formatNum(billBenchmark.avgKwh - rawMonthlyKwh)} kWh/เดือน — ลองเพิ่มอุปกรณ์ที่เปิดประจำหรือขยายชั่วโมงแอร์`
              : rawMonthlyKwh > billBenchmark.avgKwh * 1.15
                ? `สูงกว่าค่าเฉลี่ยบิลอยู่ ${formatNum(rawMonthlyKwh - billBenchmark.avgKwh)} kWh/เดือน — ลองลดชั่วโมงใช้งานหรือ Duty Cycle`
                : "ปริมาณไฟรวมใกล้เคียงบิลจริงมากแล้ว พร้อมบันทึกเพื่อปรับสเกลเทียบต่อได้ทันที"}
          </p>
        </div>
      ) : null}

      {/* On-Peak / Off-Peak Glowing Pill Strip */}
      {hasChartLoad ? (
        <div className="relative mt-4 flex flex-wrap items-center gap-2 text-xs tabular-nums">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/45 bg-orange-500/12 px-3 py-1 font-medium text-amber-800 shadow-[0_0_16px_rgba(249,115,22,0.12)] dark:text-[#FF9E66]">
            <span className="h-2 w-2 rounded-full bg-[#F97316] shadow-[0_0_6px_#F97316]" />
            ช่วง On-Peak (จ.–ศ. 09:00–22:00 น.):{" "}
            {formatNum(peakBreakdown.onPeakPercent)}% (
            {formatNum(peakBreakdown.onPeakKwh)} kWh/วัน)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/45 bg-cyan-500/12 px-3 py-1 font-medium text-cyan-800 shadow-[0_0_16px_rgba(34,211,238,0.12)] dark:text-[#67E8F9]">
            <span className="h-2 w-2 rounded-full bg-[#22D3EE] shadow-[0_0_6px_#22D3EE]" />
            ช่วง Off-Peak (กลางคืน + ส.–อา. ทั้งวัน):{" "}
            {formatNum(peakBreakdown.offPeakPercent)}% (
            {formatNum(peakBreakdown.offPeakKwh)} kWh/วัน)
          </span>
        </div>
      ) : null}

      {/* Main 24-Hour Glowing Trend Bar Chart Panel */}
      <div className="relative mt-3.5 rounded-2xl border border-border/80 bg-gradient-to-b from-card to-muted/20 p-3 md:p-4 dark:border-cyan-400/35 dark:bg-gradient-to-b dark:from-[#0f1722]/95 dark:to-[#0a111a]/95 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_32px_rgba(6,182,212,0.08)]">
        {/* Celestial Day / Night Timeline Bar */}
        <div
          aria-hidden="true"
          className="mb-2 flex items-center gap-2 pl-[58px] pr-[14px]"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-800/15 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
            <Moon className="h-3.5 w-3.5" />
          </span>
          <div className="h-1 flex-1 rounded-full bg-gradient-to-r from-indigo-400/60 via-cyan-400/80 to-sky-300" />
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-sky-600 ring-1 ring-sky-400/40 dark:bg-sky-500/25 dark:text-sky-200 dark:shadow-[0_0_12px_rgba(56,189,248,0.45)]">
            <Sunrise className="h-3.5 w-3.5" />
          </span>
          <div className="h-1 flex-1 rounded-full bg-gradient-to-r from-sky-300 via-emerald-300 to-amber-300" />
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-500 ring-1 ring-amber-400/50 dark:bg-amber-400/25 dark:text-yellow-200 dark:shadow-[0_0_14px_rgba(250,204,21,0.55)]">
            <Sun className="h-4 w-4" />
          </span>
          <div className="h-1 flex-1 rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-orange-500" />
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500/20 text-orange-500 ring-1 ring-orange-400/50 dark:bg-orange-500/25 dark:text-orange-200 dark:shadow-[0_0_12px_rgba(249,115,22,0.5)]">
            <Sunset className="h-3.5 w-3.5" />
          </span>
          <div className="h-1 flex-1 rounded-full bg-gradient-to-r from-orange-500/80 via-slate-500/60 to-indigo-400/60" />
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-800/15 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
            <Moon className="h-3.5 w-3.5" />
          </span>
        </div>

        {/* Glowing Green-Up / Red-Down 24h Bar Chart */}
        <div className="h-[315px] w-full">
          {hasChartLoad ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.points}
                margin={{ top: 34, right: 14, left: 0, bottom: 4 }}
                barCategoryGap="24%"
              >
                <defs>
                  <linearGradient id="trendBarUp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4ADE80" stopOpacity={0.95} />
                    <stop offset="55%" stopColor="#22C55E" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="#15803D" stopOpacity={0.14} />
                  </linearGradient>
                  <linearGradient
                    id="trendBarFlatHigh"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#34D399" stopOpacity={0.76} />
                    <stop offset="55%" stopColor="#10B981" stopOpacity={0.38} />
                    <stop offset="100%" stopColor="#047857" stopOpacity={0.1} />
                  </linearGradient>
                  <linearGradient id="trendBarDown" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FB7185" stopOpacity={0.95} />
                    <stop offset="55%" stopColor="#EF4444" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="#991B1B" stopOpacity={0.14} />
                  </linearGradient>
                  <linearGradient
                    id="trendBarFlatLow"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#F87171" stopOpacity={0.72} />
                    <stop offset="55%" stopColor="#E11D48" stopOpacity={0.34} />
                    <stop offset="100%" stopColor="#881337" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="hsl(var(--chart-grid))"
                  strokeDasharray="3 4"
                  strokeOpacity={0.35}
                  vertical={false}
                />
                <ReferenceArea
                  x1="09:00"
                  x2="21:00"
                  fill="#F97316"
                  fillOpacity={0.09}
                  ifOverflow="extendDomain"
                />
                <ReferenceLine
                  x="09:00"
                  stroke="#FB923C"
                  strokeDasharray="4 4"
                  strokeOpacity={0.6}
                />
                <ReferenceLine
                  x="22:00"
                  stroke="#FB923C"
                  strokeDasharray="4 4"
                  strokeOpacity={0.6}
                />
                {analytics.avgKw > 0 ? (
                  <ReferenceLine
                    y={analytics.avgKw}
                    stroke="#38BDF8"
                    strokeDasharray="4 4"
                    strokeOpacity={0.9}
                    ifOverflow="extendDomain"
                    label={(props: {
                      viewBox?:
                        | {
                            x?: number | undefined;
                            y?: number | undefined;
                            width?: number | undefined;
                          }
                        | undefined;
                    }) => (
                      <AvgLineLabel
                        viewBox={props.viewBox}
                        text={`เฉลี่ย ${formatNum(analytics.avgKw)} kW`}
                        ratio={avgLabelRatio}
                      />
                    )}
                  />
                ) : null}
                <XAxis
                  axisLine={false}
                  dataKey="hour"
                  interval={2}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                />
                <YAxis
                  axisLine={false}
                  domain={[
                    0,
                    (dataMax: number) =>
                      Math.max(0.5, Math.ceil(dataMax * 1.24 * 10) / 10),
                  ]}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  unit=" kW"
                  width={58}
                />
                <Tooltip
                  cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                  content={<TrendHourlyLoadTooltip />}
                />
                <Bar
                  dataKey="loadKw"
                  radius={[7, 7, 2, 2]}
                  maxBarSize={24}
                  isAnimationActive={false}
                >
                  {analytics.points.map((point) => (
                    <Cell
                      key={point.hour}
                      fill={barFillForTrend(point.trend)}
                      stroke={barStrokeForTrend(point.trend)}
                      strokeWidth={1.15}
                    />
                  ))}
                </Bar>
                {analytics.peakPoint ? (
                  <ReferenceDot
                    x={analytics.peakPoint.hour}
                    y={analytics.peakPoint.loadKw}
                    r={0}
                    isFront
                    shape={(props: { cx?: number; cy?: number }) => (
                      <PeakCalloutShape
                        cx={props.cx}
                        cy={props.cy}
                        peakKw={analytics.peakPoint!.loadKw}
                        hourIndex={analytics.peakPoint!.hourIndex}
                      />
                    )}
                  />
                ) : null}
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              กราฟจะแสดงเมื่อข้อมูลเครื่องใช้ไฟฟ้าครบ
            </div>
          )}
        </div>
      </div>

      {/* Trend & TOU Legend Footer */}
      <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-full border border-emerald-400 bg-emerald-500/40" />
            แนวโน้มขึ้น / โหลดสูง (เขียว)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-rose-700 dark:text-rose-300">
            <span className="h-2.5 w-2.5 rounded-full border border-rose-400 bg-rose-500/40" />
            แนวโน้มลง / โหลดลด (แดง)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-3.5 rounded-sm border border-orange-400/50 bg-orange-500/20" />
            พื้นที่ On-Peak 09:00–22:00 น. (5.79 บ./หน่วย)
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px]">
          <span className="h-0 w-4 border-t border-dashed border-sky-400" />
          ค่าเฉลี่ยโหลด {formatNum(analytics.avgKw)} kW
        </span>
      </div>

      {/* Collapsible Simulation Window Settings Drawer */}
      <div className="relative mt-4 rounded-xl border border-border bg-card/60 px-4 py-2.5 text-sm dark:border-white/[0.08] dark:bg-slate-900/55">
        <button
          type="button"
          aria-expanded={showWindowSettings}
          onClick={() => setShowWindowSettings((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 text-left text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <span>
            ตั้งค่าช่วงวันจำลองเพิ่มเติม · ค่าเริ่มต้น: เต็มเดือน (
            {simulationDays} วัน)
          </span>
          {showWindowSettings ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          )}
        </button>
        {showWindowSettings ? (
          <div className="mt-3 flex flex-col gap-3 border-t border-border/60 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              ตั้งเวลาแค่ 1 สัปดาห์ ระบบจะขยายเป็นรูปแบบการใช้ไฟเต็มเดือน (
              {simulationDays} วัน) ให้โดยอัตโนมัติ
            </p>
            <div
              aria-label="ช่วงวันจำลอง Load Profile"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-background/80 p-1 text-xs"
              role="group"
            >
              <CalendarRange className="ml-1.5 h-3.5 w-3.5 text-primary" />
              <button
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  isFullMonthWindow
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                onClick={onSelectFullMonth}
                type="button"
              >
                เต็มเดือน (31 วัน · แนะนำ)
              </button>
              <button
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  !isFullMonthWindow
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                onClick={onSelectWeekly}
                type="button"
              >
                รายสัปดาห์ (7 วัน)
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
