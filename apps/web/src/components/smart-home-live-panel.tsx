"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Car,
  Clock,
  Home,
  Info,
  LampCeiling,
  Moon,
  Pause,
  Play,
  PlugZap,
  RotateCcw,
  Sofa,
  Sun,
  UtensilsCrossed,
  Wind,
  X,
  Zap,
} from "lucide-react";
import type { ApplianceInput } from "@thai-energy-planner/shared-types";
import { readStoredApplianceWorkspace } from "@/lib/local-appliance-workspace";
import { analysisStorageChangedEvent } from "@/lib/analysis-storage";
import { cn } from "@/lib/utils";

type SmartHomeZone = {
  id: string;
  zoneLabel: string;
  applianceLabel: string;
  powerW: number;
  quantity: number;
  dutyCycle: number;
  startTime: string;
  endTime: string;
  category: string;
};

const defaultSmartHomeZones: SmartHomeZone[] = [
  {
    id: "zone-bedroom",
    zoneLabel: "ห้องนอนใหญ่",
    applianceLabel: "แอร์ Inverter 12,000 BTU",
    powerW: 1100,
    quantity: 1,
    dutyCycle: 0.65,
    startTime: "19:00",
    endTime: "06:00",
    category: "เครื่องปรับอากาศ",
  },
  {
    id: "zone-living",
    zoneLabel: "ห้องนั่งเล่น",
    applianceLabel: "แอร์ 18,000 BTU + สมาร์ททีวี",
    powerW: 1800,
    quantity: 1,
    dutyCycle: 0.65,
    startTime: "17:00",
    endTime: "22:00",
    category: "เครื่องปรับอากาศ",
  },
  {
    id: "zone-kitchen",
    zoneLabel: "ห้องครัว",
    applianceLabel: "ตู้เย็น 24 ชม. + หม้อหุงข้าว",
    powerW: 190,
    quantity: 1,
    dutyCycle: 0.55,
    startTime: "00:00",
    endTime: "00:00",
    category: "ตู้เย็น",
  },
  {
    id: "zone-laundry-ev",
    zoneLabel: "จุดชาร์จรถ / ซักล้าง",
    applianceLabel: "เครื่องซักผ้า & ปั๊มน้ำอัตโนมัติ",
    powerW: 870,
    quantity: 1,
    dutyCycle: 0.65,
    startTime: "19:00",
    endTime: "21:00",
    category: "เครื่องซักผ้า",
  },
  {
    id: "zone-lighting",
    zoneLabel: "ระบบแสงสว่าง",
    applianceLabel: "ไฟส่องสว่าง LED รอบบ้าน",
    powerW: 12,
    quantity: 10,
    dutyCycle: 1,
    startTime: "18:00",
    endTime: "23:00",
    category: "แสงสว่าง",
  },
];

const TOU_ON_PEAK_RATE = 5.79;
const TOU_OFF_PEAK_RATE = 2.63;

function inferZoneLabel(item: ApplianceInput, index: number): string {
  const text = `${item.name} ${item.category}`;
  if (text.includes("แอร์") || text.includes("ปรับอากาศ")) {
    return index === 0 ? "ห้องนอนหลัก" : "โซนห้องพักผ่อน";
  }
  if (
    text.includes("ตู้เย็น") ||
    text.includes("หม้อหุงข้าว") ||
    text.includes("ไมโครเวฟ") ||
    text.includes("ครัว")
  ) {
    return "โซนห้องครัว";
  }
  if (text.includes("ซัก") || text.includes("อบ") || text.includes("ปั๊ม")) {
    return "โซนซักล้าง / ปั๊มน้ำ";
  }
  if (text.includes("EV") || text.includes("ชาร์จ")) {
    return "โรงจอดรถ EV";
  }
  if (text.includes("ไฟ") || text.includes("LED") || text.includes("แสงสว่าง")) {
    return "ระบบแสงสว่าง";
  }
  if (text.includes("ทีวี") || text.includes("พัดลม") || text.includes("น้ำอุ่น")) {
    return "พื้นที่ส่วนกลาง";
  }
  return `โซนอุปกรณ์ #${index + 1}`;
}

function zoneFromAppliance(item: ApplianceInput, index: number): SmartHomeZone {
  const powerW = item.powerUnit === "kW" ? item.power * 1000 : item.power;
  return {
    id: `appliance-${index}-${item.name}`,
    zoneLabel: inferZoneLabel(item, index),
    applianceLabel:
      item.quantity > 1 ? `${item.name} × ${item.quantity}` : item.name,
    powerW,
    quantity: item.quantity,
    dutyCycle: item.dutyCycle,
    startTime: item.schedule.startTime,
    endTime: item.schedule.endTime,
    category: item.category,
  };
}

function parseHour(hhmm: string): number {
  const [hourText] = hhmm.split(":");
  const parsed = Number(hourText);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isHourInSchedule(hour: number, startTime: string, endTime: string) {
  if (startTime === endTime) return true;
  const start = parseHour(startTime);
  const end = parseHour(endTime);
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

function estimateSolarKwAtHour(hour: number): number {
  if (hour < 6 || hour >= 18) return 0;
  const normalized = (hour - 6) / 12;
  return Number((Math.sin(normalized * Math.PI) * 2.4).toFixed(2));
}

function ZoneIcon({ category, active }: { category: string; active: boolean }) {
  const iconClass = cn(
    "h-4 w-4 transition-colors",
    active ? "text-primary" : "text-muted-foreground",
  );
  if (category.includes("อากาศ") || category.includes("แอร์")) {
    return <Wind className={iconClass} />;
  }
  if (category.includes("ครัว") || category.includes("ตู้เย็น")) {
    return <UtensilsCrossed className={iconClass} />;
  }
  if (category.includes("ยานยนต์")) {
    return <Car className={iconClass} />;
  }
  if (category.includes("แสง")) {
    return <LampCeiling className={iconClass} />;
  }
  if (category.includes("ซัก") || category.includes("ปั๊ม")) {
    return <PlugZap className={iconClass} />;
  }
  return <Sofa className={iconClass} />;
}

function SmartHomeQueryOpener({ onOpen }: { onOpen: () => void }) {
  const searchParams = useSearchParams();
  const shouldOpen = searchParams.get("smarthome") === "1";

  useEffect(() => {
    if (shouldOpen) {
      onOpen();
    }
  }, [onOpen, shouldOpen]);

  return null;
}

const SMART_HOME_OPEN_EVENT = "kidngai:open-smarthome";

function useLiveHomeLoadKw(hour: number) {
  const [kw, setKw] = useState(0.95);

  useEffect(() => {
    const compute = () => {
      const workspace = readStoredApplianceWorkspace();
      const source =
        workspace && workspace.appliances.length > 0
          ? workspace.appliances.slice(0, 8).map(zoneFromAppliance)
          : defaultSmartHomeZones;
      const totalW = source.reduce((sum, zone) => {
        if (!isHourInSchedule(hour, zone.startTime, zone.endTime)) return sum;
        return sum + zone.powerW * zone.quantity * zone.dutyCycle;
      }, 0);
      setKw(Number((totalW / 1000).toFixed(2)));
    };
    compute();
    window.addEventListener(analysisStorageChangedEvent, compute);
    window.addEventListener("storage", compute);
    window.addEventListener("focus", compute);
    return () => {
      window.removeEventListener(analysisStorageChangedEvent, compute);
      window.removeEventListener("storage", compute);
      window.removeEventListener("focus", compute);
    };
  }, [hour]);

  return kw;
}

/**
 * Compact header trigger button rendered in the desktop top bar of AppShell.
 */
export function SmartHomeHeaderTrigger() {
  const liveKw = useLiveHomeLoadKw(19);

  return (
    <button
      aria-label="เปิดแผงจำลองโหลดบ้าน"
      className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground transition hover:border-foreground/25 hover:bg-muted/60"
      onClick={() => window.dispatchEvent(new CustomEvent(SMART_HOME_OPEN_EVENT))}
      type="button"
    >
      <Home aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
      <span>จำลองโหลดบ้าน</span>
      <span className="font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
        {liveKw.toFixed(2)} kW
      </span>
    </button>
  );
}

/**
 * Compact hero CTA button that always opens the Smart Home side drawer via DOM event.
 */
export function SmartHomeHeroLaunchButton() {
  return (
    <button
      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition hover:border-foreground/25 hover:bg-muted/60 focus:outline-none focus:ring-2 focus:ring-ring"
      onClick={() => window.dispatchEvent(new CustomEvent(SMART_HOME_OPEN_EVENT))}
      type="button"
    >
      <Home aria-hidden="true" className="h-4 w-4 text-primary" />
      ดูตัวอย่างการใช้ไฟในบ้าน
    </button>
  );
}

/**
 * Interactive glassmorphic Smart Home Energy HUD slide-over drawer.
 * Visualizes live room/zone energy status, solar generation, and TOU rate periods over 24 hours.
 */
export function SmartHomeLivePanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [hour, setHour] = useState(19);
  const [isWeekend, setIsWeekend] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [zones, setZones] = useState<SmartHomeZone[]>(defaultSmartHomeZones);
  const [hasCustomData, setHasCustomData] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  const loadZones = useCallback(() => {
    const workspace = readStoredApplianceWorkspace();
    if (workspace && workspace.appliances.length > 0) {
      setZones(workspace.appliances.slice(0, 8).map(zoneFromAppliance));
      setHasCustomData(workspace.mode === "user");
      return;
    }
    setZones(defaultSmartHomeZones);
    setHasCustomData(false);
  }, []);

  useEffect(() => {
    loadZones();
  }, [loadZones, isOpen]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setHour((prev) => (prev + 1) % 24);
    }, 1100);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const openPanel = useCallback(() => {
    loadZones();
    setIsOpen(true);
  }, [loadZones]);

  const closePanel = useCallback(() => {
    setIsOpen(false);
    if (
      typeof window !== "undefined" &&
      window.location.search.includes("smarthome=1")
    ) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePanel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closePanel, isOpen]);

  useEffect(() => {
    const handleOpenEvent = () => openPanel();
    window.addEventListener(SMART_HOME_OPEN_EVENT, handleOpenEvent);
    return () =>
      window.removeEventListener(SMART_HOME_OPEN_EVENT, handleOpenEvent);
  }, [openPanel]);

  const zoneStates = useMemo(() => {
    return zones.map((zone) => {
      const scheduled = isHourInSchedule(hour, zone.startTime, zone.endTime);
      const isActive =
        overrides[zone.id] !== undefined ? overrides[zone.id]! : scheduled;
      const effectiveWatts = isActive
        ? zone.powerW * zone.quantity * zone.dutyCycle
        : 0;
      return { zone, isActive, effectiveWatts };
    });
  }, [hour, overrides, zones]);

  const activeLoadKw = useMemo(
    () =>
      Number(
        (
          zoneStates.reduce((sum, entry) => sum + entry.effectiveWatts, 0) /
          1000
        ).toFixed(2),
      ),
    [zoneStates],
  );

  const maxZoneWatts = useMemo(
    () =>
      Math.max(
        500,
        ...zones.map((zone) => zone.powerW * zone.quantity * zone.dutyCycle),
      ),
    [zones],
  );

  const isOnPeak = !isWeekend && hour >= 9 && hour < 22;
  const activeRate = isOnPeak ? TOU_ON_PEAK_RATE : TOU_OFF_PEAK_RATE;
  const solarKw = estimateSolarKwAtHour(hour);
  const gridImportKw = Number(Math.max(0, activeLoadKw - solarKw).toFixed(2));
  const solarSurplusKw = Number(Math.max(0, solarKw - activeLoadKw).toFixed(2));
  const hourlyCostThb = Number((gridImportKw * activeRate).toFixed(2));
  const potentialHourlySavingThb = isOnPeak
    ? Number((gridImportKw * (TOU_ON_PEAK_RATE - TOU_OFF_PEAK_RATE)).toFixed(2))
    : 0;
  const formattedHour = `${String(hour).padStart(2, "0")}:00 น.`;
  const activeCount = zoneStates.filter((entry) => entry.isActive).length;

  return (
    <>
      <Suspense fallback={null}>
        <SmartHomeQueryOpener onOpen={openPanel} />
      </Suspense>

      {/* Floating Bottom-Right Quick Launcher (mobile & tablet only; desktop uses top bar trigger) */}
      {!isOpen ? (
        <button
          aria-label="เปิดหน้าต่างจำลองโหลดบ้านด้านข้าง"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-lg border border-border bg-foreground px-3.5 py-2 text-xs font-medium text-background shadow-float transition hover:opacity-90 lg:hidden print:hidden"
          onClick={openPanel}
          type="button"
        >
          <Home className="h-3.5 w-3.5" />
          <span>จำลองโหลด</span>
          <span className="font-mono text-[11px] opacity-80">
            {activeLoadKw.toFixed(2)} kW
          </span>
        </button>
      ) : null}

      {/* Slide-Over Home Load Drawer */}
      {isOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end print:hidden">
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-foreground/30 backdrop-blur-sm transition-opacity"
            onClick={closePanel}
          />

          <aside
            aria-label="แผงจำลองการใช้ไฟในบ้านรายชั่วโมง"
            aria-modal="true"
            role="dialog"
            className="relative z-50 flex h-full w-full max-w-md flex-col border-l border-border bg-card text-foreground shadow-float"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {hasCustomData
                    ? "ข้อมูลเครื่องใช้ไฟฟ้าจากบ้านของคุณ"
                    : "ชุดข้อมูลตัวอย่างสำหรับการทดลอง"}
                </p>
                <h2 className="mt-0.5 text-base font-semibold text-foreground">
                  จำลองการใช้ไฟในบ้านรายชั่วโมง
                </h2>
              </div>
              <button
                aria-label="ปิดแผงจำลองโหลดบ้าน"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground"
                onClick={closePanel}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* Interactive 24-Hour Time Scrubber & TOU Period */}
              <div className="select-none rounded-xl border border-border bg-muted/35 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    <span className="font-mono text-lg font-semibold tabular-nums text-foreground">
                      {formattedHour}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium",
                      isOnPeak
                        ? "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                        : "border-primary/25 bg-primary/10 text-primary",
                    )}
                  >
                    {isOnPeak ? (
                      <>
                        <Zap className="h-3 w-3" />
                        On-Peak (~{TOU_ON_PEAK_RATE} บ./หน่วย)
                      </>
                    ) : (
                      <>
                        <Moon className="h-3 w-3" />
                        Off-Peak (~{TOU_OFF_PEAK_RATE} บ./หน่วย)
                      </>
                    )}
                  </span>
                </div>

                <input
                  aria-label="เลือกชั่วโมงจำลอง (0-23 น.)"
                  className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-border accent-primary"
                  max={23}
                  min={0}
                  onChange={(event) => {
                    setIsPlaying(false);
                    setHour(Number(event.target.value));
                  }}
                  type="range"
                  value={hour}
                />
                <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
                  <span>00:00</span>
                  <span>09:00 (เริ่ม Peak)</span>
                  <span>18:00</span>
                  <span>22:00 (Off-Peak)</span>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex rounded-lg border border-border bg-card p-0.5 text-[11px]">
                    <button
                      className={cn(
                        "rounded-md px-2.5 py-1 font-medium transition",
                        !isWeekend
                          ? "bg-foreground text-background"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                      onClick={() => setIsWeekend(false)}
                      type="button"
                    >
                      วันทำงาน (จ.-ศ.)
                    </button>
                    <button
                      className={cn(
                        "rounded-md px-2.5 py-1 font-medium transition",
                        isWeekend
                          ? "bg-foreground text-background"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                      onClick={() => setIsWeekend(true)}
                      type="button"
                    >
                      วันหยุด (ส.-อา.)
                    </button>
                  </div>

                  <button
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition",
                      isPlaying
                        ? "border-amber-600/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                        : "border-border bg-card text-foreground hover:bg-muted",
                    )}
                    onClick={() => setIsPlaying((playing) => !playing)}
                    type="button"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3 w-3" /> หยุด
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" /> เล่นจำลอง 24 ชม.
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Energy Summary Row */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-border bg-background p-3 text-center">
                  <Sun className="mx-auto h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    ผลิตจาก Solar
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">
                    {solarKw.toFixed(2)} kW
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-3 text-center">
                  <Home className="mx-auto h-4 w-4 text-foreground" />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    บ้านกำลังใช้ไฟ
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">
                    {activeLoadKw.toFixed(2)} kW
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-3 text-center">
                  <Zap className="mx-auto h-4 w-4 text-primary" />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {solarSurplusKw > 0 ? "ไฟ Solar เหลือ" : "ค่าไฟขณะนี้"}
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-primary">
                    {solarSurplusKw > 0
                      ? `+${solarSurplusKw.toFixed(2)} kW`
                      : `${hourlyCostThb.toFixed(2)} บ./ชม.`}
                  </p>
                </div>
              </div>

              {/* Zone-by-Zone Interactive Appliance Cards */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-foreground">
                    สถานะแยกตามโซนบ้าน ({activeCount}/{zones.length} โซนเปิดอยู่)
                  </p>
                  {Object.keys(overrides).length > 0 ? (
                    <button
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                      onClick={() => setOverrides({})}
                      type="button"
                    >
                      <RotateCcw className="h-3 w-3" /> รีเซ็ตสวิตช์
                    </button>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">
                      กดที่รายการเพื่อลองเปิด/ปิด
                    </span>
                  )}
                </div>

                <div className="grid gap-2">
                  {zoneStates.map(({ zone, isActive, effectiveWatts }) => {
                    const barWidth = isActive
                      ? Math.min(100, Math.max(8, (effectiveWatts / maxZoneWatts) * 100))
                      : 0;
                    return (
                      <button
                        key={zone.id}
                        className={cn(
                          "group w-full rounded-xl border p-3 text-left transition",
                          isActive
                            ? "border-primary/35 bg-background hover:border-primary/60"
                            : "border-border/70 bg-muted/30 opacity-75 hover:opacity-100",
                        )}
                        onClick={() =>
                          setOverrides((current) => ({
                            ...current,
                            [zone.id]: !isActive,
                          }))
                        }
                        type="button"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={cn(
                                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                                isActive
                                  ? "border-primary/25 bg-primary/10"
                                  : "border-border bg-card",
                              )}
                            >
                              <ZoneIcon
                                active={isActive}
                                category={zone.category}
                              />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-foreground">
                                {zone.zoneLabel}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {zone.applianceLabel} ·{" "}
                                {zone.startTime === zone.endTime
                                  ? "24 ชม."
                                  : `${zone.startTime}-${zone.endTime}`}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <span
                              className={cn(
                                "inline-block rounded-md px-2 py-0.5 text-[10px] font-medium",
                                isActive
                                  ? "bg-primary/10 text-primary"
                                  : "bg-muted text-muted-foreground",
                              )}
                            >
                              {isActive ? "กำลังทำงาน" : "ปิดอยู่"}
                            </span>
                            <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-foreground">
                              {Math.round(effectiveWatts).toLocaleString("th-TH")}{" "}
                              W
                            </p>
                          </div>
                        </div>

                        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-300",
                              isOnPeak ? "bg-amber-600" : "bg-primary",
                            )}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Tip */}
              <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-xs leading-6 text-muted-foreground">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Info className="h-3.5 w-3.5 text-primary" /> ข้อแนะนำสำหรับช่วง{" "}
                  {formattedHour}
                </p>
                <p className="mt-1">
                  {isOnPeak
                    ? `ขณะนี้เป็นช่วง On-Peak หากย้ายเครื่องใช้ไฟฟ้าหนักไปใช้หลัง 22:00 น. จะลดค่าไฟลงได้ประมาณ ${potentialHourlySavingThb.toFixed(2)} บาท/ชั่วโมง`
                    : "ขณะนี้เป็นช่วง Off-Peak ค่าไฟถูกกว่าช่วงกลางวันกว่าครึ่ง เหมาะสำหรับซักผ้า อบผ้า ชาร์จ EV หรือเปิดแอร์"}
                </p>
              </div>
            </div>

            {/* Quick Navigation Footer */}
            <div className="grid grid-cols-3 gap-2 border-t border-border bg-background p-3 text-center text-xs">
              <Link
                className="rounded-lg border border-border bg-card px-2 py-2 font-medium text-foreground transition hover:bg-muted"
                href="/analysis/load-data/appliances"
                onClick={closePanel}
              >
                แก้เครื่องใช้ไฟฟ้า
              </Link>
              <Link
                className="rounded-lg bg-primary px-2 py-2 font-medium text-primary-foreground transition hover:bg-primary/90"
                href="/analysis/scenarios"
                onClick={closePanel}
              >
                เทียบ TOU
              </Link>
              <Link
                className="rounded-lg border border-border bg-card px-2 py-2 font-medium text-foreground transition hover:bg-muted"
                href="/analysis/solar"
                onClick={closePanel}
              >
                ประเมิน Solar
              </Link>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
