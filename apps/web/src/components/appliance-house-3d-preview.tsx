"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  Box,
  Building2,
  Eye,
  Home,
  Layers,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ApplianceInput } from "@thai-energy-planner/shared-types";
import {
  allocateAppliancesToSlots,
  getEffectiveApplianceActiveWatts,
  HOUSE_STORY_LABELS,
  isApplianceActiveAtHour,
  type HouseStoryMode,
} from "@/lib/appliance-house-3d-map";
import { cn } from "@/lib/utils";
import { ThaiTimeSelect } from "@/components/ui/thai-time-select";
import {
  createApplianceHouseScene,
  type ApplianceHouseSceneController,
  type CameraAngleId,
  type HouseViewMode,
  type SceneLoadState,
} from "./appliance-house-3d-scene";

const CAMERA_BUTTONS: Array<{ id: CameraAngleId; label: string }> = [
  { id: "iso", label: "มุมซ้าย" },
  { id: "iso_r", label: "มุมขวา" },
  { id: "front", label: "ด้านหน้า" },
  { id: "top", label: "มุมบน" },
];

const TIME_PRESETS: Array<{ label: string; hour: number }> = [
  { label: "เช้า", hour: 7.5 },
  { label: "เที่ยง", hour: 13.0 },
  { label: "เย็น", hour: 17.5 },
  { label: "กลางคืน", hour: 21.0 },
];

function formatHourLabel(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.round((normalized - h) * 60);
  const adjH = m === 60 ? (h + 1) % 24 : h;
  const adjM = m === 60 ? 0 : m;
  return `${String(adjH).padStart(2, "0")}:${String(adjM).padStart(2, "0")}`;
}

function skyBackdropClass(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5.5 && h < 7.5) {
    return "bg-[radial-gradient(ellipse_at_top,_rgba(251,146,60,0.42),_rgba(56,70,104,0.92)_58%,_rgba(15,20,32,1))]";
  }
  if (h >= 7.5 && h < 16.5) {
    return "bg-[radial-gradient(ellipse_at_top,_rgba(96,158,214,0.52),_rgba(30,48,74,0.92)_62%,_rgba(12,18,28,1))]";
  }
  if (h >= 16.5 && h < 19.0) {
    return "bg-[radial-gradient(ellipse_at_top,_rgba(249,115,22,0.45),_rgba(64,45,78,0.92)_58%,_rgba(14,15,26,1))]";
  }
  return "bg-[radial-gradient(ellipse_at_top,_rgba(30,41,82,0.68),_rgba(11,16,32,0.96)_62%,_rgba(4,6,14,1))]";
}

export function ApplianceHouse3DPreview({
  appliances,
  onUpdateAppliance,
  onUpdateApplianceTime,
  onRemoveAppliance,
  starterSets,
  onSelectStarterSet,
  onJumpToCard,
}: {
  appliances: ApplianceInput[];
  onUpdateAppliance?: (index: number, patch: Partial<ApplianceInput>) => void;
  onUpdateApplianceTime?: (
    index: number,
    range: {
      startTime?: string;
      endTime?: string;
      dayGroup?: "weekday" | "weekend" | "all";
    },
  ) => void;
  onRemoveAppliance?: (index: number) => void;
  starterSets?: Array<{ id: string; label: string; description: string }>;
  onSelectStarterSet?: (id: string) => void;
  onJumpToCard?: (index: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ApplianceHouseSceneController | null>(null);
  const [storyMode, setStoryMode] = useState<HouseStoryMode>("1story");
  const [viewMode, setViewMode] = useState<HouseViewMode>("iso_f1");
  const [loadState, setLoadState] = useState<SceneLoadState>("loading");
  const [activeAngle, setActiveAngle] = useState<CameraAngleId>("iso");
  const [focusedSlot, setFocusedSlot] = useState<string | null>(null);
  const [simulatedHour, setSimulatedHour] = useState<number>(13);
  const [simulatedDayType, setSimulatedDayType] = useState<
    "weekday" | "weekend"
  >("weekday");
  const [isPlayingDay, setIsPlayingDay] = useState<boolean>(false);
  const simulatedDayOfWeek = simulatedDayType === "weekday" ? 1 : 6;

  const placedSlots = useMemo(
    () =>
      allocateAppliancesToSlots(
        appliances,
        storyMode,
        simulatedHour,
        simulatedDayOfWeek,
      ),
    [appliances, storyMode, simulatedHour, simulatedDayOfWeek],
  );

  const placedSlotsRef = useRef(placedSlots);
  placedSlotsRef.current = placedSlots;
  const storyModeRef = useRef(storyMode);
  storyModeRef.current = storyMode;
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;

  const handleSelectSlot = useCallback((slotName: string | null) => {
    if (!slotName) {
      setFocusedSlot(null);
      controllerRef.current?.setSelectedSlot(null);
      controllerRef.current?.focusSlot(null);
      return;
    }
    const slot = placedSlotsRef.current.find((s) => s.slotName === slotName);
    if (slot && storyModeRef.current === "2story") {
      const targetView: HouseViewMode = slot.floor === 2 ? "iso_f2" : "iso_f1";
      if (viewModeRef.current !== targetView) {
        setViewMode(targetView);
        controllerRef.current?.setViewMode(targetView);
      }
    }
    setFocusedSlot(slotName);
    controllerRef.current?.setSelectedSlot(slotName);
    controllerRef.current?.focusSlot(slotName);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ctrl = createApplianceHouseScene(el, {
      initialStoryMode: "1story",
      initialViewMode: "iso_f1",
      initialSimulatedHour: 13,
      onLoadStateChange: setLoadState,
      onSlotSelect: handleSelectSlot,
    });
    controllerRef.current = ctrl;
    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, [handleSelectSlot]);

  useEffect(() => {
    if (!isPlayingDay) return;
    let rafId = 0;
    let prev = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.08, (now - prev) / 1000);
      prev = now;
      setSimulatedHour((h) => (h + dt * 1.5) % 24);
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlayingDay]);

  useEffect(() => {
    const nextView: HouseViewMode = "iso_f1";
    setViewMode(nextView);
    setFocusedSlot(null);
    setActiveAngle("iso");
    controllerRef.current?.setSelectedSlot(null);
    controllerRef.current?.setStoryMode(storyMode, nextView);
  }, [storyMode]);

  useEffect(() => {
    controllerRef.current?.syncAppliances(placedSlots);
    if (focusedSlot && !placedSlots.some((s) => s.slotName === focusedSlot)) {
      setFocusedSlot(null);
      controllerRef.current?.setSelectedSlot(null);
      controllerRef.current?.focusSlot(null);
    }
  }, [focusedSlot, placedSlots]);

  useEffect(() => {
    controllerRef.current?.setSimulatedHour(simulatedHour);
  }, [simulatedHour]);

  function handleViewMode(next: HouseViewMode) {
    setViewMode(next);
    setFocusedSlot(null);
    controllerRef.current?.setSelectedSlot(null);
    controllerRef.current?.setViewMode(next);
  }

  function handleCameraAngle(angle: CameraAngleId) {
    setActiveAngle(angle);
    setFocusedSlot(null);
    controllerRef.current?.setSelectedSlot(null);
    controllerRef.current?.setCameraAngle(angle);
  }

  function handleSlotClick(slotName: string, floor: 1 | 2) {
    if (focusedSlot === slotName) {
      handleSelectSlot(null);
      return;
    }
    const targetView: HouseViewMode =
      storyMode === "2story" && floor === 2 ? "iso_f2" : "iso_f1";
    if (viewMode !== targetView) {
      setViewMode(targetView);
      controllerRef.current?.setViewMode(targetView);
    }
    handleSelectSlot(slotName);
  }

  const telemetry = useMemo(() => {
    let activeLoadKw = 0;
    let activeApplianceCount = 0;
    let totalCount = 0;
    for (const item of appliances) {
      const qty = Math.max(
        0,
        Math.floor(Number.isFinite(item.quantity) ? item.quantity : 0),
      );
      if (qty <= 0) continue;
      totalCount += 1;
      if (!isApplianceActiveAtHour(item, simulatedHour, simulatedDayOfWeek))
        continue;
      activeLoadKw += getEffectiveApplianceActiveWatts(item) / 1000;
      activeApplianceCount += 1;
    }
    activeLoadKw = Math.round(activeLoadKw * 100) / 100;
    return { activeLoadKw, activeApplianceCount, totalCount };
  }, [appliances, simulatedHour, simulatedDayOfWeek]);

  const selectedSlot = focusedSlot
    ? placedSlots.find((s) => s.slotName === focusedSlot) ?? null
    : null;
  const selectedAppliance =
    selectedSlot && appliances[selectedSlot.sourceApplianceIndex]
      ? appliances[selectedSlot.sourceApplianceIndex]!
      : null;
  const selectedActiveSchedule = useMemo(() => {
    if (!selectedAppliance) return null;
    if (selectedAppliance.schedules?.length) {
      const match = selectedAppliance.schedules.find((s) =>
        s.daysOfWeek.includes(simulatedDayOfWeek),
      );
      if (match) return match;
    }
    return selectedAppliance.schedule;
  }, [selectedAppliance, simulatedDayOfWeek]);
  const selectedHasSplitDays = useMemo(() => {
    if (!selectedAppliance?.schedules?.length) return false;
    const wk = selectedAppliance.schedules.find((s) =>
      s.daysOfWeek.some((d) => d >= 1 && d <= 5),
    );
    const we = selectedAppliance.schedules.find((s) =>
      s.daysOfWeek.some((d) => d === 0 || d === 6),
    );
    return Boolean(
      wk &&
        we &&
        (wk.startTime !== we.startTime || wk.endTime !== we.endTime),
    );
  }, [selectedAppliance]);

  const viewOptions: Array<{
    id: HouseViewMode;
    label: string;
    icon: typeof Eye;
  }> =
    storyMode === "1story"
      ? [
          { id: "iso_f1", label: "เปิดหลังคา (Isometric)", icon: Layers },
          { id: "exterior", label: "ปิดหลังคา (ทรงบ้าน)", icon: Home },
        ]
      : [
          { id: "iso_f1", label: "ชั้น 1", icon: Layers },
          { id: "iso_f2", label: "ชั้น 2", icon: Layers },
          { id: "exterior", label: "ปิดหลังคา (ทรงบ้าน)", icon: Building2 },
        ];

  return (
    <section
      aria-label="แบบจำลองบ้าน 3D Isometric ตามเครื่องใช้ไฟฟ้าที่เลือก"
      className="overflow-hidden rounded-2xl border border-border bg-gradient-to-b from-slate-900 via-slate-950 to-stone-950 shadow-panel dark:border-white/[0.08]"
    >
      {/* Header bar */}
      <div className="flex flex-col gap-3 border-b border-white/[0.08] px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between md:px-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F17837]/15 text-[#F17837]">
            <Box className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-white">
              แบบจำลองบ้าน 3D ปั้นหยาโมเดิร์น (Isometric)
            </h2>
            <p className="text-xs text-slate-400">
              คลิกที่อุปกรณ์ในบ้านเพื่อปรับวัตต์และเวลาเปิด–ปิดได้ทันที · สลับชั้นและเลื่อนเวลาดูแสงในบ้านได้
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 1-Story / 2-Story switcher */}
          <div
            role="group"
            aria-label="เลือกรูปแบบบ้าน"
            className="inline-flex rounded-xl border border-white/10 bg-white/[0.04] p-1"
          >
            {(["1story", "2story"] as const).map((mode) => {
              const Icon = mode === "1story" ? Home : Building2;
              const active = storyMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setStoryMode(mode)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                    active
                      ? "bg-[#F17837] text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/[0.06] hover:text-white",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {HOUSE_STORY_LABELS[mode]}
                </button>
              );
            })}
          </div>

          {/* Roof / Floor toggle */}
          <div
            role="group"
            aria-label="มุมมองหลังคาและชั้น"
            className="inline-flex rounded-xl border border-white/10 bg-white/[0.04] p-1"
          >
            {viewOptions.map((opt) => {
              const Icon = opt.icon;
              const active = viewMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleViewMode(opt.id)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                    active
                      ? "bg-white text-stone-950 shadow-sm"
                      : "text-slate-300 hover:bg-white/[0.06] hover:text-white",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium tabular-nums",
              placedSlots.length > 0
                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                : "border-white/10 bg-white/[0.04] text-slate-300",
            )}
          >
            <Sparkles className="h-3 w-3" />
            {placedSlots.length > 0
              ? `ติดตั้งแล้ว ${placedSlots.length} จุด`
              : "ยังไม่มีอุปกรณ์ — กดเพิ่มด้านบนเพื่อวางในบ้าน 3D"}
          </span>
        </div>
      </div>

      {/* 3D Canvas viewport */}
      <div
        className={cn(
          "relative h-[440px] w-full transition-colors duration-700 sm:h-[540px] lg:h-[600px]",
          skyBackdropClass(simulatedHour),
        )}
      >
        <div ref={containerRef} className="h-full w-full" />

        {/* Top controls: Camera angles + Load telemetry + Zoom */}
        <div className="pointer-events-none absolute left-3 right-3 top-3 flex flex-wrap items-start justify-between gap-2">
          <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/10 bg-stone-950/80 p-1 backdrop-blur-md">
            {CAMERA_BUTTONS.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => handleCameraAngle(btn.id)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium transition",
                  activeAngle === btn.id && !focusedSlot
                    ? "bg-white text-stone-950"
                    : "text-slate-300 hover:text-white",
                )}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="pointer-events-none inline-flex items-center gap-1.5 rounded-2xl border border-white/10 bg-stone-950/75 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md">
            <Zap className="h-3.5 w-3.5 text-sky-300" />
            <span className="tabular-nums text-sky-200">
              โหลดเปิดอยู่ตอนนี้: {telemetry.activeLoadKw.toFixed(2)} kW
            </span>
            <span className="text-slate-400">
              ({telemetry.activeApplianceCount}/{telemetry.totalCount} รายการ)
            </span>
          </div>

          <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/10 bg-stone-950/80 p-1 backdrop-blur-md">
            <button
              type="button"
              aria-label="ซูมเข้า"
              onClick={() => controllerRef.current?.zoomBy(-2.5)}
              className="rounded-full p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="ซูมออก"
              onClick={() => controllerRef.current?.zoomBy(2.5)}
              className="rounded-full p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="รีเซ็ตมุมกล้อง"
              onClick={() => {
                setFocusedSlot(null);
                setActiveAngle("iso");
                controllerRef.current?.setSelectedSlot(null);
                controllerRef.current?.resetCamera();
              }}
              className="rounded-full p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* The Sims Floating Quick-Edit Inspector Popover */}
        {selectedSlot && selectedAppliance ? (
          <div
            role="dialog"
            aria-label={`ปรับค่า ${selectedAppliance.name}`}
            className="absolute right-3 top-16 z-20 w-[calc(100%-1.5rem)] max-w-[290px] rounded-2xl border border-white/15 bg-stone-950/92 p-3.5 text-white shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {selectedAppliance.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-slate-400">{selectedSlot.roomLabel}</span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
                      selectedSlot.isActiveAtHour
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-slate-700/70 text-slate-300",
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        selectedSlot.isActiveAtHour
                          ? "bg-emerald-400"
                          : "bg-slate-400",
                      )}
                    />
                    {selectedSlot.isActiveAtHour
                      ? "เปิดอยู่ตอนนี้"
                      : "ปิดอยู่ในเวลานี้"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="ปิดหน้าต่างปรับค่า"
                onClick={() => handleSelectSlot(null)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 grid gap-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1 text-[11px] text-slate-300">
                  กำลังไฟ (W)
                  <input
                    type="number"
                    min={1}
                    step={10}
                    value={
                      selectedAppliance.powerUnit === "kW"
                        ? Math.round(selectedAppliance.power * 1000)
                        : Math.round(selectedAppliance.power)
                    }
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val > 0) {
                        onUpdateAppliance?.(selectedSlot.sourceApplianceIndex, {
                          power: val,
                          powerUnit: "W",
                          powerSource: "manual",
                          calculationMethod: "basic",
                        });
                      }
                    }}
                    className="h-8 w-full rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-medium tabular-nums text-white focus:border-[#F17837] focus:outline-none"
                  />
                </label>

                <div className="grid gap-1 text-[11px] text-slate-300">
                  <span>จำนวน (เครื่อง)</span>
                  <div className="flex h-8 items-center justify-between rounded-lg border border-white/15 bg-white/10 px-1">
                    <button
                      type="button"
                      aria-label="ลดจำนวน"
                      disabled={selectedAppliance.quantity <= 1}
                      onClick={() =>
                        onUpdateAppliance?.(selectedSlot.sourceApplianceIndex, {
                          quantity: Math.max(1, selectedAppliance.quantity - 1),
                        })
                      }
                      className="rounded-md p-1 text-slate-200 hover:bg-white/15 disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-semibold tabular-nums">
                      {selectedAppliance.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="เพิ่มจำนวน"
                      onClick={() =>
                        onUpdateAppliance?.(selectedSlot.sourceApplianceIndex, {
                          quantity: selectedAppliance.quantity + 1,
                        })
                      }
                      className="rounded-md p-1 text-slate-200 hover:bg-white/15"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1 text-[11px] text-slate-300">
                  <span>
                    เวลาเปิด
                    {selectedHasSplitDays
                      ? ` (${simulatedDayType === "weekday" ? "จ.–ศ." : "ส.–อา."})`
                      : ""}
                  </span>
                  <ThaiTimeSelect
                    ariaLabel="เวลาเปิด"
                    variant="dark"
                    value={
                      selectedActiveSchedule?.startTime ??
                      selectedAppliance.schedule.startTime
                    }
                    onChange={(nextStart) =>
                      onUpdateApplianceTime?.(
                        selectedSlot.sourceApplianceIndex,
                        {
                          startTime: nextStart,
                          dayGroup: simulatedDayType,
                        },
                      )
                    }
                  />
                </label>
                <label className="grid gap-1 text-[11px] text-slate-300">
                  <span>
                    เวลาปิด
                    {selectedHasSplitDays
                      ? ` (${simulatedDayType === "weekday" ? "จ.–ศ." : "ส.–อา."})`
                      : ""}
                  </span>
                  <ThaiTimeSelect
                    ariaLabel="เวลาปิด"
                    variant="dark"
                    value={
                      selectedActiveSchedule?.endTime ??
                      selectedAppliance.schedule.endTime
                    }
                    onChange={(nextEnd) =>
                      onUpdateApplianceTime?.(
                        selectedSlot.sourceApplianceIndex,
                        {
                          endTime: nextEnd,
                          dayGroup: simulatedDayType,
                        },
                      )
                    }
                  />
                </label>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
              <a
                href={`#appliance-card-${selectedSlot.sourceApplianceIndex}`}
                onClick={() => onJumpToCard?.(selectedSlot.sourceApplianceIndex)}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 text-[11px] font-medium text-slate-200 hover:bg-white/15"
              >
                ไปที่การ์ดเต็ม
                <ArrowDown className="h-3 w-3" />
              </a>
              {onRemoveAppliance ? (
                <button
                  type="button"
                  onClick={() => {
                    const idx = selectedSlot.sourceApplianceIndex;
                    handleSelectSlot(null);
                    onRemoveAppliance(idx);
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/15 px-2.5 text-[11px] font-medium text-rose-200 hover:bg-rose-500/25"
                >
                  <Trash2 className="h-3 w-3" />
                  ลบออกจากบ้าน
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Loading / error overlays */}
        {loadState === "loading" ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px]">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-stone-950/90 px-4 py-2 text-xs font-medium text-slate-200">
              <Loader2 className="h-4 w-4 animate-spin text-[#F17837]" />
              กำลังโหลดโมเดล{HOUSE_STORY_LABELS[storyMode]}...
            </div>
          </div>
        ) : null}

        {loadState === "error" ? (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/75 p-4 text-center text-xs text-rose-300">
            ไม่สามารถโหลดโมเดลบ้าน 3D ได้ กรุณาลองรีเฟรชหน้าเว็บ
          </div>
        ) : null}

        {loadState === "ready" &&
        appliances.length === 0 &&
        starterSets?.length &&
        onSelectStarterSet ? (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-4 pb-16">
            <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-white/15 bg-stone-950/88 p-4 text-center text-white shadow-2xl backdrop-blur-lg">
              <p className="text-sm font-semibold">
                ยังไม่มีอุปกรณ์ในบ้าน 3D
              </p>
              <p className="mt-1 text-xs text-slate-300">
                เลือกแบบบ้านใกล้เคียง 1 คลิก เพื่อวางเครื่องใช้ไฟฟ้าลงในบ้านทันที
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {starterSets.slice(0, 3).map((set) => (
                  <button
                    key={set.id}
                    type="button"
                    onClick={() => onSelectStarterSet(set.id)}
                    className="rounded-xl border border-white/15 bg-white/[0.06] px-2.5 py-2 text-xs font-medium text-white transition hover:border-[#F17837] hover:bg-[#F17837]/20"
                  >
                    {set.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* Bottom Time-of-Day Scrubber Bar */}
        {loadState === "ready" ? (
          <div className="absolute bottom-3 left-3 right-3 flex flex-col gap-2 rounded-2xl border border-white/15 bg-stone-950/92 px-3.5 py-2.5 shadow-xl backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-2.5">
              <button
                type="button"
                aria-label={isPlayingDay ? "หยุดเวลาจำลอง" : "เล่นจำลอง 24 ชั่วโมง"}
                onClick={() => setIsPlayingDay((p) => !p)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F17837] text-white transition hover:brightness-110"
              >
                {isPlayingDay ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="ml-0.5 h-3.5 w-3.5" />
                )}
              </button>
              <span className="w-16 shrink-0 font-mono text-xs font-bold tabular-nums text-amber-300">
                {formatHourLabel(simulatedHour)} น.
              </span>
              <input
                aria-label="เลื่อนเวลาจำลองแสงแดดและการใช้ไฟ"
                type="range"
                min={0}
                max={23.5}
                step={0.25}
                value={simulatedHour}
                onChange={(e) => {
                  setIsPlayingDay(false);
                  setSimulatedHour(Number(e.target.value));
                }}
                className="h-1.5 min-w-[100px] flex-1 accent-[#F17837]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <div
                role="group"
                aria-label="เลือกวันจำลอง"
                className="mr-1 inline-flex rounded-lg border border-white/15 bg-white/[0.04] p-0.5"
              >
                {(
                  [
                    { id: "weekday", label: "จ.–ศ." },
                    { id: "weekend", label: "ส.–อา." },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={simulatedDayType === d.id}
                    onClick={() => setSimulatedDayType(d.id)}
                    className={cn(
                      "rounded-md px-2 py-0.5 text-[11px] font-medium transition",
                      simulatedDayType === d.id
                        ? "bg-sky-400/25 text-sky-200"
                        : "text-slate-400 hover:text-white",
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              {TIME_PRESETS.map((preset) => {
                const active = Math.abs(simulatedHour - preset.hour) < 0.75;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setIsPlayingDay(false);
                      setSimulatedHour(preset.hour);
                    }}
                    className={cn(
                      "rounded-lg border px-2 py-1 text-[11px] font-medium transition",
                      active
                        ? "border-amber-400/60 bg-amber-400/20 text-amber-200"
                        : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {/* Placed appliances interactive chip strip */}
      {placedSlots.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.08] bg-stone-950/70 px-4 py-3 md:px-5">
          {placedSlots.map((slot) => {
            const isFocused = focusedSlot === slot.slotName;
            const isOn = Boolean(slot.isActiveAtHour);
            return (
              <button
                key={slot.slotName}
                type="button"
                onClick={() => handleSlotClick(slot.slotName, slot.floor)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition",
                  isFocused
                    ? "border-[#F17837] bg-[#F17837]/20 text-white"
                    : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-white/25 hover:bg-white/[0.08]",
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full transition-colors",
                    isOn
                      ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]"
                      : "bg-slate-500",
                  )}
                />
                <span>{slot.label}</span>
                <span className="text-slate-400">· {slot.roomLabel}</span>
              </button>
            );
          })}
          {focusedSlot ? (
            <button
              type="button"
              onClick={() => handleSelectSlot(null)}
              className="ml-auto rounded-lg border border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white"
            >
              ดูทั้งหลัง
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
