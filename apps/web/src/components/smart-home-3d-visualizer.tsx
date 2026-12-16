"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Box,
  Car,
  Cpu,
  Gauge,
  Home,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sofa,
  Sun,
  Sunset,
  UtensilsCrossed,
  Wind,
  Zap,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  activeProjectChangedEvent,
  readActiveProject,
} from "@/lib/active-project";
import { analysisStorageChangedEvent } from "@/lib/analysis-storage";
import { readStoredApplianceWorkspace } from "@/lib/local-appliance-workspace";
import {
  readStoredBillWorkspace,
  storedBillWorkspaceMatchesProject,
} from "@/lib/local-bill-workspace";
import {
  localLoadProfileChangedEvent,
  localLoadProfileMatchesProject,
  readLocalLoadProfileSnapshot,
} from "@/lib/local-load-profile";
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
import {
  createSmartHomeThreeScene,
  type CameraAngleId,
  type RoomId,
} from "./smart-home-3d-scene";

const CAMERA_LABELS: Record<CameraAngleId, string> = {
  iso: "มุมมาตรฐาน",
  left: "ด้านซ้าย",
  right: "ด้านขวา",
  top: "มุมสูง",
};

const ROOM_ICONS: Record<RoomId, typeof Wind> = {
  bedroom: Wind,
  living: Sofa,
  kitchen: UtensilsCrossed,
  garage: Car,
};

const INVERTER_EFFICIENCY = 0.97;
const ON_PEAK_RATE = 5.79;
const OFF_PEAK_RATE = 2.63;

/**
 * Interactive Three.js WebGL 3D Architectural Smart Home Energy Visualizer.
 * Connects to the user's real appliance workspace, load profile, bills, and Solar sizing when available,
 * with a clean toggle to switch between the user's home data and the sample house.
 */
export function SmartHome3DVisualizer() {
  const [camera, setCamera] = useState<CameraAngleId>("iso");
  const [hour, setHour] = useState(13);
  const [isWeekend, setIsWeekend] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [webglReady, setWebglReady] = useState(true);
  const [overrides, setOverrides] = useState<Partial<Record<RoomId, boolean>>>(
    {},
  );
  const [userModel, setUserModel] = useState<SmartHome3DDataModel | null>(null);
  const [dataMode, setDataMode] = useState<"user" | "demo">("demo");
  const userExplicitChoiceRef = useRef(false);

  const demoModel = useMemo(() => buildDemoSmartHome3DData(), []);

  const loadUserHomeData = useCallback(() => {
    try {
      const projectId = readActiveProject(window.localStorage)?.id;
      const applianceWorkspace = readStoredApplianceWorkspace();
      const rawProfile = readLocalLoadProfileSnapshot();
      const loadProfile = localLoadProfileMatchesProject(rawProfile, projectId)
        ? rawProfile
        : null;
      const rawBills = readStoredBillWorkspace();
      const billWorkspace = storedBillWorkspaceMatchesProject(
        rawBills,
        projectId,
      )
        ? rawBills
        : null;
      const solarAnalysis = readStoredSolarAnalysis(
        window.localStorage,
        projectId,
      );
      const solarAssumptions = readStoredSolarAssumptions(
        window.localStorage,
        projectId,
      );

      const nextUserModel = buildUserSmartHome3DData({
        applianceWorkspace,
        loadProfile,
        solarAnalysis,
        solarAssumptions,
        billWorkspace,
      });

      setUserModel(nextUserModel);
      if (!userExplicitChoiceRef.current) {
        setDataMode(nextUserModel ? "user" : "demo");
      }
    } catch {
      setUserModel(null);
    }
  }, []);

  useEffect(() => {
    loadUserHomeData();
    window.addEventListener("storage", loadUserHomeData);
    window.addEventListener("focus", loadUserHomeData);
    window.addEventListener(analysisStorageChangedEvent, loadUserHomeData);
    window.addEventListener(localLoadProfileChangedEvent, loadUserHomeData);
    window.addEventListener(activeProjectChangedEvent, loadUserHomeData);
    return () => {
      window.removeEventListener("storage", loadUserHomeData);
      window.removeEventListener("focus", loadUserHomeData);
      window.removeEventListener(analysisStorageChangedEvent, loadUserHomeData);
      window.removeEventListener(
        localLoadProfileChangedEvent,
        loadUserHomeData,
      );
      window.removeEventListener(activeProjectChangedEvent, loadUserHomeData);
    };
  }, [loadUserHomeData]);

  const isShowingUserData = dataMode === "user" && userModel !== null;
  const activeModel = isShowingUserData ? userModel : demoModel;

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const sceneControllerRef =
    useRef<ReturnType<typeof createSmartHomeThreeScene>>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setHour((prev) => (prev + 1) % 24);
    }, 1250);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const applyPreset = useCallback((nextHour: number, weekend = false) => {
    setIsPlaying(false);
    setHour(nextHour);
    setIsWeekend(weekend);
    setOverrides({});
  }, []);

  const selectDataMode = useCallback((nextMode: "user" | "demo") => {
    userExplicitChoiceRef.current = true;
    setDataMode(nextMode);
    setOverrides({});
  }, []);

  const roomStates = useMemo(() => {
    return activeModel.rooms.map((room) => {
      const scheduledWatts = isWeekend
        ? (room.weekendHourlyWatts[hour] ?? 0)
        : (room.weekdayHourlyWatts[hour] ?? 0);
      const hasCapability = room.ratedWatts > 0;
      const scheduledOn = scheduledWatts > 0;
      const overrideVal = overrides[room.id];
      const isOn = hasCapability
        ? overrideVal !== undefined
          ? overrideVal
          : scheduledOn
        : false;
      const activeWatts = !isOn
        ? 0
        : scheduledWatts > 0
          ? scheduledWatts
          : room.ratedWatts;
      return {
        ...room,
        icon: ROOM_ICONS[room.id],
        hasCapability,
        isOn,
        activeWatts,
      };
    });
  }, [activeModel.rooms, hour, isWeekend, overrides]);

  const totalLoadKw = Number(
    (
      roomStates.reduce((sum, room) => sum + room.activeWatts, 0) / 1000
    ).toFixed(2),
  );
  const solarDcKw = estimateSolarDcKwForPeak(hour, activeModel.solarPeakDcKw);
  const inverterAcKw = Number((solarDcKw * INVERTER_EFFICIENCY).toFixed(2));
  const isDaytime = solarDcKw > 0.05;
  const isOnPeak = !isWeekend && hour >= 9 && hour < 22;
  const tariffRate = isOnPeak ? ON_PEAK_RATE : OFF_PEAK_RATE;
  const gridImportKw = Number(Math.max(0, totalLoadKw - inverterAcKw).toFixed(2));
  const gridExportKw = Number(Math.max(0, inverterAcKw - totalLoadKw).toFixed(2));
  const hourlyCostThb = Number((gridImportKw * tariffRate).toFixed(2));
  const formattedHour = `${String(hour).padStart(2, "0")}:00 น.`;
  const roomMap = Object.fromEntries(
    roomStates.map((room) => [room.id, room]),
  ) as Record<RoomId, (typeof roomStates)[number]>;
  const activeRoomsCount = roomStates.filter((r) => r.isOn).length;
  const equippedRoomsCount = roomStates.filter((r) => r.hasCapability).length;

  const toggleRoom = (id: RoomId) => {
    const current = roomMap[id];
    if (!current.hasCapability) return;
    setOverrides((prev) => ({ ...prev, [id]: !current.isOn }));
  };

  // Mount Three.js WebGL scene once on client
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    const controller = createSmartHomeThreeScene(host);
    if (!controller) {
      setWebglReady(false);
      return;
    }
    sceneControllerRef.current = controller;
    setWebglReady(true);

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => controller.resize())
        : null;
    observer?.observe(host);

    return () => {
      observer?.disconnect();
      controller.dispose();
      sceneControllerRef.current = null;
    };
  }, []);

  // Sync Three.js lighting, appliance glow, & particle flows with UI state
  useEffect(() => {
    sceneControllerRef.current?.updateState({
      hour,
      isWeekend,
      isDaytime,
      isOnPeak,
      solarDcKw,
      inverterAcKw,
      totalLoadKw,
      gridImportKw,
      gridExportKw,
      activeRooms: {
        bedroom: roomMap.bedroom.isOn,
        living: roomMap.living.isOn,
        kitchen: roomMap.kitchen.isOn,
        garage: roomMap.garage.isOn,
      },
      roomWatts: {
        bedroom: roomMap.bedroom.activeWatts,
        living: roomMap.living.activeWatts,
        kitchen: roomMap.kitchen.activeWatts,
        garage: roomMap.garage.activeWatts,
      },
    });
  }, [
    gridExportKw,
    gridImportKw,
    hour,
    inverterAcKw,
    isDaytime,
    isOnPeak,
    isWeekend,
    roomMap.bedroom.activeWatts,
    roomMap.bedroom.isOn,
    roomMap.garage.activeWatts,
    roomMap.garage.isOn,
    roomMap.kitchen.activeWatts,
    roomMap.kitchen.isOn,
    roomMap.living.activeWatts,
    roomMap.living.isOn,
    solarDcKw,
    totalLoadKw,
  ]);

  // Sync camera preset button clicks
  const selectCameraPreset = (viewKey: CameraAngleId) => {
    setCamera(viewKey);
    sceneControllerRef.current?.setPresetCamera(viewKey);
  };

  return (
    <section
      aria-labelledby="smart-home-3d-title"
      className="relative text-foreground"
      id="smart-home-3d"
    >
      {/* Top Header & Camera Controls (Generous Open Whitespace) */}
      <div className="mx-auto w-full max-w-7xl px-4 md:px-6 lg:px-8">
        <div className="flex flex-col gap-5 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              แบบจำลอง 3 มิติ
            </p>
            <h2
              className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground md:text-3xl"
              id="smart-home-3d-title"
            >
              จำลองเส้นทางไฟฟ้าในบ้านจากโซลาร์เซลล์ถึงแต่ละห้อง
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              หมุนดูบ้าน 2 ชั้นรอบทิศทาง สลับกลางวัน–กลางคืน หรือกดเปิด-ปิดแต่ละโซนเพื่อดูการใช้ไฟจริง
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Compact Data Source Toggle */}
            <div
              aria-label="เลือกชุดข้อมูลสำหรับแบบจำลอง 3 มิติ"
              className="inline-flex rounded-lg border border-border bg-card p-0.5 text-xs"
              role="group"
            >
              <button
                aria-pressed={dataMode === "user"}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition",
                  dataMode === "user"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
                onClick={() => selectDataMode("user")}
                type="button"
              >
                <Home className="h-3.5 w-3.5" />
                ข้อมูลบ้านของฉัน
                {userModel && userModel.applianceCount > 0 ? (
                  <span className="opacity-85">({userModel.applianceCount})</span>
                ) : null}
              </button>
              <button
                aria-pressed={dataMode === "demo"}
                className={cn(
                  "rounded-md px-2.5 py-1 font-medium transition",
                  dataMode === "demo"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground",
                )}
                onClick={() => selectDataMode("demo")}
                type="button"
              >
                ข้อมูลตัวอย่าง
              </button>
            </div>

            <Link
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
              href="/analysis/load-data/appliances"
            >
              {isShowingUserData ? "แก้ไขอุปกรณ์ →" : "ใส่ข้อมูลบ้านฉัน →"}
            </Link>
          </div>
        </div>

        {/* Hairline 4-Column Spec Strip (No boxed cards) */}
        <div className="grid grid-cols-2 divide-y divide-border border-y border-border py-4 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          <div className="pb-3 pr-4 lg:pb-0">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Sun className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>แผง Solar ({activeModel.solarSizeKwp.toFixed(1)} kWp)</span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {solarDcKw.toFixed(2)}{" "}
              <span className="text-xs font-normal text-muted-foreground">kW</span>
            </p>
          </div>

          <div className="pb-3 pl-4 lg:px-6 lg:pb-0">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Cpu className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" />
              <span>Inverter (AC 97%)</span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {inverterAcKw.toFixed(2)}{" "}
              <span className="text-xs font-normal text-muted-foreground">kW</span>
            </p>
          </div>

          <div className="pt-3 pr-4 lg:px-6 lg:pt-0">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Zap className="h-3.5 w-3.5 text-primary" />
              <span>
                โหลดในบ้าน ({activeRoomsCount}/{equippedRoomsCount || 4} โซน)
              </span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {totalLoadKw.toFixed(2)}{" "}
              <span className="text-xs font-normal text-muted-foreground">kW</span>
            </p>
          </div>

          <div className="pt-3 pl-4 lg:pt-0">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Gauge className="h-3.5 w-3.5 text-primary" />
              <span>
                {gridExportKw > 0
                  ? "ส่งออกไฟฟ้า"
                  : `ค่าไฟกริด (${isOnPeak ? "On-Peak" : "Off-Peak"})`}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-primary">
              {gridExportKw > 0
                ? `+${gridExportKw.toFixed(2)} kW`
                : `${hourlyCostThb.toFixed(2)} บ./ชม.`}
            </p>
          </div>
        </div>
      </div>

      {/* Full-Bleed 3D WebGL Stage */}
      <div className="mt-8 w-full">
        <div
          className={cn(
            "relative h-[420px] w-full overflow-hidden border-y border-border transition-colors duration-700 sm:h-[500px] lg:h-[540px]",
            isDaytime
              ? "bg-gradient-to-b from-sky-900/75 via-stone-900/90 to-stone-950"
              : "bg-gradient-to-b from-stone-950 via-slate-950 to-stone-950",
          )}
        >
            {webglReady ? (
              <div
                aria-label="แบบจำลองบ้าน 3 มิติ WebGL แบบหมุนได้"
                className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
                onPointerCancel={() => {
                  dragRef.current.active = false;
                }}
                onPointerDown={(event) => {
                  dragRef.current = {
                    active: true,
                    x: event.clientX,
                    y: event.clientY,
                  };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  if (!dragRef.current.active) return;
                  const dx = event.clientX - dragRef.current.x;
                  const dy = event.clientY - dragRef.current.y;
                  dragRef.current.x = event.clientX;
                  dragRef.current.y = event.clientY;
                  sceneControllerRef.current?.orbitBy(-dx * 0.0085, -dy * 0.006);
                }}
                onPointerUp={(event) => {
                  dragRef.current.active = false;
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  }
                }}
                ref={canvasHostRef}
                role="img"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center text-sm text-stone-300">
                <Box className="mb-2 h-8 w-8 text-stone-400" />
                อุปกรณ์นี้ไม่รองรับ WebGL 3D — ควบคุมสวิตช์แต่ละห้องและดูค่าไฟจริงได้จากแผงด้านขวา
              </div>
            )}

            {/* Minimal Top-Right Camera & Zoom Bar */}
            <div className="pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-2">
              <div className="pointer-events-auto flex flex-wrap gap-1 rounded-lg border border-white/15 bg-stone-950/65 p-1 backdrop-blur-sm">
                {(Object.keys(CAMERA_LABELS) as CameraAngleId[]).map((viewKey) => (
                  <button
                    key={viewKey}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[11px] font-medium transition",
                      camera === viewKey
                        ? "bg-white text-stone-950"
                        : "text-stone-200 hover:text-white",
                    )}
                    onClick={() => selectCameraPreset(viewKey)}
                    type="button"
                  >
                    {CAMERA_LABELS[viewKey]}
                  </button>
                ))}
              </div>

              <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
                <button
                  aria-label="ซูมเข้าโมเดล 3D"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-stone-950/65 text-stone-100 backdrop-blur-sm hover:bg-stone-800"
                  onClick={() => sceneControllerRef.current?.zoomBy(-1.8)}
                  type="button"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  aria-label="ซูมออกโมเดล 3D"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-stone-950/65 text-stone-100 backdrop-blur-sm hover:bg-stone-800"
                  onClick={() => sceneControllerRef.current?.zoomBy(1.8)}
                  type="button"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Quiet Bottom Status Line */}
            <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-200">
              <span className="rounded-md bg-stone-950/65 px-2.5 py-1 backdrop-blur-sm">
                ลากเพื่อหมุนมุมมอง 3 มิติ · {formattedHour}
              </span>
              <span
                className={cn(
                  "rounded-md bg-stone-950/65 px-2.5 py-1 font-mono font-medium backdrop-blur-sm",
                  gridExportKw > 0
                    ? "text-amber-300"
                    : isOnPeak
                      ? "text-rose-300"
                      : "text-emerald-300",
                )}
              >
                {gridExportKw > 0
                  ? `Solar เกิน +${gridExportKw.toFixed(2)} kW`
                  : gridImportKw > 0
                    ? `รับกริด ${gridImportKw.toFixed(2)} kW (${tariffRate} บ.)`
                    : "สมดุลพลังงาน 100%"}
              </span>
            </div>
        </div>
      </div>

      {/* Controls & Room Switchboard Below Full-Bleed 3D Stage */}
      <div className="mx-auto mt-8 w-full max-w-7xl px-4 md:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-start">
          {/* Left: Time Scrubber & 3 Quick Presets */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <button
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
                    hour === 13 && !isWeekend
                      ? "border-amber-600/35 bg-amber-500/10 text-amber-900 dark:text-amber-200"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => applyPreset(13, false)}
                  type="button"
                >
                  <Sun className="h-3.5 w-3.5" />
                  13:00 น.
                </button>
                <button
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
                    hour === 19 && !isWeekend
                      ? "border-rose-600/35 bg-rose-500/10 text-rose-900 dark:text-rose-200"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => applyPreset(19, false)}
                  type="button"
                >
                  <Sunset className="h-3.5 w-3.5" />
                  19:00 น.
                </button>
                <button
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
                    hour === 23
                      ? "border-primary/35 bg-primary/10 text-primary"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => applyPreset(23, false)}
                  type="button"
                >
                  <Moon className="h-3.5 w-3.5" />
                  23:00 น.
                </button>
              </div>

              <button
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted"
                onClick={() => setIsPlaying((playing) => !playing)}
                type="button"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3 w-3" /> หยุด
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" /> เล่น 24 ชม.
                  </>
                )}
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-foreground">
                  {formattedHour}
                </span>
                <div className="flex items-center gap-1 text-[11px]">
                  <button
                    className={cn(
                      "rounded px-2 py-0.5 transition",
                      !isWeekend
                        ? "bg-foreground text-background font-medium"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    onClick={() => setIsWeekend(false)}
                    type="button"
                  >
                    จ.–ศ.
                  </button>
                  <button
                    className={cn(
                      "rounded px-2 py-0.5 transition",
                      isWeekend
                        ? "bg-foreground text-background font-medium"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    onClick={() => setIsWeekend(true)}
                    type="button"
                  >
                    ส.–อา.
                  </button>
                </div>
              </div>
              <input
                aria-label="แถบเวลา 24 ชั่วโมงสำหรับโมเดลบ้าน 3 มิติ"
                className="mt-2.5 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-border accent-primary"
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
                <span>09:00 Peak</span>
                <span>13:00 Solar</span>
                <span>22:00 Off-Peak</span>
              </div>
            </div>

            <p className="text-xs leading-6 text-muted-foreground">
              {gridExportKw > 0
                ? `ช่วงกลางวันแผง Solar (${activeModel.solarSizeKwp.toFixed(1)} kWp) ผลิตได้ ${solarDcKw.toFixed(2)} kW เกินพอใช้สำหรับโหลด ${totalLoadKw.toFixed(2)} kW`
                : isOnPeak
                  ? `ช่วงนี้เป็น On-Peak (${ON_PEAK_RATE} บ./หน่วย) หากย้ายโหลดหนักอย่างเครื่องซักผ้าหรือชาร์จ EV ไปหลัง 22:00 น. จะลดค่าไฟลงกว่าครึ่ง`
                  : `ช่วงนี้เป็น Off-Peak (${OFF_PEAK_RATE} บ./หน่วย) ค่าไฟถูกที่สุด เหมาะกับการชาร์จ EV และเปิดแอร์`}
            </p>
          </div>

          {/* Right: Clean Hairline Room List */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                อุปกรณ์แต่ละโซน (กดเพื่อสลับเปิด/ปิด)
              </h3>
              {Object.keys(overrides).length > 0 ? (
                <button
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  onClick={() => setOverrides({})}
                  type="button"
                >
                  <RotateCcw className="h-3 w-3" /> รีเซ็ต
                </button>
              ) : null}
            </div>

            <div className="divide-y divide-border border-y border-border">
              {roomStates.map((room) => {
                const Icon = room.icon;
                return (
                  <button
                    key={room.id}
                    disabled={!room.hasCapability}
                    className={cn(
                      "flex w-full items-center justify-between gap-4 py-3 text-left transition",
                      !room.hasCapability
                        ? "cursor-default opacity-50"
                        : "hover:bg-muted/30",
                    )}
                    onClick={() => toggleRoom(room.id)}
                    type="button"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          room.isOn ? "text-primary" : "text-muted-foreground",
                        )}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {room.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {room.applianceSummary}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-right">
                      <span
                        className={cn(
                          "text-xs font-medium",
                          !room.hasCapability
                            ? "text-muted-foreground"
                            : room.isOn
                              ? "text-primary"
                              : "text-muted-foreground",
                        )}
                      >
                        {!room.hasCapability
                          ? "ไม่มีโหลด"
                          : room.isOn
                            ? "เปิด"
                            : "ปิด"}
                      </span>
                      <span className="w-16 font-mono text-xs font-semibold tabular-nums text-foreground">
                        {room.activeWatts.toLocaleString("th-TH")} W
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
