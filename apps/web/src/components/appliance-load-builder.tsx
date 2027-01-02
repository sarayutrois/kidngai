"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  Lock,
  Minus,
  Plus,
  ReceiptText,
  Save,
  Trash2,
  Undo2,
  Unlock,
  Zap,
} from "lucide-react";
import {
  calculateAcParametersFromEfficiency,
  calculateRefrigeratorDailyKwh,
  calculateRiceCookerDailyKwh,
  estimateMonthlyKwhFromBill,
  simulateApplianceLoadProfileRange,
} from "@thai-energy-planner/calculation-engine";
import {
  calculateNormalBill,
  getOfficialThaiTariff,
} from "@thai-energy-planner/tariff-engine";
import type {
  ApplianceInput,
  ApplianceScheduleInput,
  LoadIntervalInput,
} from "@thai-energy-planner/shared-types";
import { Button } from "@/components/ui/button";
import { ThaiTimeSelect } from "@/components/ui/thai-time-select";
import {
  persistLocalLoadProfile,
  saveLocalLoadProfileSnapshot,
} from "@/lib/local-load-profile";
import {
  storedApplianceWorkspaceMode,
  type ApplianceWorkspaceMode,
} from "@/components/appliance-workspace-state";
import {
  applianceWorkspaceStorageKey,
  readStoredApplianceWorkspace,
} from "@/lib/local-appliance-workspace";
import { readActiveProject } from "@/lib/active-project";
import { announceAnalysisStorageChanged } from "@/lib/analysis-storage";
import {
  NAV_NEXT_TARGETS,
  navNextTargetChangedEvent,
  parseNavNextTarget,
  type NavNextTarget,
} from "@/lib/nav-readiness";
import {
  readStoredBillWorkspace,
  storedBillWorkspaceMatchesProject,
} from "@/lib/local-bill-workspace";
import { isProductFeatureEnabled } from "@/lib/product-config";
import { ApplianceHouse3DPreview } from "@/components/appliance-house-3d-preview";
import { HourlyLoadDashboard } from "@/components/hourly-load-dashboard";
import { resolveAppliance3DId } from "@/lib/appliance-house-3d-map";

const thaiTimePresets: Array<{
  label: string;
  startTime: string;
  endTime: string;
}> = [
  { label: "ตอนนอน", startTime: "21:00", endTime: "06:00" },
  { label: "เย็น–ค่ำ", startTime: "18:00", endTime: "22:00" },
  { label: "กลางวัน", startTime: "09:00", endTime: "17:00" },
  { label: "ตลอดวัน", startTime: "00:00", endTime: "00:00" },
];

const dutyCyclePresets: Array<{ label: string; value: number }> = [
  { label: "ทำงานตลอด 100%", value: 1 },
  { label: "ตัดสลับปกติ 65%", value: 0.65 },
  { label: "เปิดเป็นพักๆ 35%", value: 0.35 },
];

const days = [
  {
    value: 1,
    label: "จ",
    activeButtonClass: "bg-amber-400 text-slate-950 hover:bg-amber-500",
    activeCardClass: "border-amber-400/60 bg-background",
  },
  {
    value: 2,
    label: "อ",
    activeButtonClass: "bg-pink-500 text-white hover:bg-pink-600",
    activeCardClass: "border-pink-400/55 bg-background",
  },
  {
    value: 3,
    label: "พ",
    activeButtonClass: "bg-emerald-600 text-white hover:bg-emerald-700",
    activeCardClass: "border-emerald-500/55 bg-background",
  },
  {
    value: 4,
    label: "พฤ",
    activeButtonClass: "bg-orange-500 text-white hover:bg-orange-600",
    activeCardClass: "border-orange-400/55 bg-background",
  },
  {
    value: 5,
    label: "ศ",
    activeButtonClass: "bg-sky-500 text-white hover:bg-sky-600",
    activeCardClass: "border-sky-400/55 bg-background",
  },
  {
    value: 6,
    label: "ส",
    activeButtonClass: "bg-purple-600 text-white hover:bg-purple-700",
    activeCardClass: "border-purple-500/55 bg-background",
  },
  {
    value: 0,
    label: "อา",
    activeButtonClass: "bg-red-500 text-white hover:bg-red-600",
    activeCardClass: "border-red-400/55 bg-background",
  },
];
const airConditionerSizes = [
  { btu: 9000, inverterW: 800, fixedSpeedW: 950 },
  { btu: 12000, inverterW: 1100, fixedSpeedW: 1350 },
  { btu: 13000, inverterW: 1180, fixedSpeedW: 1450 },
  { btu: 15000, inverterW: 1380, fixedSpeedW: 1700 },
  { btu: 18000, inverterW: 1700, fixedSpeedW: 2100 },
  { btu: 24000, inverterW: 2300, fixedSpeedW: 2800 },
  { btu: 30000, inverterW: 2850, fixedSpeedW: 3500 },
  { btu: 36000, inverterW: 3400, fixedSpeedW: 4200 },
] as const;

const presets = [
  {
    name: "เครื่องปรับอากาศ Inverter 9,000 BTU",
    category: "เครื่องปรับอากาศ",
    coolingCapacityBtu: 9000,
    compressorType: "inverter" as const,
    calculationMethod: "ac_efficiency" as const,
    efficiencyRatio: 15,
    powerW: 600,
    dutyCycle: 1,
    start: "18:00",
    end: "23:00",
  },
  {
    name: "ตู้เย็น",
    category: "ตู้เย็น",
    powerW: 120,
    dutyCycle: 0.35,
    start: "00:00",
    end: "00:00",
  },
  {
    name: "เครื่องทำน้ำอุ่น",
    category: "เครื่องทำน้ำอุ่น",
    powerW: 3500,
    dutyCycle: 0.7,
    start: "06:30",
    end: "07:00",
  },
  {
    name: "เครื่องซักผ้า",
    category: "เครื่องซักผ้า",
    powerW: 500,
    dutyCycle: 1,
    start: "10:00",
    end: "11:00",
  },
  {
    name: "โทรทัศน์",
    category: "เครื่องใช้ไฟฟ้าภายในบ้าน",
    powerW: 100,
    dutyCycle: 1,
    start: "18:00",
    end: "22:00",
  },
  {
    name: "ไฟส่องสว่าง LED",
    category: "แสงสว่าง",
    powerW: 9,
    dutyCycle: 1,
    start: "18:00",
    end: "23:00",
  },
  {
    name: "คอมพิวเตอร์ตั้งโต๊ะ",
    category: "สำนักงาน",
    powerW: 250,
    dutyCycle: 1,
    start: "09:00",
    end: "17:00",
  },
] as const;

type ApplianceSeed = {
  name: string;
  category: string;
  powerW: number;
  dutyCycle: number;
  start: string;
  end: string;
  quantity?: number;
  daysOfWeek?: number[];
  coolingCapacityBtu?: number;
  compressorType?: "inverter" | "fixed_speed";
  calculationMethod?: ApplianceInput["calculationMethod"];
  efficiencyRatio?: number;
};

const additionalPresets: ApplianceSeed[] = [
  {
    name: "หม้อหุงข้าว",
    category: "ครัว",
    powerW: 700,
    dutyCycle: 0.75,
    start: "17:30",
    end: "18:30",
  },
  {
    name: "ไมโครเวฟ",
    category: "ครัว",
    powerW: 1200,
    dutyCycle: 1,
    start: "18:00",
    end: "18:30",
  },
  {
    name: "ปั๊มน้ำ",
    category: "ปั๊มน้ำ",
    powerW: 370,
    dutyCycle: 0.3,
    start: "06:00",
    end: "20:00",
  },
  {
    name: "เตารีด",
    category: "เครื่องใช้ไฟฟ้าภายในบ้าน",
    powerW: 1000,
    dutyCycle: 0.55,
    start: "19:00",
    end: "20:00",
  },
  {
    name: "กระติกน้ำร้อน (Thermo Pot)",
    category: "ครัว",
    powerW: 80,
    dutyCycle: 1,
    start: "06:00",
    end: "22:00",
  },
  {
    name: "พัดลม",
    category: "เครื่องใช้ไฟฟ้าภายในบ้าน",
    powerW: 55,
    dutyCycle: 1,
    start: "18:00",
    end: "06:00",
  },
  {
    name: "เครื่องฟอกอากาศ",
    category: "เครื่องใช้ไฟฟ้าภายในบ้าน",
    powerW: 45,
    dutyCycle: 1,
    start: "18:00",
    end: "06:00",
  },
  {
    name: "ไดร์เป่าผม",
    category: "เครื่องใช้ไฟฟ้าภายในบ้าน",
    powerW: 1200,
    dutyCycle: 1,
    start: "07:00",
    end: "07:30",
  },
  {
    name: "เครื่องอบผ้า",
    category: "เครื่องซักผ้า",
    powerW: 2500,
    dutyCycle: 0.75,
    start: "10:00",
    end: "11:30",
    daysOfWeek: [6, 0],
  },
  {
    name: "เครื่องล้างจาน",
    category: "ครัว",
    powerW: 1300,
    dutyCycle: 0.7,
    start: "20:00",
    end: "21:00",
  },
  {
    name: "โน้ตบุ๊ก (Laptop)",
    category: "สำนักงาน",
    powerW: 65,
    dutyCycle: 0.35,
    start: "09:00",
    end: "17:00",
  },
  {
    name: "โน้ตบุ๊ก Gaming",
    category: "สำนักงาน",
    powerW: 180,
    dutyCycle: 0.55,
    start: "19:00",
    end: "23:00",
  },
  {
    name: "ชาร์จมือถือ / แท็บเล็ต",
    category: "เครื่องใช้ไฟฟ้าภายในบ้าน",
    powerW: 20,
    dutyCycle: 0.7,
    start: "22:00",
    end: "01:00",
  },
  {
    name: "เราเตอร์ Wi-Fi",
    category: "สำนักงาน",
    powerW: 15,
    dutyCycle: 1,
    start: "00:00",
    end: "00:00",
  },
  {
    name: "EV Home Charger (Wallbox)",
    category: "ยานยนต์ไฟฟ้า",
    powerW: 7400,
    dutyCycle: 1,
    start: "22:00",
    end: "04:00",
  },
];
const evEnabled = isProductFeatureEnabled("ev");
const allPresets: ApplianceSeed[] = [...presets, ...additionalPresets].filter(
  (preset) => evEnabled || preset.category !== "ยานยนต์ไฟฟ้า",
);

const quickAddChips = [
  { label: "แอร์ Inverter", presetName: "เครื่องปรับอากาศ Inverter 9,000 BTU" },
  { label: "พัดลม", presetName: "พัดลม" },
  { label: "ตู้เย็น", presetName: "ตู้เย็น" },
  { label: "เครื่องทำน้ำอุ่น", presetName: "เครื่องทำน้ำอุ่น" },
  { label: "เครื่องซักผ้า", presetName: "เครื่องซักผ้า" },
  { label: "โทรทัศน์", presetName: "โทรทัศน์" },
  { label: "หม้อหุงข้าว", presetName: "หม้อหุงข้าว" },
  { label: "ไฟ LED", presetName: "ไฟส่องสว่าง LED" },
  { label: "คอมพิวเตอร์", presetName: "คอมพิวเตอร์ตั้งโต๊ะ" },
  { label: "โน้ตบุ๊ก", presetName: "โน้ตบุ๊ก (Laptop)" },
  { label: "ชาร์จมือถือ", presetName: "ชาร์จมือถือ / แท็บเล็ต" },
  { label: "เราเตอร์ Wi-Fi", presetName: "เราเตอร์ Wi-Fi" },
  ...(evEnabled
    ? [{ label: "ชาร์จรถ EV", presetName: "EV Home Charger (Wallbox)" }]
    : []),
].filter((chip) => allPresets.some((p) => p.name === chip.presetName));

type BehaviorPresetId = "commuter" | "wfh" | "home_all_day";

const behaviorPresets: Array<{
  id: BehaviorPresetId;
  label: string;
  detail: string;
}> = [
  {
    id: "commuter",
    label: "ออกทำงานนอกบ้านกลางวัน",
    detail: "อยู่บ้านเย็น–ค่ำ + เสาร์–อาทิตย์ทั้งวัน (เด่นเรื่อง TOU)",
  },
  {
    id: "wfh",
    label: "Work from Home / อยู่บ้านกลางวัน",
    detail: "ใช้ไฟช่วงกลางวัน 09:00–22:00 ทุกวัน",
  },
  {
    id: "home_all_day",
    label: "อยู่บ้านทั้งวัน (ครอบครัว / ผู้สูงอายุ)",
    detail: "มีคนอยู่บ้านตลอดกลางวัน 08:00–20:00 ทุกวัน (เด่นเรื่อง Solar)",
  },
];

const homeStarterSets: Array<{
  id: string;
  label: string;
  description: string;
  items: ApplianceSeed[];
}> = [
  {
    id: "compact_home",
    label: "บ้านเล็ก 1 ห้องนอน",
    description: "แอร์ 1 เครื่อง ตู้เย็น ทีวี ไฟ และเครื่องครัวพื้นฐาน",
    items: [
      {
        name: "เครื่องปรับอากาศ Inverter 12,000 BTU",
        category: "เครื่องปรับอากาศ",
        coolingCapacityBtu: 12000,
        compressorType: "inverter",
        calculationMethod: "ac_efficiency",
        efficiencyRatio: 15,
        powerW: 800,
        dutyCycle: 1,
        start: "18:00",
        end: "06:00",
      },
      {
        name: "ตู้เย็น",
        category: "ตู้เย็น",
        powerW: 120,
        dutyCycle: 0.35,
        start: "00:00",
        end: "00:00",
      },
      {
        name: "โทรทัศน์",
        category: "เครื่องใช้ไฟฟ้าภายในบ้าน",
        powerW: 100,
        dutyCycle: 1,
        start: "18:00",
        end: "22:00",
      },
      {
        name: "ไฟส่องสว่าง LED",
        category: "แสงสว่าง",
        powerW: 12,
        quantity: 8,
        dutyCycle: 1,
        start: "18:00",
        end: "23:00",
      },
      {
        name: "หม้อหุงข้าว",
        category: "ครัว",
        powerW: 700,
        dutyCycle: 0.75,
        start: "17:30",
        end: "18:30",
      },
      {
        name: "เครื่องซักผ้า",
        category: "เครื่องซักผ้า",
        powerW: 500,
        dutyCycle: 1,
        start: "10:00",
        end: "11:00",
        daysOfWeek: [6, 0],
      },
    ],
  },
  {
    id: "family_home",
    label: "บ้านครอบครัว 2 ห้องนอน",
    description:
      "แอร์ 2 เครื่อง พร้อมปั๊มน้ำ เครื่องทำน้ำอุ่น และเครื่องใช้ทั่วไป",
    items: [
      {
        name: "เครื่องปรับอากาศ Inverter 9,000 BTU",
        category: "เครื่องปรับอากาศ",
        coolingCapacityBtu: 9000,
        compressorType: "inverter",
        calculationMethod: "ac_efficiency",
        efficiencyRatio: 15,
        powerW: 600,
        dutyCycle: 1,
        start: "18:00",
        end: "06:00",
      },
      {
        name: "เครื่องปรับอากาศ Inverter 18,000 BTU",
        category: "เครื่องปรับอากาศ",
        coolingCapacityBtu: 18000,
        compressorType: "inverter",
        calculationMethod: "ac_efficiency",
        efficiencyRatio: 15,
        powerW: 1200,
        dutyCycle: 1,
        start: "18:00",
        end: "06:00",
      },
      {
        name: "ตู้เย็น",
        category: "ตู้เย็น",
        powerW: 120,
        dutyCycle: 0.35,
        start: "00:00",
        end: "00:00",
      },
      {
        name: "ไฟส่องสว่าง LED",
        category: "แสงสว่าง",
        powerW: 9,
        quantity: 14,
        dutyCycle: 1,
        start: "18:00",
        end: "23:00",
      },
      {
        name: "โทรทัศน์",
        category: "เครื่องใช้ไฟฟ้าภายในบ้าน",
        powerW: 100,
        quantity: 2,
        dutyCycle: 1,
        start: "18:00",
        end: "22:00",
      },
      {
        name: "เครื่องทำน้ำอุ่น",
        category: "เครื่องทำน้ำอุ่น",
        powerW: 3500,
        dutyCycle: 0.7,
        start: "06:30",
        end: "07:00",
      },
      {
        name: "ปั๊มน้ำ",
        category: "ปั๊มน้ำ",
        powerW: 370,
        dutyCycle: 0.3,
        start: "06:00",
        end: "20:00",
      },
    ],
  },
  {
    id: "multi_air",
    label: "บ้านที่มีเครื่องปรับอากาศหลายเครื่อง",
    description: "ตัวอย่างแอร์ 2 เครื่อง พร้อมตู้เย็นและไฟส่องสว่าง",
    items: [
      presets[0],
      {
        ...presets[0],
        name: "เครื่องปรับอากาศ Inverter 18,000 BTU",
        coolingCapacityBtu: 18000,
        compressorType: "inverter",
        calculationMethod: "ac_efficiency",
        efficiencyRatio: 15,
        powerW: 1200,
        dutyCycle: 1,
      },
      presets[1],
      presets[5],
    ],
  },
];

type Draft = {
  mode: ApplianceWorkspaceMode;
  appliances: ApplianceInput[];
  intervalMinutes: 15 | 30 | 60;
  startDate: string;
  endDate: string;
};

function persistApplianceDraft(draft: Draft) {
  try {
    if (draft.mode === "empty")
      window.localStorage.removeItem(applianceWorkspaceStorageKey);
    else
      window.localStorage.setItem(
        applianceWorkspaceStorageKey,
        JSON.stringify(draft),
      );
    announceAnalysisStorageChanged();
    return true;
  } catch {
    return false;
  }
}

function createDailySchedules(item: ApplianceInput): ApplianceScheduleInput[] {
  const sourceSchedules = item.schedules?.length
    ? item.schedules
    : [item.schedule];
  return days.flatMap((day) => {
    const source = sourceSchedules.find((schedule) =>
      schedule.daysOfWeek.includes(day.value),
    );
    return source ? [{ ...source, daysOfWeek: [day.value] }] : [];
  });
}

function scheduleForDay(
  item: ApplianceInput,
  day: number,
): ApplianceScheduleInput | undefined {
  const sourceSchedules = item.schedules?.length
    ? item.schedules
    : [item.schedule];
  return sourceSchedules.find((schedule) => schedule.daysOfWeek.includes(day));
}

function scheduleSummary(item: ApplianceInput) {
  const schedules = createDailySchedules(item);
  if (!schedules.length) return "ยังไม่ได้เลือกวันใช้งาน";
  const ranges = Array.from(
    new Set(
      schedules.map((schedule) => `${schedule.startTime}–${schedule.endTime}`),
    ),
  );
  const dayLabel =
    schedules.length === 7 ? "ทุกวัน" : `${schedules.length} วัน/สัปดาห์`;
  if (ranges.length === 1) {
    const rangeLabel =
      ranges[0] === "00:00–00:00" ? "ตลอดวัน" : `${ranges[0]} น.`;
    return `${dayLabel} · ${rangeLabel}`;
  }
  return `${dayLabel} · ${ranges.length} ช่วงเวลา`;
}

function applianceFromSeed(seed: ApplianceSeed): ApplianceInput {
  const isAirConditioner = seed.coolingCapacityBtu !== undefined;
  return {
    name: seed.name,
    category: seed.category,
    power: seed.powerW,
    powerUnit: "W",
    quantity: seed.quantity ?? 1,
    dutyCycle: seed.dutyCycle,
    applianceKind: isAirConditioner ? "air_conditioner" : "other",
    ...(seed.calculationMethod
      ? { calculationMethod: seed.calculationMethod }
      : {}),
    ...(seed.efficiencyRatio !== undefined
      ? { efficiencyRatio: seed.efficiencyRatio }
      : {}),
    ...(isAirConditioner
      ? {
          coolingCapacityBtu: seed.coolingCapacityBtu,
          compressorType: seed.compressorType ?? "inverter",
        }
      : {}),
    powerSource: "catalog",
    notes: "ค่ามาตรฐานเริ่มต้น กรุณาตรวจฉลากเครื่องจริง",
    schedule: {
      startTime: seed.start,
      endTime: seed.end,
      daysOfWeek: seed.daysOfWeek ?? [0, 1, 2, 3, 4, 5, 6],
      workingDayOnly: false,
      holidayOnly: false,
      seasonalMonths: [],
    },
  };
}

export function ApplianceLoadBuilder({
  initialAppliances,
  startDate: initialStartDate,
  endDate: initialEndDate,
}: {
  initialAppliances: ApplianceInput[];
  startDate: string;
  endDate: string;
}) {
  const [appliances, setAppliances] = useState(initialAppliances);
  const [mode, setMode] = useState<ApplianceWorkspaceMode>(
    initialAppliances.length ? "user" : "empty",
  );
  const [intervalMinutes, setIntervalMinutes] = useState<15 | 30 | 60>(30);
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [hydrated, setHydrated] = useState(false);
  const [autoSaveLabel, setAutoSaveLabel] = useState(
    "กำลังเตรียมพื้นที่ทำงาน...",
  );
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "local_only"
  >("idle");
  const [expandedCardIndices, setExpandedCardIndices] = useState<
    Record<number, boolean>
  >({});
  const [showStarterSets, setShowStarterSets] = useState(false);
  const [activeBehaviorPreset, setActiveBehaviorPreset] =
    useState<BehaviorPresetId | null>(null);
  const [behaviorUndoSnapshot, setBehaviorUndoSnapshot] = useState<
    ApplianceInput[] | null
  >(null);
  const [addFeedback, setAddFeedback] = useState<string | null>(null);
  const [estimatedMonthlyBillThb, setEstimatedMonthlyBillThb] = useState("");
  const [autoScaleToBill, setAutoScaleToBill] = useState(true);
  const [nextTarget, setNextTarget] = useState<NavNextTarget | null>(null);
  const [billBenchmark, setBillBenchmark] = useState<{
    monthCount: number;
    avgKwh: number;
  } | null>(null);
  const hasUserEditedBeforeHydration = useRef(false);

  useEffect(() => {
    const syncFromUrl = () => {
      const target = parseNavNextTarget(
        new URLSearchParams(window.location.search).get("next"),
      );
      setNextTarget(target);
    };
    const handleTargetEvent = (event: Event) => {
      const detail = (event as CustomEvent<NavNextTarget | null>).detail;
      setNextTarget(parseNavNextTarget(detail));
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    window.addEventListener(navNextTargetChangedEvent, handleTargetEvent);
    return () => {
      window.removeEventListener("popstate", syncFromUrl);
      window.removeEventListener(navNextTargetChangedEvent, handleTargetEvent);
    };
  }, []);

  useEffect(() => {
    try {
      const draft = readStoredApplianceWorkspace();
      if (draft) {
        if (!hasUserEditedBeforeHydration.current) {
          const storedMode = storedApplianceWorkspaceMode(
            draft.mode,
            draft.appliances.length,
          );
          setAppliances(storedMode === "empty" ? [] : draft.appliances);
          setExpandedCardIndices({});
          setMode(storedMode);
          setIntervalMinutes(draft.intervalMinutes);
          setStartDate(draft.startDate);
          // Auto-upgrade legacy 7-day default window to full month while keeping custom date ranges
          const isLegacyDefaultRange =
            draft.startDate === "2026-07-01" && draft.endDate === "2026-07-07";
          setEndDate(isLegacyDefaultRange ? initialEndDate : draft.endDate);
        }
      }
      const projectId = readActiveProject(window.localStorage)?.id;
      const billWorkspace = readStoredBillWorkspace();
      if (
        billWorkspace?.mode === "user" &&
        storedBillWorkspaceMatchesProject(billWorkspace, projectId)
      ) {
        const kwhValues = billWorkspace.rows
          .map((row) => Number(String(row.energyKwh).replace(/,/g, "").trim()))
          .filter((val) => Number.isFinite(val) && val > 0);
        if (kwhValues.length > 0) {
          const avgKwh =
            kwhValues.reduce((sum, val) => sum + val, 0) / kwhValues.length;
          setBillBenchmark({ monthCount: kwhValues.length, avgKwh });
        }
      }
    } catch {
      setAutoSaveLabel("ไม่สามารถเรียกข้อมูลที่บันทึกไว้ได้");
    } finally {
      setHydrated(true);
    }
  }, [initialEndDate]);

  useEffect(() => {
    if (!hydrated) return;
    setAutoSaveLabel("กำลังบันทึก...");
    const timer = window.setTimeout(() => {
      const persisted = persistApplianceDraft({
        mode,
        appliances,
        intervalMinutes,
        startDate,
        endDate,
      });
      setAutoSaveLabel(
        persisted
          ? `บันทึกอัตโนมัติ ${new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}`
          : "ไม่สามารถบันทึกพื้นที่ทำงานในอุปกรณ์นี้ได้",
      );
    }, 500);
    return () => window.clearTimeout(timer);
  }, [appliances, endDate, hydrated, intervalMinutes, mode, startDate]);

  useEffect(() => {
    if (!addFeedback) return;
    const timer = window.setTimeout(() => setAddFeedback(null), 3200);
    return () => window.clearTimeout(timer);
  }, [addFeedback]);

  const validationIssues = useMemo(() => {
    const issues: string[] = [];
    if (!appliances.length)
      issues.push("เพิ่มเครื่องใช้ไฟฟ้าอย่างน้อย 1 รายการ");
    if (endDate < startDate)
      issues.push("วันที่สิ้นสุดต้องไม่อยู่ก่อนวันที่เริ่มต้น");
    appliances.forEach((item, index) => {
      if (!item.name.trim())
        issues.push(`รายการที่ ${index + 1}: ระบุชื่อเครื่องใช้ไฟฟ้า`);
      if (!(item.power > 0))
        issues.push(`รายการที่ ${index + 1}: กำลังไฟต้องมากกว่า 0 W`);
      if (!(item.quantity > 0))
        issues.push(`รายการที่ ${index + 1}: จำนวนต้องมากกว่า 0`);
      const hasScheduledDay = (
        item.schedules?.length ? item.schedules : [item.schedule]
      ).some((schedule) => schedule.daysOfWeek.length > 0);
      if (!hasScheduledDay)
        issues.push(`รายการที่ ${index + 1}: เลือกวันใช้งานอย่างน้อย 1 วัน`);
    });
    return issues;
  }, [appliances, endDate, startDate]);

  const simulation = useMemo(() => {
    if (validationIssues.length) return null;
    try {
      return simulateApplianceLoadProfileRange({
        appliances,
        startDate,
        endDate,
        intervalMinutes,
      });
    } catch {
      return null;
    }
  }, [
    appliances,
    endDate,
    intervalMinutes,
    startDate,
    validationIssues.length,
  ]);

  const hasAppliances = appliances.length > 0;
  const dailyKwh = simulation?.averageDailyKwh ?? 0;
  const simulationDays = simulation?.dayCount ?? 31;
  const effectiveMonthDays = simulationDays >= 28 ? simulationDays : 30;
  const rawMonthlyKwh =
    simulation && simulationDays >= 28
      ? simulation.totalKwh
      : dailyKwh * effectiveMonthDays;
  const peakKw = simulation?.peakKw ?? 0;
  const isFullMonthWindow = simulationDays >= 30;
  const chartData = useMemo(
    () => buildHourlyChart(simulation?.intervals ?? []),
    [simulation?.intervals],
  );
  const chipCountMap = useMemo(() => {
    const counts = new Map<string, number>();
    for (const chip of quickAddChips) {
      const preset = allPresets.find((p) => p.name === chip.presetName);
      if (!preset) continue;
      const preset3dId = resolveAppliance3DId({
        name: preset.name,
        category: preset.category,
        applianceKind:
          preset.coolingCapacityBtu !== undefined ? "air_conditioner" : "other",
      });
      let count = 0;
      for (const item of appliances) {
        const qty = Math.max(
          0,
          Math.floor(Number.isFinite(item.quantity) ? item.quantity : 0),
        );
        if (qty <= 0) continue;
        if (preset3dId) {
          if (resolveAppliance3DId(item) === preset3dId) count += qty;
        } else if (chip.presetName.includes("ชาร์จมือถือ")) {
          if (
            item.name.includes("มือถือ") ||
            item.name.includes("แท็บเล็ต") ||
            item.name.toLowerCase().includes("phone")
          ) {
            count += qty;
          }
        } else if (chip.presetName.includes("เราเตอร์")) {
          if (
            item.name.includes("เราเตอร์") ||
            item.name.toLowerCase().includes("router") ||
            item.name.toLowerCase().includes("wi-fi")
          ) {
            count += qty;
          }
        } else if (item.name === chip.presetName) {
          count += qty;
        }
      }
      counts.set(chip.presetName, count);
    }
    return counts;
  }, [appliances]);

  const billMatchPercent = useMemo(() => {
    if (!billBenchmark || billBenchmark.avgKwh <= 0 || !hasAppliances)
      return null;
    const diffRatio =
      Math.abs(rawMonthlyKwh - billBenchmark.avgKwh) / billBenchmark.avgKwh;
    return Math.max(0, Math.min(100, (1 - diffRatio) * 100));
  }, [billBenchmark, hasAppliances, rawMonthlyKwh]);

  const quickBillCalibration = useMemo(() => {
    const billThb = Number(estimatedMonthlyBillThb.replace(/,/g, "").trim());
    if (!Number.isFinite(billThb) || billThb < 100 || rawMonthlyKwh <= 0) {
      return null;
    }
    let targetMonthlyKwh = billThb / 4.45;
    try {
      const est = estimateMonthlyKwhFromBill({
        authority: "PEA",
        customerSegment: "residential",
        billDate: startDate,
        energyKwh: 0,
        monthlyBillThb: billThb,
        voltageLevel: "low_voltage",
      });
      if (Number.isFinite(est) && est > 0) targetMonthlyKwh = est;
    } catch {
      // keep blended rate fallback
    }
    const estimatedFromAppliancesThb = Math.round(
      estimateThaiMonthlyBillThb(rawMonthlyKwh, startDate),
    );
    const scaleFactor = Math.max(
      0.4,
      Math.min(2.5, targetMonthlyKwh / rawMonthlyKwh),
    );
    const matchPercent = Math.max(
      0,
      Math.min(
        100,
        Math.round(
          (1 - Math.abs(rawMonthlyKwh - targetMonthlyKwh) / targetMonthlyKwh) *
            100,
        ),
      ),
    );
    return {
      billThb,
      targetMonthlyKwh,
      estimatedFromAppliancesThb,
      scaleFactor,
      matchPercent,
    };
  }, [estimatedMonthlyBillThb, rawMonthlyKwh, startDate]);

  const activeBillScaleFactor =
    quickBillCalibration && autoScaleToBill
      ? quickBillCalibration.scaleFactor
      : 1;
  const displayedPeakKw = peakKw * activeBillScaleFactor;
  const displayedDailyKwh = dailyKwh * activeBillScaleFactor;
  const displayedMonthlyKwh = rawMonthlyKwh * activeBillScaleFactor;
  const displayedEstimatedBillThb = useMemo(
    () =>
      hasAppliances
        ? Math.round(estimateThaiMonthlyBillThb(displayedMonthlyKwh, startDate))
        : 0,
    [displayedMonthlyKwh, hasAppliances, startDate],
  );
  const perApplianceStats = useMemo(() => {
    const perItemDaily = simulation?.applianceDailyKwh ?? [];
    if (!appliances.length || !perItemDaily.length) return [];
    const sumDaily = perItemDaily.reduce((sum, val) => sum + val, 0);
    return perItemDaily.map((itemDailyKwh) => {
      const sharePercent = sumDaily > 0 ? (itemDailyKwh / sumDaily) * 100 : 0;
      return {
        dailyKwh: itemDailyKwh * activeBillScaleFactor,
        monthlyKwh: itemDailyKwh * effectiveMonthDays * activeBillScaleFactor,
        sharePercent,
        estimatedMonthlyThb: Math.round(
          (displayedEstimatedBillThb * sharePercent) / 100,
        ),
      };
    });
  }, [
    activeBillScaleFactor,
    appliances.length,
    displayedEstimatedBillThb,
    effectiveMonthDays,
    simulation?.applianceDailyKwh,
  ]);
  const displayedChartData = useMemo(
    () =>
      activeBillScaleFactor === 1
        ? chartData
        : chartData.map((row) => ({
            ...row,
            loadKw: row.loadKw * activeBillScaleFactor,
            peakKw: row.peakKw === null ? null : row.peakKw * activeBillScaleFactor,
            offPeakKw:
              row.offPeakKw === null
                ? null
                : row.offPeakKw * activeBillScaleFactor,
          })),
    [activeBillScaleFactor, chartData],
  );

  const peakBreakdown = useMemo(() => {
    const intervals = simulation?.intervals ?? [];
    let onPeakTotal = 0;
    let offPeakTotal = 0;
    for (let i = 0; i < intervals.length; i += 1) {
      const row = intervals[i]!;
      const ms = Date.parse(row.timestamp);
      if (!Number.isFinite(ms)) continue;
      const d = new Date(ms + 7 * 3_600_000);
      const dow = d.getUTCDay();
      const hour = d.getUTCHours();
      const isOnPeak = dow >= 1 && dow <= 5 && hour >= 9 && hour < 22;
      const kwh = row.energyKwh * activeBillScaleFactor;
      if (isOnPeak) onPeakTotal += kwh;
      else offPeakTotal += kwh;
    }
    const daysDiv = Math.max(1, simulationDays);
    const onPeakKwh = onPeakTotal / daysDiv;
    const offPeakKwh = offPeakTotal / daysDiv;
    const sum = onPeakTotal + offPeakTotal;
    return {
      onPeakKwh,
      offPeakKwh,
      onPeakPercent: sum > 0 ? (onPeakTotal / sum) * 100 : 0,
      offPeakPercent: sum > 0 ? (offPeakTotal / sum) * 100 : 0,
    };
  }, [activeBillScaleFactor, simulation?.intervals, simulationDays]);

  function update(index: number, patch: Partial<ApplianceInput>) {
    setAppliances((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    );
    setMode("user");
    setSaveStatus("idle");
  }

  function updateDaySchedule(
    index: number,
    day: number,
    patch: Partial<ApplianceScheduleInput> | null,
  ) {
    setAppliances((current) =>
      current.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        const existing = scheduleForDay(item, day);
        const schedules = createDailySchedules(item).filter(
          (schedule) => schedule.daysOfWeek[0] !== day,
        );
        if (patch) {
          schedules.push({
            ...(existing ?? { ...item.schedule, daysOfWeek: [day] }),
            ...patch,
            daysOfWeek: [day],
          });
        }
        return { ...item, schedules };
      }),
    );
    setMode("user");
    setSaveStatus("idle");
  }

  function copyDaySchedule(
    index: number,
    sourceDay: number,
    targetDays: number[],
  ) {
    setAppliances((current) =>
      current.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        const source =
          scheduleForDay(item, sourceDay) ??
          item.schedules?.[0] ??
          item.schedule;
        const schedules = createDailySchedules(item).filter(
          (schedule) => !targetDays.includes(schedule.daysOfWeek[0] ?? -1),
        );
        for (const day of targetDays)
          schedules.push({ ...source, daysOfWeek: [day] });
        return { ...item, schedules };
      }),
    );
    setMode("user");
    setSaveStatus("idle");
  }

  function updateAllSchedulesTime(
    index: number,
    patch: {
      startTime?: string;
      endTime?: string;
      dayGroup?: "weekday" | "weekend" | "all";
    },
  ) {
    const { dayGroup = "all", ...timePatch } = patch;
    setAppliances((current) =>
      current.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        if (dayGroup !== "all" && item.schedules?.length) {
          const wk = item.schedules.find((s) =>
            s.daysOfWeek.some((d) => d >= 1 && d <= 5),
          );
          const we = item.schedules.find((s) =>
            s.daysOfWeek.some((d) => d === 0 || d === 6),
          );
          const hasDistinct = Boolean(
            wk &&
              we &&
              (wk.startTime !== we.startTime || wk.endTime !== we.endTime),
          );
          if (hasDistinct) {
            const matchesGroup = (d: number) =>
              dayGroup === "weekday" ? d >= 1 && d <= 5 : d === 0 || d === 6;
            const nextSchedules = item.schedules.map((schedule) =>
              schedule.daysOfWeek.some(matchesGroup)
                ? { ...schedule, ...timePatch }
                : schedule,
            );
            return {
              ...item,
              ...(dayGroup === "weekday"
                ? { schedule: { ...item.schedule, ...timePatch } }
                : {}),
              schedules: nextSchedules,
            };
          }
        }
        const nextSchedule = { ...item.schedule, ...timePatch };
        const nextSchedules = item.schedules?.length
          ? item.schedules.map((schedule) => ({ ...schedule, ...timePatch }))
          : undefined;
        return {
          ...item,
          schedule: nextSchedule,
          ...(nextSchedules ? { schedules: nextSchedules } : {}),
        };
      }),
    );
    setMode("user");
    setSaveStatus("idle");
  }

  function addPreset(presetName: string) {
    const preset = allPresets.find((item) => item.name === presetName);
    if (!preset) return;
    hasUserEditedBeforeHydration.current = true;
    setAppliances((current) => [...current, applianceFromSeed(preset)]);
    setAddFeedback(`เพิ่ม "${preset.name}" แล้ว · วางในบ้าน 3D และรายการด้านล่าง`);
    setMode("user");
  }

  function addHomeStarterSet(id: string) {
    const starterSet = homeStarterSets.find((item) => item.id === id);
    if (!starterSet) return;
    hasUserEditedBeforeHydration.current = true;
    if (
      appliances.length > 0 &&
      !window.confirm("แทนที่รายการเดิมด้วยชุดเครื่องใช้ไฟฟ้านี้ใช่หรือไม่")
    )
      return;
    setAppliances(starterSet.items.map(applianceFromSeed));
    setExpandedCardIndices({});
    setBehaviorUndoSnapshot(null);
    setActiveBehaviorPreset(null);
    setShowStarterSets(false);
    setAddFeedback(`โหลดชุด "${starterSet.label}" (${starterSet.items.length} รายการ) แล้ว`);
    setMode("user");
    setSaveStatus("idle");
  }

  function addCustom() {
    hasUserEditedBeforeHydration.current = true;
    const nextIndex = appliances.length;
    setAppliances((current) => [
      ...current,
      {
        name: "เครื่องใช้ไฟฟ้า",
        category: "กำหนดเอง",
        power: 100,
        powerUnit: "W",
        quantity: 1,
        dutyCycle: 1,
        applianceKind: "other",
        powerSource: "manual",
        schedule: {
          startTime: "18:00",
          endTime: "22:00",
          daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
          workingDayOnly: false,
          holidayOnly: false,
          seasonalMonths: [],
        },
      },
    ]);
    setExpandedCardIndices((prev) => ({ ...prev, [nextIndex]: true }));
    setAddFeedback("เพิ่มเครื่องใช้ไฟฟ้ากำหนดเองแล้ว");
    setMode("user");
  }

  function removeApplianceAt(index: number) {
    const next = appliances.filter((_, itemIndex) => itemIndex !== index);
    setAppliances(next);
    setExpandedCardIndices((prev) => {
      const updated: Record<number, boolean> = {};
      for (const [keyStr, val] of Object.entries(prev)) {
        const key = Number(keyStr);
        if (!val || key === index) continue;
        updated[key > index ? key - 1 : key] = true;
      }
      return updated;
    });
    setMode(next.length ? "user" : "empty");
  }

  function toggleCardExpanded(index: number) {
    setExpandedCardIndices((prev) => ({ ...prev, [index]: !prev[index] }));
  }

  function expandAllCards() {
    const next: Record<number, boolean> = {};
    appliances.forEach((_, idx) => {
      next[idx] = true;
    });
    setExpandedCardIndices(next);
  }

  function collapseAllCards() {
    setExpandedCardIndices({});
  }

  const hasAnyExpandedCard = appliances.some((_, idx) =>
    Boolean(expandedCardIndices[idx]),
  );

  function updateAirConditioner(
    index: number,
    btu: number,
    compressorType: "inverter" | "fixed_speed",
    efficiencyRatioInput?: number,
  ) {
    const safeBtu = Math.max(1000, Math.min(200_000, Math.round(btu)));
    const isStandardBtu = airConditionerSizes.some(
      (size) => size.btu === safeBtu,
    );
    const defaultRatio = compressorType === "inverter" ? 15 : 11.5;
    const ratio =
      efficiencyRatioInput && efficiencyRatioInput > 0
        ? efficiencyRatioInput
        : defaultRatio;
    const acParams = calculateAcParametersFromEfficiency({
      coolingCapacityBtu: safeBtu,
      efficiencyRatio: ratio,
      compressorType,
    });
    const currentName = appliances[index]?.name ?? "";
    const isAutoAcName =
      !currentName ||
      /^เครื่องปรับอากาศ\s+(Inverter|Fixed speed)\s+[\d,]+\s+BTU$/.test(
        currentName,
      );
    update(index, {
      applianceKind: "air_conditioner",
      coolingCapacityBtu: safeBtu,
      compressorType,
      calculationMethod: "ac_efficiency",
      efficiencyRatio: ratio,
      power: Math.max(1, Math.round(acParams.powerW)),
      powerUnit: "W",
      powerSource: isStandardBtu ? "catalog" : "nameplate",
      dutyCycle: acParams.dutyCycle,
      ...(isAutoAcName
        ? {
            name: `เครื่องปรับอากาศ ${compressorType === "inverter" ? "Inverter" : "Fixed speed"} ${safeBtu.toLocaleString("th-TH")} BTU`,
          }
        : {}),
    });
  }

  function updateRefrigerator(
    index: number,
    method: "basic" | "refrigerator_label" | "refrigerator_capacity",
    value?: number,
  ) {
    const current = appliances[index];
    if (!current) return;
    if (method === "basic") {
      update(index, {
        calculationMethod: "basic",
        power: 120,
        powerUnit: "W",
        dutyCycle: 0.35,
      });
      return;
    }
    if (method === "refrigerator_label") {
      const annualEnergyKwh =
        value && value > 0 ? value : (current.annualEnergyKwh ?? 400);
      const dailyKwh = calculateRefrigeratorDailyKwh({
        mode: "refrigerator_label",
        annualEnergyKwh,
      });
      update(index, {
        calculationMethod: "refrigerator_label",
        annualEnergyKwh,
        power: Math.max(1, Math.round((dailyKwh / 24) * 1000)),
        powerUnit: "W",
        dutyCycle: 1,
        powerSource: "nameplate",
      });
      return;
    }
    const capacityCuFt =
      value && value > 0 ? value : (current.capacityCuFt ?? 10);
    const dailyKwh = calculateRefrigeratorDailyKwh({
      mode: "refrigerator_capacity",
      capacityCuFt,
    });
    update(index, {
      calculationMethod: "refrigerator_capacity",
      capacityCuFt,
      power: Math.max(1, Math.round((dailyKwh / 24) * 1000)),
      powerUnit: "W",
      dutyCycle: 1,
      powerSource: "catalog",
    });
  }

  function updateRiceCooker(
    index: number,
    method: "basic" | "rice_cooker_dual",
    patch?: Partial<{
      cookPowerW: number;
      cookHoursPerDay: number;
      warmPowerW: number;
      warmHoursPerDay: number;
    }>,
  ) {
    const current = appliances[index];
    if (!current) return;
    if (method === "basic") {
      update(index, {
        calculationMethod: "basic",
        power: 700,
        powerUnit: "W",
        dutyCycle: 0.75,
      });
      return;
    }
    const cookPowerW = Math.max(1, patch?.cookPowerW ?? current.cookPowerW ?? 700);
    const cookHoursPerDay = Math.max(
      0,
      patch?.cookHoursPerDay ?? current.cookHoursPerDay ?? 0.5,
    );
    const warmPowerW = Math.max(0, patch?.warmPowerW ?? current.warmPowerW ?? 50);
    const warmHoursPerDay = Math.max(
      0,
      patch?.warmHoursPerDay ?? current.warmHoursPerDay ?? 4,
    );
    const dailyKwh = calculateRiceCookerDailyKwh({
      cookPowerW,
      cookHoursPerDay,
      warmPowerW,
      warmHoursPerDay,
    });
    const totalDurationHours = Math.max(0.25, cookHoursPerDay + warmHoursPerDay);
    const avgPowerW = Math.max(
      1,
      Math.round((dailyKwh / totalDurationHours) * 1000),
    );
    const nextEndTime = addHoursToTime(
      current.schedule.startTime,
      totalDurationHours,
    );
    const nextSchedules = current.schedules?.length
      ? current.schedules.map((s) => ({
          ...s,
          endTime: addHoursToTime(s.startTime, totalDurationHours),
        }))
      : undefined;
    update(index, {
      calculationMethod: "rice_cooker_dual",
      cookPowerW,
      cookHoursPerDay,
      warmPowerW,
      warmHoursPerDay,
      power: avgPowerW,
      powerUnit: "W",
      dutyCycle: 1,
      schedule: { ...current.schedule, endTime: nextEndTime },
      ...(nextSchedules ? { schedules: nextSchedules } : {}),
    });
  }

  async function saveLoadProfile(
    targetRoute?: "bills" | "tou" | "solar" | "reports" | boolean,
  ) {
    if (!simulation) return;
    try {
      persistApplianceDraft({
        mode: "user",
        appliances,
        intervalMinutes,
        startDate,
        endDate,
      });
      const shouldScale = Boolean(quickBillCalibration && autoScaleToBill);
      const scaleFactor = shouldScale ? quickBillCalibration!.scaleFactor : 1;
      const rows: LoadIntervalInput[] = shouldScale
        ? simulation.intervals.map((row) => ({
            ...row,
            energyKwh: row.energyKwh * scaleFactor,
            ...(row.powerKw !== undefined
              ? { powerKw: row.powerKw * scaleFactor }
              : {}),
          }))
        : simulation.intervals;
      const snapshot = saveLocalLoadProfileSnapshot({
        sourceName: "Load Profile จากเครื่องใช้ไฟฟ้า",
        sourceKind: "appliance",
        isSample: false,
        totalKwh: rows.reduce((sum, row) => sum + row.energyKwh, 0),
        peakKw: peakKw * scaleFactor,
        detectedIntervalMinutes: intervalMinutes,
        rows,
        warnings: [
          shouldScale
            ? "ปรับสเกลจากเครื่องใช้ไฟฟ้าให้ใกล้เคียงค่าไฟโดยประมาณต่อเดือนที่ผู้ใช้ระบุ"
            : "ผลคำนวณจากข้อมูลเครื่องใช้ไฟฟ้าที่ผู้ใช้ระบุ",
        ],
        ...(shouldScale && quickBillCalibration
          ? {
              calibration: {
                appliedAt: new Date().toISOString(),
                factor: quickBillCalibration.scaleFactor,
                billMonthlyKwh: quickBillCalibration.targetMonthlyKwh,
                profileMonthlyKwhBefore: rawMonthlyKwh,
              },
            }
          : {}),
        persist: false,
      });
      setSaveStatus("local_only");
      void persistLocalLoadProfile(snapshot)
        .then((result) => {
          if (result.status === "saved") {
            setSaveStatus("saved");
          }
        })
        .catch(() => undefined);
      if (targetRoute === true || targetRoute === "bills") {
        window.location.assign("/analysis/load-data/bills?source=appliance");
      } else if (targetRoute === "tou") {
        window.location.assign("/analysis/scenarios");
      } else if (targetRoute === "solar") {
        window.location.assign("/analysis/solar/config");
      } else if (targetRoute === "reports") {
        window.location.assign("/analysis/reports");
      }
    } catch {
      setAutoSaveLabel("ไม่สามารถบันทึกข้อมูลในอุปกรณ์นี้ได้ (Storage Error)");
      setSaveStatus("idle");
    }
  }

  function clearAll() {
    setAppliances([]);
    setExpandedCardIndices({});
    setBehaviorUndoSnapshot(null);
    setActiveBehaviorPreset(null);
    setAddFeedback(null);
    setMode("empty");
    setSaveStatus("idle");
  }

  function undoBehaviorPreset() {
    if (!behaviorUndoSnapshot) return;
    setAppliances(behaviorUndoSnapshot);
    setBehaviorUndoSnapshot(null);
    setActiveBehaviorPreset(null);
    setAddFeedback("ย้อนกลับเวลาใช้งานเดิมเรียบร้อยแล้ว");
    setMode(behaviorUndoSnapshot.length ? "user" : "empty");
    setSaveStatus("idle");
  }

  function applyBehaviorPreset(presetId: BehaviorPresetId) {
    hasUserEditedBeforeHydration.current = true;
    if (appliances.length > 0) {
      setBehaviorUndoSnapshot(
        appliances.map((item) => ({
          ...item,
          schedule: {
            ...item.schedule,
            daysOfWeek: [...item.schedule.daysOfWeek],
            seasonalMonths: [...item.schedule.seasonalMonths],
          },
          ...(item.schedules
            ? {
                schedules: item.schedules.map((s) => ({
                  ...s,
                  daysOfWeek: [...s.daysOfWeek],
                  seasonalMonths: [...s.seasonalMonths],
                })),
              }
            : {}),
        })),
      );
    }
    setActiveBehaviorPreset(presetId);
    const baseList =
      appliances.length > 0
        ? appliances
        : homeStarterSets[0]!.items.map(applianceFromSeed);

    const updated = baseList.map((item) => {
      const isAlwaysOn =
        isRefrigerator(item) ||
        (item.schedule.startTime === "00:00" &&
          item.schedule.endTime === "00:00") ||
        item.name.includes("เราเตอร์");
      if (isAlwaysOn) return item;

      const isAc = isAirConditioner(item);
      const weekdayRange =
        presetId === "commuter"
          ? isAc
            ? { startTime: "20:00", endTime: "06:00" }
            : { startTime: "18:30", endTime: "22:30" }
          : presetId === "wfh"
            ? isAc
              ? { startTime: "10:00", endTime: "23:00" }
              : { startTime: "09:00", endTime: "22:00" }
            : { startTime: "08:00", endTime: "20:00" };

      const weekendRange =
        presetId === "commuter"
          ? isAc
            ? { startTime: "11:00", endTime: "23:00" }
            : { startTime: "09:00", endTime: "22:00" }
          : weekdayRange;

      const perDaySchedules: ApplianceScheduleInput[] = [
        0, 1, 2, 3, 4, 5, 6,
      ].map((day) => {
        const range = day === 0 || day === 6 ? weekendRange : weekdayRange;
        return {
          startTime: range.startTime,
          endTime: range.endTime,
          daysOfWeek: [day],
          workingDayOnly: false,
          holidayOnly: false,
          seasonalMonths: [],
        };
      });

      return {
        ...item,
        schedule: {
          startTime: weekdayRange.startTime,
          endTime: weekdayRange.endTime,
          daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
          workingDayOnly: false,
          holidayOnly: false,
          seasonalMonths: [],
        },
        schedules: perDaySchedules,
      };
    });

    setAppliances(updated);
    setShowStarterSets(false);
    setMode("user");
    setSaveStatus("idle");
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 pb-20">
      {nextTarget ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F17837]/35 bg-[#F17837]/8 px-4 py-3 text-sm dark:border-[#F17837]/40 dark:bg-[#F17837]/12"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F17837]/20 text-[#C85519] dark:text-[#FF9D66]">
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-foreground">
                ปลายทางที่เลือกไว้: {NAV_NEXT_TARGETS[nextTarget].label}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                เลือกเครื่องใช้ไฟฟ้าในบ้านให้ครบ แล้วกดปุ่ม “
                {NAV_NEXT_TARGETS[nextTarget].ctaLabel}” ด้านล่างเพื่อไปต่อทันที
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 shrink-0 px-3 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              setNextTarget(null);
              const url = new URL(window.location.href);
              url.searchParams.delete("next");
              url.searchParams.delete("locked");
              window.history.replaceState(
                null,
                "",
                `${url.pathname}${url.search}${url.hash}`,
              );
            }}
          >
            ยกเลิก
          </Button>
        </div>
      ) : null}
      <section className="energy-panel-load rounded-2xl border p-4 shadow-panel md:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-sky-500 text-sm font-bold text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.4)]">
              1
            </span>
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                1. เลือกเครื่องใช้ไฟฟ้าที่มีในบ้าน
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                เริ่มจากชุดบ้านสำเร็จรูป 1 คลิก หรือกดเพิ่มอุปกรณ์ทีละชิ้นได้เลย
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {hasAppliances ? (
              <a
                href="#appliance-list"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-3 font-medium text-cyan-700 transition hover:bg-cyan-500/20 dark:text-cyan-300"
              >
                เลือกแล้ว {appliances.length} รายการ · ปรับเวลา/สเปก ↓
              </a>
            ) : null}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/80 px-2.5 py-1 dark:border-white/10 dark:bg-white/[0.04]">
              <Save className="h-3.5 w-3.5 text-cyan-500 dark:text-cyan-400" />
              {autoSaveLabel}
            </span>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-cyan-500/25 bg-cyan-500/[0.04] p-3.5 dark:border-cyan-400/25 dark:bg-[#0e1926]/85">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">
                ทางลัด 1 คลิก · ชุดบ้านสำเร็จรูป
              </p>
              {appliances.length === 0 || showStarterSets ? (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  เพิ่มรายการพื้นฐานให้ครบก่อน แล้วค่อยแก้จำนวน กำลังไฟ
                  และเวลาให้ตรงบ้านจริง
                </p>
              ) : null}
            </div>
            {appliances.length > 0 ? (
              <Button
                className="h-8 px-3 text-xs"
                variant="outline"
                disabled={!hydrated}
                onClick={() => setShowStarterSets((visible) => !visible)}
              >
                {showStarterSets ? (
                  <>
                    ซ่อนชุดบ้านตัวอย่าง
                    <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    เปลี่ยนชุดบ้านตัวอย่าง
                    <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </Button>
            ) : null}
          </div>
          {appliances.length === 0 || showStarterSets ? (
            <div className="mt-3 flex flex-wrap gap-2.5">
              {homeStarterSets.map((starterSet, idx) => {
                const rimClass =
                  idx === 0
                    ? "border-cyan-500/35 hover:border-cyan-400 hover:bg-cyan-500/10 dark:border-cyan-400/35 dark:bg-cyan-500/[0.05] dark:hover:bg-cyan-500/12"
                    : idx === 1
                      ? "border-emerald-500/35 hover:border-emerald-400 hover:bg-emerald-500/10 dark:border-emerald-400/35 dark:bg-emerald-500/[0.05] dark:hover:bg-emerald-500/12"
                      : "border-violet-500/35 hover:border-violet-400 hover:bg-violet-500/10 dark:border-violet-400/35 dark:bg-violet-500/[0.05] dark:hover:bg-violet-500/12";
                const titleClass =
                  idx === 0
                    ? "text-cyan-700 dark:text-cyan-300"
                    : idx === 1
                      ? "text-emerald-700 dark:text-emerald-300"
                      : "text-violet-700 dark:text-violet-300";
                return (
                  <Button
                    key={starterSet.id}
                    variant="outline"
                    disabled={!hydrated}
                    className={`h-auto min-h-10 flex-col items-start px-3.5 py-2.5 text-left transition ${rimClass}`}
                    onClick={() => addHomeStarterSet(starterSet.id)}
                  >
                    <span className={`font-semibold ${titleClass}`}>
                      {starterSet.label}
                    </span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {starterSet.description}
                    </span>
                  </Button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              กดเพิ่มทีละชิ้น:
            </span>
            {quickAddChips.map((chip) => {
              const count = chipCountMap.get(chip.presetName) ?? 0;
              return (
                <button
                  key={chip.presetName}
                  type="button"
                  disabled={!hydrated}
                  onClick={() => addPreset(chip.presetName)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition disabled:opacity-50 ${
                    count > 0
                      ? "border-emerald-500/55 bg-emerald-500/12 text-foreground hover:bg-emerald-500/20 dark:border-emerald-400/55 dark:bg-emerald-400/12"
                      : "border-border bg-background text-foreground hover:border-cyan-400/70 hover:bg-cyan-500/10 hover:text-cyan-700 dark:border-white/15 dark:bg-[#111c28] dark:hover:text-cyan-300"
                  }`}
                >
                  <Plus
                    className={`h-3 w-3 ${count > 0 ? "text-emerald-500 dark:text-emerald-400" : "text-cyan-500 dark:text-cyan-400"}`}
                  />
                  <span>{chip.label}</span>
                  {count > 0 ? (
                    <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums text-slate-950">
                      ×{count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {addFeedback ? (
            <div
              role="status"
              className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"
            >
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span>{addFeedback}</span>
            </div>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="grid flex-1 gap-1 text-xs font-medium">
              รายการสำเร็จรูปทั้งหมด
              <select
                className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm sm:max-w-sm"
                defaultValue=""
                disabled={!hydrated}
                onChange={(event) => {
                  addPreset(event.target.value);
                  event.currentTarget.value = "";
                }}
              >
                <option value="">เลือกเครื่องใช้ไฟฟ้าเพิ่มเติม...</option>
                {allPresets.map((preset) => (
                  <option key={preset.name} value={preset.name}>
                    {preset.name} · {preset.powerW.toLocaleString("th-TH")} W
                  </option>
                ))}
              </select>
            </label>
            <Button
              className="self-start sm:self-end"
              variant="outline"
              disabled={!hydrated}
              onClick={addCustom}
            >
              <Plus className="h-4 w-4" />
              เพิ่มเอง
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-indigo-500 text-sm font-bold text-white shadow-[0_0_16px_rgba(139,92,246,0.4)]">
            2
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight">
              2. ตั้งภาพรวมพฤติกรรมและค่าไฟปกติ (ไม่บังคับ)
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              ตั้งภาพรวมตรงนี้ก่อน แล้วค่อยปรับละเอียดทีละเครื่องด้านล่าง — จะได้ไม่ทับเวลาที่แก้ไว้
            </p>
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-violet-500/35 bg-violet-500/[0.03] p-4 shadow-panel md:p-5 dark:border-violet-400/35 dark:bg-gradient-to-br dark:from-[#1b162d]/90 dark:via-[#121825]/95 dark:to-[#0d141f] dark:shadow-[0_16px_38px_rgba(0,0,0,0.4)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-violet-600 dark:text-violet-300">
                  <Clock3 className="h-3.5 w-3.5" />
                </span>
                <p className="text-sm font-semibold">
                  พฤติกรรมการอยู่บ้าน (1 คลิก — ปรับเวลาใช้งานทั้งชุด)
                </p>
              </div>
              {behaviorUndoSnapshot ? (
                <button
                  type="button"
                  onClick={undoBehaviorPreset}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition hover:border-violet-400/60 hover:text-violet-500 dark:border-white/15 dark:bg-[#111c28]"
                >
                  <Undo2 className="h-3 w-3" />
                  ย้อนกลับเวลาเดิม
                </button>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              เลือกให้ตรงชีวิตประจำวัน (วันเสาร์–อาทิตย์เป็น Off-Peak ทั้งวัน มีผลต่อความคุ้มค่า TOU)
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {behaviorPresets.map((preset, idx) => {
                const selected = activeBehaviorPreset === preset.id;
                const selectedClass =
                  idx === 0
                    ? "border-emerald-400 bg-emerald-500/12 ring-1 ring-emerald-400/40 dark:shadow-[0_0_16px_rgba(52,211,153,0.16)]"
                    : idx === 1
                      ? "border-cyan-400 bg-cyan-500/12 ring-1 ring-cyan-400/40 dark:shadow-[0_0_16px_rgba(34,211,238,0.16)]"
                      : "border-amber-400 bg-amber-500/12 ring-1 ring-amber-400/40 dark:shadow-[0_0_16px_rgba(251,191,36,0.16)]";
                const hoverClass =
                  idx === 0
                    ? "hover:border-emerald-400/55"
                    : idx === 1
                      ? "hover:border-cyan-400/55"
                      : "hover:border-amber-400/55";
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    disabled={!hydrated}
                    onClick={() => applyBehaviorPreset(preset.id)}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 ${
                      selected
                        ? selectedClass
                        : `border-border bg-background/70 dark:border-white/10 dark:bg-[#0e1724]/80 ${hoverClass}`
                    }`}
                  >
                    <span className="text-xs font-semibold text-foreground">
                      {preset.label}
                    </span>
                    <span className="mt-1 text-[11px] leading-4 text-muted-foreground">
                      {preset.detail}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.03] p-4 shadow-panel md:p-5 dark:border-emerald-400/35 dark:bg-gradient-to-br dark:from-[#0e231d]/90 dark:via-[#101c22]/95 dark:to-[#0d141f] dark:shadow-[0_16px_38px_rgba(0,0,0,0.4)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300">
                  <ReceiptText className="h-3.5 w-3.5" />
                </span>
                <label
                  htmlFor="estimated-monthly-bill"
                  className="text-sm font-semibold"
                >
                  ปกติจ่ายค่าไฟประมาณเดือนละกี่บาท? (ไม่บังคับ)
                </label>
              </div>
              {estimatedMonthlyBillThb ? (
                <button
                  type="button"
                  onClick={() => setEstimatedMonthlyBillThb("")}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  ล้าง
                </button>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              ใส่ตัวเลขเดียวเพื่อเช็กว่าโหลดที่กรอกใกล้เคียงค่าไฟจริงไหม (ไม่ต้องกรอกตารางบิล)
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div className="relative w-36">
                <input
                  id="estimated-monthly-bill"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={100}
                  placeholder="เช่น 2500"
                  value={estimatedMonthlyBillThb}
                  onChange={(event) =>
                    setEstimatedMonthlyBillThb(event.target.value)
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 pr-10 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  บาท
                </span>
              </div>
              <input
                aria-label="สไลเดอร์ค่าไฟต่อเดือนโดยประมาณ"
                type="range"
                min={0}
                max={12000}
                step={100}
                value={
                  Number.isFinite(Number(estimatedMonthlyBillThb))
                    ? Math.min(12000, Math.max(0, Number(estimatedMonthlyBillThb)))
                    : 0
                }
                onChange={(event) => {
                  const v = Number(event.target.value);
                  setEstimatedMonthlyBillThb(v > 0 ? String(v) : "");
                }}
                className="h-2 min-w-[140px] flex-1 accent-emerald-400"
              />
            </div>
            {quickBillCalibration ? (
              <div className="mt-3 flex flex-col gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-muted-foreground">
                    จากเครื่องใช้ไฟฟ้า ~
                    <strong className="text-foreground">
                      ฿
                      {quickBillCalibration.estimatedFromAppliancesThb.toLocaleString(
                        "th-TH",
                      )}
                      /ด.
                    </strong>{" "}
                    · ใกล้เคียง{" "}
                    <strong className="text-emerald-600 dark:text-emerald-300">
                      {quickBillCalibration.matchPercent}%
                    </strong>
                  </span>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-foreground">
                  <input
                    type="checkbox"
                    checked={autoScaleToBill}
                    onChange={(event) => setAutoScaleToBill(event.target.checked)}
                    className="h-3.5 w-3.5 accent-emerald-400"
                  />
                  <span>
                    ปรับสเกลโหลดให้ตรงค่าไฟจริงอัตโนมัติ (×
                    {quickBillCalibration.scaleFactor.toFixed(2)})
                  </span>
                </label>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <ApplianceHouse3DPreview
        appliances={appliances}
        onUpdateAppliance={update}
        onUpdateApplianceTime={updateAllSchedulesTime}
        onRemoveAppliance={removeApplianceAt}
        starterSets={homeStarterSets.map(({ id, label, description }) => ({
          id,
          label,
          description,
        }))}
        onSelectStarterSet={addHomeStarterSet}
        onJumpToCard={(index) =>
          setExpandedCardIndices((prev) => ({ ...prev, [index]: true }))
        }
      />

      <section
        id="appliance-list"
        className="energy-panel-neutral scroll-mt-24 rounded-2xl border p-4 shadow-panel md:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-semibold">
              รายการเครื่องใช้ไฟฟ้าที่เลือกไว้
            </h2>
            <span className="inline-flex items-center rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
              {appliances.length} รายการ
            </span>
          </div>
          {appliances.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
                onClick={hasAnyExpandedCard ? collapseAllCards : expandAllCards}
              >
                {hasAnyExpandedCard ? "ย่อทั้งหมด" : "ขยายทั้งหมด"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-1.5 px-2.5 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                onClick={clearAll}
              >
                <Trash2 className="h-3.5 w-3.5" />
                ล้างทั้งหมด
              </Button>
            </div>
          ) : null}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          ปรับจำนวนและเวลาใช้งานได้ทันที หรือกด “ปรับละเอียด” เพื่อแก้กำลังไฟ, BTU/SEER และตารางแยก 7 วัน
        </p>

        {appliances.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-border px-5 py-10 text-center">
            <Zap className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 font-medium">ยังไม่มีเครื่องใช้ไฟฟ้า</p>
            <p className="mt-1 text-sm text-muted-foreground">
              เลือกชุดบ้านสำเร็จรูป หรือกดปุ่ม + ด้านบนเพื่อเริ่มต้น
            </p>
          </div>
        ) : (
          <div className="mt-4 grid min-w-0 grid-cols-1 gap-3">
            {appliances.map((item, index) => {
              const nameError = !item.name.trim()
                ? "กรุณาระบุชื่อเครื่องใช้ไฟฟ้า"
                : null;
              const powerW =
                item.powerUnit === "kW" ? item.power * 1000 : item.power;
              const powerError = !(powerW > 0)
                ? "กำลังไฟต้องมากกว่า 0 W"
                : null;
              const quantityError = !(item.quantity > 0)
                ? "จำนวนต้องมากกว่า 0"
                : null;
              const hasScheduledDay = (
                item.schedules?.length ? item.schedules : [item.schedule]
              ).some((schedule) => schedule.daysOfWeek.length > 0);
              const hasError = Boolean(
                nameError || powerError || quantityError || !hasScheduledDay,
              );
              const isExpanded = Boolean(expandedCardIndices[index] || hasError);
              const formulaLocked = isFormulaLocked(item);
              const itemStat = perApplianceStats[index];

              return (
                <div
                  key={`${index}-${item.category}`}
                  id={`appliance-card-${index}`}
                  className={`min-w-0 scroll-mt-24 rounded-xl border p-3.5 transition-colors md:p-4 ${
                    isExpanded
                      ? "border-cyan-500/45 bg-cyan-500/[0.03] dark:border-cyan-400/45 dark:bg-[#132030]"
                      : "border-border bg-card/70 dark:border-cyan-400/18 dark:bg-[#111b28]/90"
                  }`}
                >
                  {/* Compact top bar: Name + Cost badge + Inline Qty + Details toggle + Delete */}
                  <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${categoryAccentDot(item.category)}`}
                      />
                      <span className="truncate text-sm font-semibold text-foreground">
                        {index + 1}. {item.name.trim() || "เครื่องใช้ไฟฟ้าใหม่"}
                      </span>
                      {item.category ? (
                        <span className="hidden shrink-0 rounded-full border border-border/70 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex">
                          {item.category}
                        </span>
                      ) : null}
                      {itemStat && itemStat.dailyKwh > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                          ~฿{itemStat.estimatedMonthlyThb.toLocaleString("th-TH")}/ด.
                          <span className="font-normal opacity-85">
                            · {formatNumber(itemStat.monthlyKwh)} หน่วย ({formatNumber(itemStat.sharePercent)}%)
                          </span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          ระบุเวลาใช้งานเพื่อดูค่าไฟต่อเดือน
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div
                        className="inline-flex h-8 items-center rounded-lg border border-border bg-background px-1"
                        aria-label={`จำนวน ${item.name}`}
                      >
                        <button
                          type="button"
                          aria-label={`ลดจำนวน ${item.name}`}
                          disabled={item.quantity <= 1}
                          onClick={() =>
                            update(index, {
                              quantity: Math.max(1, item.quantity - 1),
                            })
                          }
                          className="rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[2.2rem] text-center text-xs font-semibold tabular-nums text-foreground">
                          {item.quantity} เครื่อง
                        </span>
                        <button
                          type="button"
                          aria-label={`เพิ่มจำนวน ${item.name}`}
                          onClick={() =>
                            update(index, { quantity: item.quantity + 1 })
                          }
                          className="rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <Button
                        aria-expanded={isExpanded}
                        className="h-8 gap-1 px-2.5 text-xs"
                        variant={isExpanded ? "default" : "outline"}
                        size="sm"
                        onClick={() => toggleCardExpanded(index)}
                      >
                        {isExpanded ? (
                          <>
                            ซ่อนละเอียด
                            <ChevronUp className="h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            ปรับละเอียด
                            <ChevronDown className="h-3.5 w-3.5" />
                          </>
                        )}
                      </Button>

                      <Button
                        aria-label={`ลบ ${item.name}`}
                        className="h-8 w-8 shrink-0 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeApplianceAt(index)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Compact Schedule & 1-click Thai Time Presets row */}
                  <div className="mt-3 flex flex-col gap-2.5 rounded-lg border border-border/70 bg-muted/20 px-3 py-2.5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      {hasScheduledDay ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                          <Clock3 className="h-3.5 w-3.5 text-primary" />
                          {scheduleSummary(item)}
                        </span>
                      ) : (
                        <span
                          className="text-xs font-medium text-destructive"
                          role="alert"
                        >
                          ยังไม่ได้เลือกวันใช้งาน (ต้องเลือกอย่างน้อย 1 วัน)
                        </span>
                      )}
                      <div className="flex flex-wrap items-center gap-1">
                        {thaiTimePresets.map((tp) => {
                          const isCurrent =
                            item.schedule.startTime === tp.startTime &&
                            item.schedule.endTime === tp.endTime;
                          return (
                            <button
                              key={tp.label}
                              type="button"
                              onClick={() =>
                                updateAllSchedulesTime(index, {
                                  startTime: tp.startTime,
                                  endTime: tp.endTime,
                                })
                              }
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium transition ${
                                isCurrent
                                  ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-700 dark:border-cyan-400/60 dark:text-cyan-300"
                                  : "border-border bg-background text-muted-foreground hover:border-cyan-400/50 hover:text-foreground dark:border-white/10 dark:bg-[#0d1622]"
                              }`}
                            >
                              {tp.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {!isExpanded ? (
                      <div className="flex flex-wrap items-end gap-2">
                        <div className="w-[118px]">
                          <TimeField
                            label="เวลาเปิด"
                            value={item.schedule.startTime}
                            onChange={(startTime) =>
                              updateAllSchedulesTime(index, { startTime })
                            }
                          />
                        </div>
                        <div className="w-[118px]">
                          <TimeField
                            label="เวลาปิด"
                            value={item.schedule.endTime}
                            onChange={(endTime) =>
                              updateAllSchedulesTime(index, { endTime })
                            }
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {/* Expanded Details Drawer: Specs, BTU/SEER, Duty Cycle, 7-day grid */}
                  {isExpanded ? (
                    <div className="mt-3.5 border-t border-border/60 pt-3.5">
                      {formulaLocked ? (
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/25 bg-primary/5 px-3 py-1.5 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                            <Lock className="h-3.5 w-3.5" />
                            คำนวณวัตต์อัตโนมัติจากสเปกด้านล่าง
                          </span>
                          <button
                            className="inline-flex items-center gap-1 font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                            onClick={() =>
                              update(index, {
                                calculationMethod: "basic",
                                powerSource: "manual",
                              })
                            }
                            type="button"
                          >
                            <Unlock className="h-3 w-3" />
                            กรอกวัตต์เอง
                          </button>
                        </div>
                      ) : null}
                      <div className="grid min-w-0 grid-cols-1 items-start gap-3 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_0.75fr_1.1fr]">
                        <TextField
                          label="ชื่อเครื่องใช้ไฟฟ้า"
                          value={item.name}
                          placeholder="เช่น พัดลม, แอร์ห้องนอน"
                          error={nameError}
                          onChange={(name) => update(index, { name })}
                        />
                        <NumberField
                          label="กำลังไฟ (W)"
                          value={powerW}
                          min={1}
                          step={1}
                          disabled={formulaLocked}
                          placeholder="เช่น 800"
                          helperText={
                            formulaLocked
                              ? "ค่าเฉลี่ยที่คำนวณได้จากสูตรเฉพาะ"
                              : "วัตต์ (W) เช่น 800"
                          }
                          error={powerError}
                          onChange={(power) =>
                            update(index, {
                              power,
                              powerUnit: "W",
                              powerSource: "nameplate",
                              calculationMethod: "basic",
                            })
                          }
                        />
                        <NumberField
                          label="จำนวน (เครื่อง)"
                          value={item.quantity}
                          min={1}
                          step={1}
                          placeholder="เช่น 1"
                          helperText="เครื่อง เช่น 1"
                          error={quantityError}
                          onChange={(quantity) =>
                            update(index, {
                              quantity: Math.max(1, Math.round(quantity)),
                            })
                          }
                        />
                        <div className="grid gap-1">
                          <NumberField
                            label="จังหวะทำงานจริง (0–1)"
                            value={item.dutyCycle}
                            min={0.05}
                            step={0.05}
                            disabled={formulaLocked}
                            placeholder="เช่น 0.7"
                            helperText={
                              formulaLocked
                                ? "คำนวณจากสเปกอัตโนมัติ"
                                : "เช่น 0.7 = ทำงานจริง 70% ของเวลาที่เปิด"
                            }
                            onChange={(dutyCycle) =>
                              update(index, {
                                dutyCycle: Math.min(
                                  1,
                                  Math.max(0.05, dutyCycle || 0.05),
                                ),
                              })
                            }
                          />
                          {!formulaLocked ? (
                            <div className="flex flex-wrap gap-1">
                              {dutyCyclePresets.map((dp) => (
                                <button
                                  key={dp.value}
                                  type="button"
                                  onClick={() =>
                                    update(index, { dutyCycle: dp.value })
                                  }
                                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium transition ${
                                    Math.abs(item.dutyCycle - dp.value) < 0.01
                                      ? "border-primary bg-primary/15 text-primary"
                                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                                  }`}
                                >
                                  {dp.label}
                                </button>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>
                  {isAirConditioner(item) ? (
                    <div className="mt-3 grid grid-cols-1 items-start gap-3 rounded-md border border-primary/20 bg-primary/5 p-3 sm:grid-cols-2 xl:grid-cols-4">
                      <AcBtuField
                        value={item.coolingCapacityBtu ?? 9000}
                        onChange={(btu) =>
                          updateAirConditioner(
                            index,
                            btu,
                            item.compressorType ?? "inverter",
                            item.efficiencyRatio,
                          )
                        }
                      />
                      <label className="grid min-w-0 content-start gap-1 text-xs font-medium">
                        ระบบแอร์
                        <select
                          className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm"
                          value={item.compressorType ?? "inverter"}
                          onChange={(event) =>
                            updateAirConditioner(
                              index,
                              item.coolingCapacityBtu ?? 9000,
                              event.target.value as "inverter" | "fixed_speed",
                            )
                          }
                        >
                          <option value="inverter">
                            Inverter (ประหยัดไฟ · SEER)
                          </option>
                          <option value="fixed_speed">
                            ธรรมดา (Fixed Speed · EER)
                          </option>
                        </select>
                      </label>
                      <NumberField
                        label={
                          (item.compressorType ?? "inverter") === "inverter"
                            ? "ค่า SEER (BTU/Wh)"
                            : "ค่า EER (BTU/Wh)"
                        }
                        value={
                          item.efficiencyRatio ??
                          ((item.compressorType ?? "inverter") === "inverter"
                            ? 15
                            : 11.5)
                        }
                        min={5}
                        step={0.5}
                        placeholder="เช่น 15"
                        helperText={
                          (item.compressorType ?? "inverter") === "inverter"
                            ? "ดูเลข SEER จากฉลากเบอร์ 5 (ไม่ทราบใช้ค่าเริ่มต้นได้)"
                            : "ดูเลข EER จากฉลากเบอร์ 5 (ไม่ทราบใช้ค่าเริ่มต้นได้)"
                        }
                        onChange={(ratio) =>
                          updateAirConditioner(
                            index,
                            item.coolingCapacityBtu ?? 9000,
                            item.compressorType ?? "inverter",
                            ratio > 0 ? ratio : undefined,
                          )
                        }
                      />
                      <div className="rounded-md bg-background px-3 py-2 text-xs leading-5 text-muted-foreground">
                        <strong className="text-foreground">
                          สูตรที่คำนวณ:{" "}
                        </strong>
                        {(item.compressorType ?? "inverter") === "inverter"
                          ? "((BTU/SEER)/1000) × t"
                          : "((BTU/EER)/1000) × t × 0.7"}
                        <br />
                        แหล่งข้อมูล: {powerSourceLabel(item.powerSource)}
                      </div>
                    </div>
                  ) : null}
                  {isRefrigerator(item) ? (
                    <div className="mt-3 grid grid-cols-1 gap-3 rounded-md border border-primary/20 bg-primary/5 p-3 md:grid-cols-[minmax(240px,1.15fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-start">
                      <label className="grid min-w-0 content-start gap-1 text-xs font-medium">
                        วิธีคำนวณตู้เย็น
                        <select
                          className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm"
                          value={item.calculationMethod ?? "basic"}
                          onChange={(event) =>
                            updateRefrigerator(
                              index,
                              event.target.value as
                                | "basic"
                                | "refrigerator_label"
                                | "refrigerator_capacity",
                            )
                          }
                        >
                          <option value="basic">
                            ทั่วไป (กำลังไฟ × จังหวะทำงานจริง)
                          </option>
                          <option value="refrigerator_label">
                            ตามฉลากเบอร์ 5 (หน่วยไฟ/ปี)
                          </option>
                          <option value="refrigerator_capacity">
                            ตามขนาดตู้เย็น (จำนวนคิว)
                          </option>
                        </select>
                      </label>
                      {item.calculationMethod === "refrigerator_label" ? (
                        <NumberField
                          label="หน่วยไฟต่อปี (kWh/ปี)"
                          value={item.annualEnergyKwh ?? 400}
                          min={50}
                          step={10}
                          helperText="ค่าพลังงานไฟฟ้าต่อปีบนฉลากเบอร์ 5"
                          onChange={(val) =>
                            updateRefrigerator(index, "refrigerator_label", val)
                          }
                        />
                      ) : item.calculationMethod === "refrigerator_capacity" ? (
                        <NumberField
                          label="ความจุตู้เย็น (คิว / cu.ft.)"
                          value={item.capacityCuFt ?? 10}
                          min={1}
                          step={0.5}
                          helperText="สูตร: (คิว × 3.417) ÷ 30 ต่อวัน"
                          onChange={(val) =>
                            updateRefrigerator(
                              index,
                              "refrigerator_capacity",
                              val,
                            )
                          }
                        />
                      ) : (
                        <div className="rounded-md bg-background px-3 py-2 text-xs leading-5 text-muted-foreground md:col-span-2 md:self-center">
                          เลือกดูจากฉลากเบอร์ 5 หรือขนาดคิวตู้เย็น
                          เพื่อให้คำนวณค่าไฟได้แม่นขึ้น
                        </div>
                      )}
                      {item.calculationMethod === "refrigerator_label" ||
                      item.calculationMethod === "refrigerator_capacity" ? (
                        <div className="rounded-md bg-background px-3 py-2 text-xs leading-5 text-muted-foreground">
                          <strong className="text-foreground">
                            หน่วยต่อวัน:{" "}
                          </strong>
                          {formatNumber(
                            calculateRefrigeratorDailyKwh({
                              mode: item.calculationMethod,
                              annualEnergyKwh: item.annualEnergyKwh,
                              capacityCuFt: item.capacityCuFt,
                            }),
                          )}{" "}
                          kWh/วัน
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  {isRiceCooker(item) ? (
                    <div
                      className={`mt-3 grid gap-3 rounded-md border border-primary/20 bg-primary/5 p-3 ${
                        item.calculationMethod === "rice_cooker_dual"
                          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.4fr)_repeat(4,minmax(0,1fr))] lg:items-start"
                          : "grid-cols-1 md:grid-cols-[minmax(220px,280px)_minmax(0,1fr)] md:items-center"
                      }`}
                    >
                      <label className="grid min-w-0 content-start gap-1 text-xs font-medium">
                        วิธีคำนวณหม้อหุงข้าว
                        <select
                          className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm"
                          value={item.calculationMethod ?? "basic"}
                          onChange={(event) =>
                            updateRiceCooker(
                              index,
                              event.target.value as "basic" | "rice_cooker_dual",
                            )
                          }
                        >
                          <option value="basic">
                            ทั่วไป (กำลังไฟ × จังหวะทำงานจริง)
                          </option>
                          <option value="rice_cooker_dual">
                            แยกโหมด หุง + อุ่น (Cook + Warm)
                          </option>
                        </select>
                      </label>
                      {item.calculationMethod === "rice_cooker_dual" ? (
                        <>
                          <NumberField
                            label="กำลังไฟตอนหุง (W)"
                            value={item.cookPowerW ?? 700}
                            min={100}
                            step={50}
                            onChange={(cookPowerW) =>
                              updateRiceCooker(index, "rice_cooker_dual", {
                                cookPowerW,
                              })
                            }
                          />
                          <NumberField
                            label="เวลาหุง (ชม./วัน)"
                            value={item.cookHoursPerDay ?? 0.5}
                            min={0.1}
                            step={0.1}
                            onChange={(cookHoursPerDay) =>
                              updateRiceCooker(index, "rice_cooker_dual", {
                                cookHoursPerDay,
                              })
                            }
                          />
                          <NumberField
                            label="กำลังไฟตอนอุ่น (W)"
                            value={item.warmPowerW ?? 50}
                            min={0}
                            step={5}
                            onChange={(warmPowerW) =>
                              updateRiceCooker(index, "rice_cooker_dual", {
                                warmPowerW,
                              })
                            }
                          />
                          <NumberField
                            label="เวลาอุ่น (ชม./วัน)"
                            value={item.warmHoursPerDay ?? 4}
                            min={0}
                            step={0.5}
                            onChange={(warmHoursPerDay) =>
                              updateRiceCooker(index, "rice_cooker_dual", {
                                warmHoursPerDay,
                              })
                            }
                          />
                        </>
                      ) : (
                        <div className="rounded-md bg-background px-3 py-2 text-xs leading-5 text-muted-foreground">
                          เลือก &ldquo;แยกโหมด หุง + อุ่น&rdquo;
                          เพื่อให้คำนวณค่าไฟตอนหุงกับตอนอุ่นได้แม่นขึ้น
                        </div>
                      )}
                    </div>
                  ) : null}
                  <div className="mt-4 rounded-md border border-border bg-muted/20 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          ตารางเวลาแยกตามวัน (จ.–อา.)
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          แตะเลือกวันที่มีการเปิดใช้งาน เพื่อปรับเวลาเปิด–ปิดแยกกันได้
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          className="h-8 px-3 text-xs"
                          variant="outline"
                          onClick={() => copyDaySchedule(index, 1, [6, 0])}
                        >
                          คัดลอก จ.–ศ. ไป ส.–อา.
                        </Button>
                        <Button
                          className="h-8 px-3 text-xs"
                          variant="outline"
                          onClick={() =>
                            copyDaySchedule(
                              index,
                              1,
                              days.map((day) => day.value),
                            )
                          }
                        >
                          เปิดใช้ทุกวัน
                        </Button>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-2.5 lg:grid-cols-2 2xl:grid-cols-3">
                      {days.map((day) => {
                        const schedule = scheduleForDay(item, day.value);
                        const active = Boolean(schedule);
                        return (
                          <div
                            key={day.value}
                            className={`grid grid-cols-[auto_1fr_1fr] items-end gap-2 rounded-md border p-2 transition-colors ${active ? day.activeCardClass : "border-border bg-muted/40"}`}
                          >
                            <button
                              aria-label={`${day.label}: ${active ? "กำลังใช้งาน กดเพื่อปิด" : "ปิดอยู่ กดเพื่อเปิดใช้งาน"}`}
                              aria-pressed={active}
                              className={`flex h-10 min-w-12 flex-col items-center justify-center rounded-md px-2 text-xs font-semibold transition-colors ${active ? day.activeButtonClass : "border border-border bg-background text-muted-foreground hover:bg-muted"}`}
                              onClick={() =>
                                updateDaySchedule(
                                  index,
                                  day.value,
                                  active ? null : {},
                                )
                              }
                              type="button"
                            >
                              <span>{day.label}</span>
                              <span className="text-[10px] font-normal">
                                {active ? "เปิดใช้" : "ปิดอยู่"}
                              </span>
                            </button>
                            <TimeField
                              label="เวลาเปิด"
                              value={
                                schedule?.startTime ?? item.schedule.startTime
                              }
                              disabled={!active}
                              onChange={(startTime) =>
                                updateDaySchedule(index, day.value, {
                                  startTime,
                                })
                              }
                            />
                            <TimeField
                              label="เวลาปิด"
                              value={schedule?.endTime ?? item.schedule.endTime}
                              disabled={!active}
                              onChange={(endTime) =>
                                updateDaySchedule(index, day.value, {
                                  endTime,
                                })
                              }
                            />
                          </div>
                        );
                      })}
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">
                      หากเวลาปิดน้อยกว่าเวลาเปิด
                      ระบบจะคำนวณว่าเปิดต่อเนื่องข้ามเที่ยงคืน เช่น
                      18:00–06:00 น.
                    </p>
                  </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <HourlyLoadDashboard
        hasAppliances={hasAppliances}
        displayedEstimatedBillThb={displayedEstimatedBillThb}
        displayedMonthlyKwh={displayedMonthlyKwh}
        rawMonthlyKwh={rawMonthlyKwh}
        displayedDailyKwh={displayedDailyKwh}
        displayedPeakKw={displayedPeakKw}
        activeBillScaleFactor={activeBillScaleFactor}
        quickBillMatchPercent={quickBillCalibration?.matchPercent ?? null}
        billBenchmark={billBenchmark}
        billMatchPercent={billMatchPercent}
        peakBreakdown={peakBreakdown}
        chartData={displayedChartData}
        simulationDays={simulationDays}
        isFullMonthWindow={isFullMonthWindow}
        onSelectFullMonth={() => {
          setStartDate("2026-07-01");
          setEndDate("2026-07-31");
        }}
        onSelectWeekly={() => {
          setStartDate("2026-07-01");
          setEndDate("2026-07-07");
        }}
      />

      {validationIssues.length ? (
        <div className="rounded-lg border border-warning bg-warning/10 p-4 text-sm">
          <p className="font-semibold">
            <AlertCircle className="mr-2 inline h-4 w-4" />
            ข้อมูลที่ยังไม่ครบ
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            {validationIssues.slice(0, 5).map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="sticky bottom-2.5 z-10 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border/80 bg-card/95 px-3.5 py-2.5 shadow-float backdrop-blur-md dark:border-cyan-400/25 dark:bg-[#0C1420]/92 dark:shadow-[0_12px_36px_rgba(0,0,0,0.55)] sm:flex-nowrap">
        <a
          className="hidden h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-border px-4 text-sm font-medium hover:bg-muted sm:inline-flex"
          href="/"
        >
          <ArrowLeft className="h-4 w-4" />
          ย้อนกลับ
        </a>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          {!hasAppliances ? (
            <p className="text-center text-xs text-muted-foreground sm:text-right">
              เลือกชุดบ้านหรือกด + เพิ่มเครื่องใช้ไฟฟ้าอย่างน้อย 1 รายการ
            </p>
          ) : simulation ? (
            <p className="text-center text-xs font-medium tabular-nums text-foreground sm:text-right">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-700 dark:text-emerald-300">
                {appliances.length} รายการ · ~
                {Math.round(displayedMonthlyKwh).toLocaleString("th-TH")}{" "}
                หน่วย/เดือน (~฿
                {displayedEstimatedBillThb.toLocaleString("th-TH")}/ด.)
                {activeBillScaleFactor !== 1 ? " · ปรับตามค่าไฟจริง" : ""}
              </span>
            </p>
          ) : null}
          <Button
            className="w-full shrink-0 sm:w-auto"
            disabled={
              !simulation ||
              validationIssues.length > 0 ||
              saveStatus === "saving"
            }
            onClick={() => void saveLoadProfile(nextTarget ?? "tou")}
          >
            <span>
              {saveStatus === "saving"
                ? "กำลังบันทึกและไปต่อ..."
                : nextTarget
                  ? NAV_NEXT_TARGETS[nextTarget].ctaLabel
                  : "วิเคราะห์ค่าไฟต่อ"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

const bangkokHourFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Bangkok",
  hour: "2-digit",
  hourCycle: "h23",
});

function buildHourlyChart(rows: LoadIntervalInput[]) {
  const buckets = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${String(hour).padStart(2, "0")}:00`,
    total: 0,
    count: 0,
  }));
  for (const row of rows) {
    const hour = Number(bangkokHourFormatter.format(new Date(row.timestamp)));
    const bucket = buckets[hour];
    if (!bucket) continue;
    bucket.total += row.powerKw ?? 0;
    bucket.count += 1;
  }
  return buckets.map((bucket, hour) => {
    const loadKw = bucket.count ? bucket.total / bucket.count : 0;
    const isOnPeak = hour >= 9 && hour < 22;
    return {
      hour: bucket.hour,
      loadKw,
      peakKw: hour >= 9 && hour <= 22 ? loadKw : null,
      offPeakKw: hour <= 9 || hour >= 22 ? loadKw : null,
      isOnPeak,
      periodLabel: isOnPeak ? "On-Peak" : "Off-Peak",
    };
  });
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  error,
  helperText,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string | null;
  helperText?: string;
}) {
  return (
    <label className="grid min-w-0 content-start gap-1 text-xs font-medium">
      {label}
      <input
        aria-label={label}
        aria-invalid={Boolean(error)}
        placeholder={placeholder}
        className={`h-10 w-full min-w-0 rounded-md border bg-background px-3 text-sm ${
          error ? "border-destructive bg-destructive/5" : "border-input"
        }`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? (
        <p className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-[11px] text-muted-foreground">{helperText}</p>
      ) : null}
    </label>
  );
}
function TimeField({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={`grid min-w-0 content-start gap-1 text-xs font-medium ${disabled ? "text-muted-foreground" : ""}`}
    >
      {label}
      <ThaiTimeSelect
        ariaLabel={label}
        disabled={disabled}
        onChange={onChange}
        value={value}
      />
    </label>
  );
}
function AcBtuField({
  value,
  onChange,
}: {
  value: number;
  onChange: (btu: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft((prev) => {
      const parsed = Number(prev);
      return Number.isFinite(parsed) && Math.round(parsed) === value
        ? prev
        : String(value);
    });
  }, [value]);

  return (
    <div className="grid min-w-0 content-start gap-1 text-xs font-medium">
      <label className="grid min-w-0 gap-1">
        ขนาดแอร์ (BTU)
        <div className="relative">
          <input
            aria-label="ขนาดแอร์ (BTU)"
            type="number"
            inputMode="numeric"
            min={1000}
            max={200000}
            step={100}
            placeholder="เช่น 12283"
            value={draft}
            onChange={(event) => {
              const raw = event.target.value;
              setDraft(raw);
              const num = Number(raw);
              if (Number.isFinite(num) && num >= 1000 && num <= 200_000) {
                onChange(Math.round(num));
              }
            }}
            onBlur={() => {
              const num = Number(draft);
              if (!draft.trim() || !Number.isFinite(num) || num < 1000) {
                setDraft(String(value));
              } else if (num > 200_000) {
                setDraft("200000");
                onChange(200_000);
              } else {
                setDraft(String(Math.round(num)));
              }
            }}
            className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 pr-11 text-sm tabular-nums"
          />
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">
            BTU
          </span>
        </div>
      </label>
      <div className="mt-0.5 flex flex-wrap gap-1">
        {airConditionerSizes.map((size) => {
          const active = value === size.btu;
          return (
            <button
              key={size.btu}
              type="button"
              title={`${size.btu.toLocaleString("th-TH")} BTU`}
              onClick={() => {
                setDraft(String(size.btu));
                onChange(size.btu);
              }}
              className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium tabular-nums transition ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:border-primary/60 hover:text-foreground"
              }`}
            >
              {size.btu / 1000}k
            </button>
          );
        })}
      </div>
      <p className="text-[11px] font-normal text-muted-foreground">
        พิมพ์ค่าจากฉลากเบอร์ 5 ได้เลย หรือกดเลือกขนาดยอดฮิต
      </p>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  step,
  placeholder,
  error,
  helperText,
  disabled = false,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  step?: number;
  placeholder?: string;
  error?: string | null;
  helperText?: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={`grid min-w-0 content-start gap-1 text-xs font-medium ${disabled ? "text-muted-foreground" : ""}`}
    >
      {label}
      <input
        aria-label={label}
        aria-invalid={Boolean(error)}
        disabled={disabled}
        placeholder={placeholder}
        className={`h-10 w-full min-w-0 rounded-md border bg-background px-3 text-sm disabled:cursor-not-allowed disabled:bg-muted/60 disabled:opacity-75 ${
          error ? "border-destructive bg-destructive/5" : "border-input"
        }`}
        inputMode="decimal"
        type="number"
        value={value || ""}
        min={min}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {error ? (
        <p className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-[11px] text-muted-foreground">{helperText}</p>
      ) : null}
    </label>
  );
}
function categoryAccentDot(category: string): string {
  if (category.includes("ปรับอากาศ")) {
    return "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.65)]";
  }
  if (category.includes("ตู้เย็น")) {
    return "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.65)]";
  }
  if (category.includes("น้ำอุ่น") || category.includes("ครัว")) {
    return "bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.65)]";
  }
  if (category.includes("แสงสว่าง")) {
    return "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.65)]";
  }
  if (category.includes("ซักผ้า") || category.includes("ปั๊ม")) {
    return "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.65)]";
  }
  return "bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.65)]";
}

function addHoursToTime(startTime: string, hoursToAdd: number): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(startTime.trim());
  const baseMinutes = match
    ? Number(match[1]) * 60 + Number(match[2])
    : 17 * 60 + 30;
  const totalMinutes =
    ((baseMinutes + Math.round(hoursToAdd * 60)) % (24 * 60) + 24 * 60) %
    (24 * 60);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function estimateThaiMonthlyBillThb(kwh: number, billDate: string): number {
  if (!Number.isFinite(kwh) || kwh <= 0) return 0;
  try {
    const tariff = getOfficialThaiTariff({
      authority: "PEA",
      customerSegment: "residential",
      meterMode: "normal",
      billDate,
      monthlyEnergyKwh: kwh,
      voltageLevel: "low_voltage",
    });
    const bill = calculateNormalBill({
      tariffVersion: tariff,
      billDate,
      energyKwh: String(kwh),
    });
    const total = Number(bill.grandTotal);
    if (Number.isFinite(total) && total > 0) return total;
  } catch {
    // fall back to blended rate if billDate is outside verified tariff range
  }
  return kwh * 4.45;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(
    Number.isFinite(value) ? value : 0,
  );
}

function isAirConditioner(item: ApplianceInput) {
  return (
    item.applianceKind === "air_conditioner" ||
    item.category === "เครื่องปรับอากาศ"
  );
}

function isRefrigerator(item: ApplianceInput) {
  return item.category === "ตู้เย็น" || item.name.includes("ตู้เย็น");
}

function isRiceCooker(item: ApplianceInput) {
  return (
    item.calculationMethod === "rice_cooker_dual" ||
    item.name.includes("หม้อหุงข้าว")
  );
}

function isFormulaLocked(item: ApplianceInput) {
  return (
    item.calculationMethod === "ac_efficiency" ||
    item.calculationMethod === "refrigerator_label" ||
    item.calculationMethod === "refrigerator_capacity" ||
    item.calculationMethod === "rice_cooker_dual"
  );
}

function powerSourceLabel(source: ApplianceInput["powerSource"]) {
  if (source === "nameplate") return "ผู้ใช้ระบุจากฉลากเครื่องจริง";
  if (source === "manual") return "ผู้ใช้ระบุเอง";
  return "ค่ามาตรฐานจากขนาด BTU";
}
