"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BatteryCharging,
  Box,
  Building2,
  Camera,
  Car,
  Cpu,
  Eye,
  Gauge,
  Home,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sofa,
  Store,
  Sun,
  Sunset,
  UtensilsCrossed,
  Wind,
  X,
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
  computeDailyAndMonthlyCostComparison,
  DEFAULT_BATTERY_CAPACITY_KWH,
  DEFAULT_BATTERY_MAX_KW,
  estimateSolarDcKwForPeak,
  resolveVisibleSolarPanelCount,
  simulate24HourBatteryFlow,
  type CompareScenarioMode,
  type SmartBuildingType,
  type SmartHome3DDataModel,
} from "@/lib/smart-home-3d-data";
import {
  createSmartHomeThreeScene,
  type CameraAngleId,
  type HotspotId,
  type ModelLoadState,
  type RoomId,
} from "./smart-home-3d-scene";

const CAMERA_LABELS: Record<CameraAngleId, string> = {
  iso: "มุมมาตรฐาน",
  left: "ด้านซ้าย",
  right: "ด้านขวา",
  top: "มุมสูง",
};

const BUILDING_META: Record<
  SmartBuildingType,
  { label: string; icon: typeof Home; maxPanels: number }
> = {
  home: { label: "บ้านพักอาศัย", icon: Home, maxPanels: 8 },
  shop: { label: "ร้านค้า/คาเฟ่", icon: Store, maxPanels: 8 },
  business: { label: "ธุรกิจ/ออฟฟิศ", icon: Building2, maxPanels: 12 },
};

const SCENARIO_LABELS: Record<CompareScenarioMode, string> = {
  no_solar: "ยังไม่ติด Solar",
  solar: "ติด Solar",
  solar_bess: "Solar + แบต",
};

const HOTSPOT_LABELS: Record<HotspotId, string> = {
  solar: "แผงโซลาร์เซลล์",
  inverter: "อินเวอร์เตอร์ (AC/DC)",
  battery: "แบตเตอรี่บ้าน (BESS)",
  ev: "รถยนต์ไฟฟ้า & Wallbox",
  meter: "เสาไฟ & มิเตอร์ TOU",
  bedroom: "โซนห้องนอน / ชั้น 2 ซ้าย",
  living: "โซนห้องนั่งเล่น / ชั้น 2 ขวา",
  kitchen: "โซนครัว / ชั้น 1 ซ้าย",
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

function getSkyBackgroundClass(hour: number): string {
  if (hour >= 6 && hour < 8) {
    return "from-indigo-900/90 via-amber-700/45 to-stone-950";
  }
  if (hour >= 8 && hour < 16) {
    return "from-sky-700/85 via-sky-900/75 to-slate-950";
  }
  if (hour >= 16 && hour < 19) {
    return "from-violet-900/85 via-orange-700/50 to-stone-950";
  }
  return "from-slate-950 via-slate-950 to-black";
}

/**
 * Interactive Three.js WebGL 3D Multi-Building Smart Energy Visualizer.
 * Supports Home / Café / Business GLB models, click-to-inspect raycasting,
 * dynamic Solar panel count, 24h Battery SoC simulation, Before/After compare,
 * X-Ray conduit mode, and downloadable PNG summary snapshot cards.
 */
export function SmartHome3DVisualizer() {
  const [buildingType, setBuildingType] = useState<SmartBuildingType>("home");
  const [scenarioMode, setScenarioMode] = useState<CompareScenarioMode>("solar");
  const [xrayMode, setXrayMode] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotId | null>(null);
  const [hoveredHotspot, setHoveredHotspot] = useState<HotspotId | null>(null);
  const [camera, setCamera] = useState<CameraAngleId>("iso");
  const [hour, setHour] = useState(13);
  const [isWeekend, setIsWeekend] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [webglReady, setWebglReady] = useState(true);
  const [modelStatus, setModelStatus] = useState<ModelLoadState>("loading");
  const [snapshotNotice, setSnapshotNotice] = useState(false);
  const [overrides, setOverrides] = useState<Partial<Record<RoomId, boolean>>>(
    {},
  );
  const [userModel, setUserModel] = useState<SmartHome3DDataModel | null>(null);
  const [dataMode, setDataMode] = useState<"user" | "demo">("demo");
  const userExplicitChoiceRef = useRef(false);

  const demoModel = useMemo(
    () => buildDemoSmartHome3DData(buildingType),
    [buildingType],
  );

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

  const isShowingUserData =
    buildingType === "home" && dataMode === "user" && userModel !== null;
  const activeModel = isShowingUserData ? userModel : demoModel;
  const solarEnabled = scenarioMode !== "no_solar";
  const batteryEnabled = scenarioMode === "solar_bess";
  const batteryCapKwh = DEFAULT_BATTERY_CAPACITY_KWH[buildingType];
  const batteryMaxKw = DEFAULT_BATTERY_MAX_KW[buildingType];

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const sceneControllerRef =
    useRef<ReturnType<typeof createSmartHomeThreeScene>>(null);
  const dragRef = useRef<{
    active: boolean;
    x: number;
    y: number;
    downX: number;
    downY: number;
  }>({
    active: false,
    x: 0,
    y: 0,
    downX: 0,
    downY: 0,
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
    if (nextMode === "user") setBuildingType("home");
    setOverrides({});
  }, []);

  const selectBuildingType = useCallback((nextType: SmartBuildingType) => {
    setBuildingType(nextType);
    if (nextType !== "home") {
      userExplicitChoiceRef.current = true;
      setDataMode("demo");
    }
    setOverrides({});
    setSelectedHotspot(null);
    sceneControllerRef.current?.focusHotspot(null);
  }, []);

  // Compute full 24-hour load & solar profiles for Battery SoC & cost comparison
  const hourlyLoadKw = useMemo(() => {
    return Array.from({ length: 24 }, (_, h) => {
      let watts = 0;
      for (const room of activeModel.rooms) {
        const scheduled = isWeekend
          ? (room.weekendHourlyWatts[h] ?? 0)
          : (room.weekdayHourlyWatts[h] ?? 0);
        const hasCap = room.ratedWatts > 0;
        const ov = overrides[room.id];
        const isOn = hasCap ? (ov !== undefined ? ov : scheduled > 0) : false;
        watts += !isOn ? 0 : scheduled > 0 ? scheduled : room.ratedWatts;
      }
      return Number((watts / 1000).toFixed(2));
    });
  }, [activeModel.rooms, isWeekend, overrides]);

  const hourlySolarAcKw = useMemo(() => {
    return Array.from({ length: 24 }, (_, h) => {
      const dc = estimateSolarDcKwForPeak(h, activeModel.solarPeakDcKw);
      return Number((dc * INVERTER_EFFICIENCY).toFixed(2));
    });
  }, [activeModel.solarPeakDcKw]);

  const batterySchedule = useMemo(() => {
    return simulate24HourBatteryFlow({
      hourlyLoadKw,
      hourlySolarAcKw: solarEnabled ? hourlySolarAcKw : hourlySolarAcKw.map(() => 0),
      batteryCapacityKwh: batteryCapKwh,
      maxPowerKw: batteryMaxKw,
      enabled: batteryEnabled,
    });
  }, [batteryCapKwh, batteryEnabled, batteryMaxKw, hourlyLoadKw, hourlySolarAcKw, solarEnabled]);

  const costComparison = useMemo(() => {
    return computeDailyAndMonthlyCostComparison({
      hourlyLoadKw,
      hourlySolarAcKw,
      isWeekend,
      batteryCapacityKwh: batteryCapKwh,
      batteryMaxPowerKw: batteryMaxKw,
      onPeakRate: ON_PEAK_RATE,
      offPeakRate: OFF_PEAK_RATE,
    });
  }, [batteryCapKwh, batteryMaxKw, hourlyLoadKw, hourlySolarAcKw, isWeekend]);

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

  const currentStep = batterySchedule[hour] ?? {
    hour,
    socPct: 0,
    chargeKw: 0,
    dischargeKw: 0,
    gridImportKw: 0,
    gridExportKw: 0,
  };

  const totalLoadKw = Number(
    (
      roomStates.reduce((sum, room) => sum + room.activeWatts, 0) / 1000
    ).toFixed(2),
  );
  const solarDcKw = solarEnabled
    ? estimateSolarDcKwForPeak(hour, activeModel.solarPeakDcKw)
    : 0;
  const inverterAcKw = solarEnabled
    ? Number((solarDcKw * INVERTER_EFFICIENCY).toFixed(2))
    : 0;
  const isDaytime = hour >= 6 && hour < 18;
  const isOnPeak = !isWeekend && hour >= 9 && hour < 22;
  const tariffRate = isOnPeak ? ON_PEAK_RATE : OFF_PEAK_RATE;
  const gridImportKw = currentStep.gridImportKw;
  const gridExportKw = currentStep.gridExportKw;
  const hourlyCostThb = Number((gridImportKw * tariffRate).toFixed(2));
  const formattedHour = `${String(hour).padStart(2, "0")}:00 น.`;
  const visiblePanels = resolveVisibleSolarPanelCount(
    activeModel.solarSizeKwp,
    BUILDING_META[buildingType].maxPanels,
    solarEnabled,
  );
  const roomMap = Object.fromEntries(
    roomStates.map((room) => [room.id, room]),
  ) as Record<RoomId, (typeof roomStates)[number]>;
  const activeRoomsCount = roomStates.filter((r) => r.isOn).length;
  const equippedRoomsCount = roomStates.filter((r) => r.hasCapability).length;
  const monthlySavingsThb =
    scenarioMode === "solar_bess"
      ? costComparison.solarBessSavingsMonthlyThb
      : scenarioMode === "solar"
        ? costComparison.solarSavingsMonthlyThb
        : 0;

  const toggleRoom = (id: RoomId) => {
    const current = roomMap[id];
    if (!current.hasCapability) return;
    setOverrides((prev) => ({ ...prev, [id]: !current.isOn }));
  };

  // Mount Three.js WebGL scene once on client
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    const controller = createSmartHomeThreeScene(host, {
      initialBuildingType: "home",
      onLoadStateChange: setModelStatus,
    });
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

  // Sync Three.js lighting, building GLB, solar panels, BESS SoC, X-Ray & particle flows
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
      buildingType,
      solarSizeKwp: activeModel.solarSizeKwp,
      solarEnabled,
      batteryEnabled,
      batterySocPct: currentStep.socPct,
      batteryChargeKw: currentStep.chargeKw,
      batteryDischargeKw: currentStep.dischargeKw,
      xrayMode,
    });
  }, [
    activeModel.solarSizeKwp,
    batteryEnabled,
    buildingType,
    currentStep.chargeKw,
    currentStep.dischargeKw,
    currentStep.socPct,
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
    solarEnabled,
    totalLoadKw,
    xrayMode,
  ]);

  const selectCameraPreset = (viewKey: CameraAngleId) => {
    setCamera(viewKey);
    setSelectedHotspot(null);
    sceneControllerRef.current?.setPresetCamera(viewKey);
  };

  const inspectHotspot = (id: HotspotId | null) => {
    setSelectedHotspot(id);
    sceneControllerRef.current?.focusHotspot(id);
  };

  const handleExportSnapshot = () => {
    const controller = sceneControllerRef.current;
    if (!controller) return;
    try {
      const dataUrl = controller.captureSnapshotDataUrl();
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 1200;
        canvas.height = 675;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        // Clean dark editorial background gradient
        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, "#0b1726");
        grad.addColorStop(1, "#020617");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Cover-fit 3D WebGL render
        const scale = Math.max(
          canvas.width / img.width,
          (canvas.height - 96) / img.height,
        );
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(
          img,
          (canvas.width - dw) / 2,
          (canvas.height - 96 - dh) / 2,
          dw,
          dh,
        );

        // Bottom KIDNGAI summary bar
        ctx.fillStyle = "rgba(2, 6, 23, 0.92)";
        ctx.fillRect(0, canvas.height - 96, canvas.width, 96);
        ctx.fillStyle = "#f97316";
        ctx.fillRect(0, canvas.height - 96, canvas.width, 3);

        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 24px sans-serif";
        ctx.fillText(
          `KIDNGAI · ${BUILDING_META[buildingType].label} (${SCENARIO_LABELS[scenarioMode]})`,
          36,
          canvas.height - 54,
        );
        ctx.fillStyle = "#94a3b8";
        ctx.font = "16px sans-serif";
        ctx.fillText(
          `เวลา ${formattedHour} · Solar ${activeModel.solarSizeKwp.toFixed(1)} kWp (${visiblePanels} แผง) · โหลด ${totalLoadKw.toFixed(2)} kW`,
          36,
          canvas.height - 24,
        );

        ctx.fillStyle = monthlySavingsThb > 0 ? "#34d399" : "#f8fafc";
        ctx.font = "bold 24px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(
          monthlySavingsThb > 0
            ? `ประหยัด ~${monthlySavingsThb.toLocaleString()} บ./เดือน`
            : `ค่าไฟ ${hourlyCostThb.toFixed(2)} บ./ชม.`,
          canvas.width - 36,
          canvas.height - 42,
        );

        const link = document.createElement("a");
        link.download = `kidngai-3d-${buildingType}-${scenarioMode}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
        setSnapshotNotice(true);
        window.setTimeout(() => setSnapshotNotice(false), 2600);
      };
      img.src = dataUrl;
    } catch {
      // Ignore snapshot export errors gracefully
    }
  };

  return (
    <section
      aria-labelledby="smart-home-3d-title"
      className="relative text-foreground"
      id="smart-home-3d"
    >
      {/* Top Header & Building / Scenario Controls */}
      <div className="mx-auto w-full max-w-7xl px-4 md:px-6 lg:px-8">
        <div className="flex flex-col gap-5 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              แบบจำลอง 3 มิติ · Interactive Digital Twin
            </p>
            <h2
              className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground md:text-3xl"
              id="smart-home-3d-title"
            >
              จำลองเส้นทางไฟฟ้าจากโซลาร์เซลล์ถึงแต่ละโซน
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              คลิกอุปกรณ์บนโมเดล 3 มิติเพื่อซูมดูค่าไฟจริง สลับประเภทอาคาร และเทียบก่อน–หลังติด Solar/แบตเตอรี่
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

        {/* Building Type + Before/After Scenario Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
          <div
            aria-label="เลือกประเภทอาคาร 3 มิติ"
            className="inline-flex flex-wrap rounded-lg border border-border bg-card p-0.5 text-xs"
            role="group"
          >
            {(Object.keys(BUILDING_META) as SmartBuildingType[]).map((key) => {
              const Icon = BUILDING_META[key].icon;
              return (
                <button
                  key={key}
                  aria-pressed={buildingType === key}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition",
                    buildingType === key
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => selectBuildingType(key)}
                  type="button"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {BUILDING_META[key].label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              aria-label="เปรียบเทียบก่อนและหลังติดโซลาร์เซลล์"
              className="inline-flex rounded-lg border border-border bg-card p-0.5 text-xs"
              role="group"
            >
              {(Object.keys(SCENARIO_LABELS) as CompareScenarioMode[]).map(
                (mode) => (
                  <button
                    key={mode}
                    aria-pressed={scenarioMode === mode}
                    className={cn(
                      "rounded-md px-2.5 py-1.5 font-medium transition",
                      scenarioMode === mode
                        ? mode === "solar_bess"
                          ? "bg-emerald-600 text-white"
                          : mode === "solar"
                            ? "bg-amber-500 text-stone-950"
                            : "bg-rose-600 text-white"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    onClick={() => setScenarioMode(mode)}
                    type="button"
                  >
                    {SCENARIO_LABELS[mode]}
                  </button>
                ),
              )}
            </div>

            {monthlySavingsThb > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                ประหยัดเพิ่ม +{monthlySavingsThb.toLocaleString()} บ./เดือน
              </span>
            ) : null}
          </div>
        </div>

        {/* Hairline 4-Column Spec Strip */}
        <div className="grid grid-cols-2 divide-y divide-border border-y border-border py-4 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          <div className="pb-3 pr-4 lg:pb-0">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Sun className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>
                แผง Solar ({solarEnabled ? `${activeModel.solarSizeKwp.toFixed(1)} kWp · ${visiblePanels} แผง` : "ปิดใช้งาน"})
              </span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {solarDcKw.toFixed(2)}{" "}
              <span className="text-xs font-normal text-muted-foreground">kW</span>
            </p>
          </div>

          <div className="pb-3 pl-4 lg:px-6 lg:pb-0">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {batteryEnabled ? (
                <BatteryCharging className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Cpu className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" />
              )}
              <span>
                {batteryEnabled
                  ? `แบตเตอรี่ ${batteryCapKwh} kWh (SoC)`
                  : "Inverter (AC 97%)"}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {batteryEnabled ? (
                <>
                  {currentStep.socPct}%{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    {currentStep.chargeKw > 0.05
                      ? `ชาร์จ +${currentStep.chargeKw.toFixed(1)} kW`
                      : currentStep.dischargeKw > 0.05
                        ? `จ่าย -${currentStep.dischargeKw.toFixed(1)} kW`
                        : "สแตนด์บาย"}
                  </span>
                </>
              ) : (
                <>
                  {inverterAcKw.toFixed(2)}{" "}
                  <span className="text-xs font-normal text-muted-foreground">kW</span>
                </>
              )}
            </p>
          </div>

          <div className="pt-3 pr-4 lg:px-6 lg:pt-0">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Zap className="h-3.5 w-3.5 text-primary" />
              <span>
                โหลดในอาคาร ({activeRoomsCount}/{equippedRoomsCount || 4} โซน)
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
            "relative h-[430px] w-full overflow-hidden border-y border-border bg-gradient-to-b transition-colors duration-700 sm:h-[510px] lg:h-[550px]",
            getSkyBackgroundClass(hour),
          )}
        >
          {webglReady ? (
            <div
              aria-label="แบบจำลอง 3 มิติ WebGL แบบหมุนและคลิกโต้ตอบได้"
              className={cn(
                "h-full w-full touch-none active:cursor-grabbing",
                hoveredHotspot ? "cursor-pointer" : "cursor-grab",
              )}
              onPointerCancel={() => {
                dragRef.current.active = false;
              }}
              onPointerDown={(event) => {
                dragRef.current = {
                  active: true,
                  x: event.clientX,
                  y: event.clientY,
                  downX: event.clientX,
                  downY: event.clientY,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                if (dragRef.current.active) {
                  const dx = event.clientX - dragRef.current.x;
                  const dy = event.clientY - dragRef.current.y;
                  dragRef.current.x = event.clientX;
                  dragRef.current.y = event.clientY;
                  sceneControllerRef.current?.orbitBy(-dx * 0.0085, -dy * 0.006);
                } else {
                  const hs = sceneControllerRef.current?.pickHotspotAtClientPoint(
                    event.clientX,
                    event.clientY,
                  );
                  setHoveredHotspot(hs ?? null);
                }
              }}
              onPointerUp={(event) => {
                const moved = Math.hypot(
                  event.clientX - dragRef.current.downX,
                  event.clientY - dragRef.current.downY,
                );
                dragRef.current.active = false;
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                  event.currentTarget.releasePointerCapture(event.pointerId);
                }
                if (moved < 6) {
                  const hs = sceneControllerRef.current?.pickHotspotAtClientPoint(
                    event.clientX,
                    event.clientY,
                  );
                  if (hs) {
                    inspectHotspot(hs);
                  }
                }
              }}
              ref={canvasHostRef}
              role="img"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-sm text-stone-300">
              <Box className="mb-2 h-8 w-8 text-stone-400" />
              อุปกรณ์นี้ไม่รองรับ WebGL 3D — ควบคุมสวิตช์แต่ละห้องและดูค่าไฟจริงได้จากแผงด้านล่าง
            </div>
          )}

          {webglReady && modelStatus === "loading" ? (
            <div className="pointer-events-none absolute inset-x-0 top-16 flex justify-center">
              <span className="rounded-full border border-white/15 bg-stone-950/75 px-3.5 py-1.5 text-xs text-stone-100 shadow-sm backdrop-blur-md">
                กำลังโหลดโมเดล {BUILDING_META[buildingType].label}...
              </span>
            </div>
          ) : null}

          {webglReady && modelStatus === "error" ? (
            <div className="pointer-events-none absolute inset-x-0 top-16 flex justify-center">
              <span className="rounded-full border border-rose-400/35 bg-rose-950/80 px-3.5 py-1.5 text-xs text-rose-100 shadow-sm backdrop-blur-md">
                ไม่สามารถโหลดไฟล์โมเดล 3 มิติได้
              </span>
            </div>
          ) : null}

          {snapshotNotice ? (
            <div className="pointer-events-none absolute inset-x-0 top-16 flex justify-center">
              <span className="rounded-full border border-emerald-400/35 bg-emerald-950/85 px-3.5 py-1.5 text-xs text-emerald-100 shadow-sm backdrop-blur-md">
                บันทึกภาพสรุป 3 มิติเรียบร้อยแล้ว
              </span>
            </div>
          ) : null}

          {/* Top Camera, X-Ray, Snapshot & Zoom Bar */}
          <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-start justify-between gap-2">
            <div className="pointer-events-auto flex flex-wrap gap-1 rounded-lg border border-white/15 bg-stone-950/65 p-1 backdrop-blur-sm">
              {(Object.keys(CAMERA_LABELS) as CameraAngleId[]).map((viewKey) => (
                <button
                  key={viewKey}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-[11px] font-medium transition",
                    camera === viewKey && !selectedHotspot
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
                aria-pressed={xrayMode}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium backdrop-blur-sm transition",
                  xrayMode
                    ? "border-cyan-400/60 bg-cyan-500/25 text-cyan-100"
                    : "border-white/15 bg-stone-950/65 text-stone-100 hover:bg-stone-800",
                )}
                onClick={() => setXrayMode((v) => !v)}
                type="button"
              >
                <Eye className="h-3.5 w-3.5" />
                X-Ray
              </button>
              <button
                className="inline-flex h-8 items-center gap-1 rounded-md border border-white/15 bg-stone-950/65 px-2.5 text-[11px] font-medium text-stone-100 backdrop-blur-sm transition hover:bg-stone-800"
                onClick={handleExportSnapshot}
                type="button"
              >
                <Camera className="h-3.5 w-3.5" />
                บันทึกภาพ
              </button>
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

          {/* Interactive 3D Hotspot Inspector Glass Card */}
          {selectedHotspot ? (
            <div className="pointer-events-auto absolute bottom-14 left-4 w-72 max-w-[calc(100%-2rem)] rounded-xl border border-white/25 bg-stone-950/90 p-3.5 text-stone-100 shadow-2xl backdrop-blur-md">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-amber-300">
                    จุดตรวจสอบอุปกรณ์ 3D
                  </p>
                  <h4 className="mt-0.5 text-sm font-semibold">
                    {HOTSPOT_LABELS[selectedHotspot]}
                  </h4>
                </div>
                <button
                  aria-label="ปิดหน้าต่างตรวจสอบอุปกรณ์"
                  className="rounded p-0.5 text-stone-400 hover:bg-white/10 hover:text-white"
                  onClick={() => inspectHotspot(null)}
                  type="button"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-2.5 space-y-2 text-xs text-stone-200">
                {selectedHotspot === "solar" ? (
                  <>
                    <p>
                      กำลังผลิตขณะนี้:{" "}
                      <span className="font-mono font-semibold text-amber-300">
                        {solarDcKw.toFixed(2)} kW
                      </span>
                    </p>
                    <p className="text-stone-300">
                      ขนาดระบบ {activeModel.solarSizeKwp.toFixed(1)} kWp · แสดง{" "}
                      {visiblePanels}/{BUILDING_META[buildingType].maxPanels} แผง
                    </p>
                  </>
                ) : selectedHotspot === "inverter" ? (
                  <>
                    <p>
                      แปลงไฟ AC (97%):{" "}
                      <span className="font-mono font-semibold text-cyan-300">
                        {inverterAcKw.toFixed(2)} kW
                      </span>
                    </p>
                    <p className="text-stone-300">
                      รับไฟตรงจากแผงโซลาร์ส่งเข้าตู้ MDB & โหลดในอาคาร
                    </p>
                  </>
                ) : selectedHotspot === "battery" ? (
                  <>
                    <p>
                      สถานะแบตเตอรี่ ({batteryCapKwh} kWh):{" "}
                      <span className="font-mono font-semibold text-emerald-300">
                        {batteryEnabled ? `${currentStep.socPct}%` : "ปิดใช้งาน"}
                      </span>
                    </p>
                    {batteryEnabled ? (
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-emerald-400 transition-all"
                          style={{ width: `${currentStep.socPct}%` }}
                        />
                      </div>
                    ) : (
                      <button
                        className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-500"
                        onClick={() => setScenarioMode("solar_bess")}
                        type="button"
                      >
                        เปิดโหมด Solar + แบต
                      </button>
                    )}
                  </>
                ) : selectedHotspot === "ev" ? (
                  <>
                    <p>
                      โซนชาร์จ EV:{" "}
                      <span className="font-mono font-semibold text-emerald-300">
                        {(roomMap.garage.activeWatts / 1000).toFixed(2)} kW
                      </span>
                    </p>
                    <button
                      className="rounded-md bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground hover:opacity-90"
                      onClick={() => {
                        setIsPlaying(false);
                        setHour(22);
                        setOverrides((p) => ({ ...p, garage: true }));
                      }}
                      type="button"
                    >
                      ลองย้ายชาร์จไป 22:00 น. (Off-Peak)
                    </button>
                  </>
                ) : selectedHotspot === "meter" ? (
                  <>
                    <p>
                      {gridExportKw > 0
                        ? `ส่งออกกริด: +${gridExportKw.toFixed(2)} kW`
                        : `ซื้อไฟกริด: ${gridImportKw.toFixed(2)} kW`}
                    </p>
                    <p className="text-stone-300">
                      อัตรา TOU ปัจจุบัน: {tariffRate} บ./หน่วย ({isOnPeak ? "On-Peak" : "Off-Peak"})
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      โหลดโซนนี้:{" "}
                      <span className="font-mono font-semibold text-emerald-300">
                        {(roomMap[selectedHotspot].activeWatts / 1000).toFixed(2)} kW
                      </span>
                    </p>
                    <p className="text-stone-300">
                      {roomMap[selectedHotspot].applianceSummary}
                    </p>
                    <button
                      className="rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/25"
                      onClick={() => toggleRoom(selectedHotspot)}
                      type="button"
                    >
                      {roomMap[selectedHotspot].isOn ? "ปิดโซนนี้" : "เปิดโซนนี้"}
                    </button>
                  </>
                )}
                <button
                  className="ml-2 inline-flex items-center gap-1 text-[11px] text-stone-300 underline-offset-2 hover:text-white hover:underline"
                  onClick={() => inspectHotspot(null)}
                  type="button"
                >
                  รีเซ็ตมุมมอง
                </button>
              </div>
            </div>
          ) : null}

          {/* Quiet Bottom Status Line */}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-200">
            <span className="rounded-md bg-stone-950/65 px-2.5 py-1 backdrop-blur-sm">
              {hoveredHotspot
                ? `คลิกเพื่อซูมดู: ${HOTSPOT_LABELS[hoveredHotspot]}`
                : `ลากเพื่อหมุน · คลิกอุปกรณ์เพื่อตรวจสอบ · ${formattedHour}`}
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
                  : batteryEnabled && currentStep.dischargeKw > 0
                    ? "ใช้ไฟจากแบต 100%"
                    : "สมดุลพลังงาน 100%"}
            </span>
          </div>
        </div>
      </div>

      {/* Controls & Room Switchboard Below Full-Bleed 3D Stage */}
      <div className="mx-auto mt-8 w-full max-w-7xl px-4 md:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-start">
          {/* Left: Time Scrubber, Quick Presets & Hotspot Shortcut Chips */}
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
                aria-label="แถบเวลา 24 ชั่วโมงสำหรับโมเดล 3 มิติ"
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

            {/* Quick-focus hardware chips */}
            <div className="flex flex-wrap gap-1.5">
              {(["solar", "inverter", "battery", "ev", "meter"] as HotspotId[]).map(
                (hs) => (
                  <button
                    key={hs}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                      selectedHotspot === hs
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                    onClick={() =>
                      inspectHotspot(selectedHotspot === hs ? null : hs)
                    }
                    type="button"
                  >
                    {HOTSPOT_LABELS[hs]}
                  </button>
                ),
              )}
            </div>

            {/* Mini monthly cost comparison summary */}
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card/60 p-3 text-xs">
              <div>
                <p className="text-[10px] text-muted-foreground">ไม่ติด Solar</p>
                <p className="mt-0.5 font-mono font-semibold text-foreground">
                  {costComparison.noSolarMonthlyThb.toLocaleString()} บ.
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">ติด Solar</p>
                <p className="mt-0.5 font-mono font-semibold text-amber-600 dark:text-amber-400">
                  {costComparison.solarMonthlyThb.toLocaleString()} บ.
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">Solar + แบต</p>
                <p className="mt-0.5 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  {costComparison.solarBessMonthlyThb.toLocaleString()} บ.
                </p>
              </div>
            </div>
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
                            ? `${(room.activeWatts / 1000).toFixed(2)} kW`
                            : "ปิด"}
                      </span>
                      <span
                        className={cn(
                          "inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition",
                          room.isOn ? "bg-primary" : "bg-border",
                        )}
                      >
                        <span
                          className={cn(
                            "h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
                            room.isOn ? "translate-x-4" : "translate-x-0",
                          )}
                        />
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
