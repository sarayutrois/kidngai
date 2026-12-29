import type {
  ApplianceInput,
  ApplianceScheduleInput,
} from "@thai-energy-planner/shared-types";
import type { StoredApplianceWorkspace } from "@/lib/local-appliance-workspace";
import type { LocalLoadProfileSnapshot } from "@/lib/local-load-profile";
import type { StoredSolarAnalysis } from "@/lib/local-solar-analysis";
import type { SolarAssumptionSettings } from "@/lib/solar-assumptions";
import type { StoredBillWorkspace } from "@/lib/local-analysis-snapshot";

export type SmartHomeRoomId = "bedroom" | "living" | "kitchen" | "garage";
export type SmartBuildingType = "home" | "shop" | "business";
export type CompareScenarioMode = "no_solar" | "solar" | "solar_bess";

export const DEFAULT_BATTERY_CAPACITY_KWH: Record<SmartBuildingType, number> = {
  home: 10,
  shop: 15,
  business: 30,
};

export const DEFAULT_BATTERY_MAX_KW: Record<SmartBuildingType, number> = {
  home: 5,
  shop: 7,
  business: 15,
};

export const BUILDING_SOLAR_DEFAULT_KWP: Record<SmartBuildingType, number> = {
  home: 3.6,
  shop: 5.5,
  business: 10.0,
};

export type SmartHomeDataSourceKind =
  | "demo"
  | "user_appliances"
  | "user_load_profile";

export type SmartHomeRoomModel = {
  id: SmartHomeRoomId;
  name: string;
  applianceSummary: string;
  applianceCount: number;
  scheduleLabel: string;
  /** Rated watts used when manually forced ON outside its scheduled hours. */
  ratedWatts: number;
  /** Scheduled watts per hour (0..23) on weekdays (Mon-Fri). */
  weekdayHourlyWatts: number[];
  /** Scheduled watts per hour (0..23) on weekends (Sat-Sun). */
  weekendHourlyWatts: number[];
};

export type SmartHome3DDataModel = {
  sourceKind: SmartHomeDataSourceKind;
  sourceLabel: string;
  hasUserData: boolean;
  applianceCount: number;
  rooms: SmartHomeRoomModel[];
  solarSizeKwp: number;
  solarPeakDcKw: number;
  solarSourceLabel: string;
  hasUserSolar: boolean;
  estimatedDailyKwh: number;
  estimatedMonthlyKwh: number;
  billBenchmark: {
    monthCount: number;
    avgMonthlyKwh: number;
  } | null;
};

export const DEMO_SOLAR_SIZE_KWP = 3.6;
export const SOLAR_DC_DERATE_FACTOR = 0.86;

const ROOM_META: Record<SmartHomeRoomId, { name: string }> = {
  bedroom: { name: "ห้องนอนชั้นบน" },
  living: { name: "ห้องนั่งเล่น" },
  kitchen: { name: "ห้องครัว" },
  garage: { name: "โรงจอดรถ & ซักล้าง" },
};

const ROOM_ORDER: SmartHomeRoomId[] = ["bedroom", "living", "kitchen", "garage"];

const METER_PROFILE_ROOM_SHARES: Record<
  SmartHomeRoomId,
  { share: number; summary: string }
> = {
  bedroom: { share: 0.3, summary: "สัดส่วนโหลดห้องนอน (จากไฟล์มิเตอร์)" },
  living: { share: 0.35, summary: "สัดส่วนโหลดพื้นที่ส่วนกลาง (จากไฟล์มิเตอร์)" },
  kitchen: { share: 0.15, summary: "สัดส่วนโหลดครัวและตู้เย็น (จากไฟล์มิเตอร์)" },
  garage: { share: 0.2, summary: "สัดส่วนโหลดซักล้าง/EV (จากไฟล์มิเตอร์)" },
};

function createHourlyArray(fn: (hour: number) => number): number[] {
  return Array.from({ length: 24 }, (_, hour) => Math.max(0, Math.round(fn(hour))));
}

export function buildDemoSmartHome3DData(
  buildingType: SmartBuildingType = "home",
): SmartHome3DDataModel {
  if (buildingType === "shop") {
    const rooms: SmartHomeRoomModel[] = [
      {
        id: "bedroom",
        name: "โซนพักผ่อนชั้น 2",
        applianceSummary: "แอร์ Inverter 12,000 BTU + ไฟตกแต่ง",
        applianceCount: 2,
        scheduleLabel: "10:00–20:00 น.",
        ratedWatts: 920,
        weekdayHourlyWatts: createHourlyArray((h) => (h >= 10 && h < 20 ? 920 : 0)),
        weekendHourlyWatts: createHourlyArray((h) => (h >= 9 && h < 21 ? 1050 : 0)),
      },
      {
        id: "living",
        name: "โซนโคเวิร์กกิ้ง & จอเมนู",
        applianceSummary: "แอร์ 18,000 BTU + จอทีวี + คอมพิวเตอร์",
        applianceCount: 3,
        scheduleLabel: "09:00–21:00 น.",
        ratedWatts: 1620,
        weekdayHourlyWatts: createHourlyArray((h) => (h >= 9 && h < 21 ? 1620 : 0)),
        weekendHourlyWatts: createHourlyArray((h) => (h >= 9 && h < 22 ? 1780 : 0)),
      },
      {
        id: "kitchen",
        name: "บาร์กาแฟ & ตู้แช่เครื่องดื่ม",
        applianceSummary: "เครื่องชงกาแฟ + ตู้แช่เค้ก + ตู้แช่เย็น",
        applianceCount: 3,
        scheduleLabel: "07:00–19:00 น. (ตู้แช่ 24 ชม.)",
        ratedWatts: 2450,
        weekdayHourlyWatts: createHourlyArray((h) => (h >= 7 && h < 19 ? 2450 : 480)),
        weekendHourlyWatts: createHourlyArray((h) => (h >= 7 && h < 20 ? 2750 : 520)),
      },
      {
        id: "garage",
        name: "จุดชาร์จรถ & ส่งของ",
        applianceSummary: "EV Wallbox 3.7 kW / ป้ายไฟหน้าร้าน",
        applianceCount: 2,
        scheduleLabel: "18:00–23:00 น.",
        ratedWatts: 2200,
        weekdayHourlyWatts: createHourlyArray((h) => (h >= 18 && h < 23 ? 2200 : 120)),
        weekendHourlyWatts: createHourlyArray((h) => (h >= 17 && h < 23 ? 2400 : 120)),
      },
    ];
    const sizeKwp = BUILDING_SOLAR_DEFAULT_KWP.shop;
    const estimatedDailyKwh = computeWeightedDailyKwh(rooms);
    return {
      sourceKind: "demo",
      sourceLabel: "ข้อมูลร้านค้า/คาเฟ่ตัวอย่าง",
      hasUserData: false,
      applianceCount: 10,
      rooms,
      solarSizeKwp: sizeKwp,
      solarPeakDcKw: Number((sizeKwp * SOLAR_DC_DERATE_FACTOR).toFixed(2)),
      solarSourceLabel: `Solar ร้านค้า ${sizeKwp.toFixed(1)} kWp`,
      hasUserSolar: false,
      estimatedDailyKwh,
      estimatedMonthlyKwh: Number((estimatedDailyKwh * 30.44).toFixed(1)),
      billBenchmark: null,
    };
  }

  if (buildingType === "business") {
    const rooms: SmartHomeRoomModel[] = [
      {
        id: "bedroom",
        name: "ห้องประชุม & ทีมงาน",
        applianceSummary: "แอร์สำนักงาน 24,000 BTU + โปรเจกเตอร์",
        applianceCount: 2,
        scheduleLabel: "08:30–18:00 น.",
        ratedWatts: 2150,
        weekdayHourlyWatts: createHourlyArray((h) => (h >= 8 && h < 18 ? 2150 : 0)),
        weekendHourlyWatts: createHourlyArray((h) => (h >= 10 && h < 15 ? 850 : 0)),
      },
      {
        id: "living",
        name: "ห้องผู้บริหาร & KPI Wall",
        applianceSummary: "แอร์ 18,000 BTU + จอ KPI + คอมพิวเตอร์",
        applianceCount: 3,
        scheduleLabel: "08:00–19:00 น.",
        ratedWatts: 1850,
        weekdayHourlyWatts: createHourlyArray((h) => (h >= 8 && h < 19 ? 1850 : 0)),
        weekendHourlyWatts: createHourlyArray((h) => (h >= 9 && h < 16 ? 700 : 0)),
      },
      {
        id: "kitchen",
        name: "เซิร์ฟเวอร์ & ห้องเย็นสินค้า",
        applianceSummary: "ตู้ Server Rack 24 ชม. + Chiller",
        applianceCount: 3,
        scheduleLabel: "ตลอด 24 ชม.",
        ratedWatts: 2680,
        weekdayHourlyWatts: createHourlyArray((h) => (h >= 8 && h < 18 ? 2680 : 1450)),
        weekendHourlyWatts: createHourlyArray(() => 1450),
      },
      {
        id: "garage",
        name: "โกดัง & รถส่งของ EV",
        applianceSummary: "ตู้ชาร์จรถส่งของ EV + ไฟคลังสินค้า",
        applianceCount: 2,
        scheduleLabel: "19:00–02:00 น.",
        ratedWatts: 4200,
        weekdayHourlyWatts: createHourlyArray((h) => (h >= 19 || h < 2 ? 4200 : 320)),
        weekendHourlyWatts: createHourlyArray((h) => (h >= 20 || h < 1 ? 3000 : 250)),
      },
    ];
    const sizeKwp = BUILDING_SOLAR_DEFAULT_KWP.business;
    const estimatedDailyKwh = computeWeightedDailyKwh(rooms);
    return {
      sourceKind: "demo",
      sourceLabel: "ข้อมูลธุรกิจ/ออฟฟิศตัวอย่าง",
      hasUserData: false,
      applianceCount: 10,
      rooms,
      solarSizeKwp: sizeKwp,
      solarPeakDcKw: Number((sizeKwp * SOLAR_DC_DERATE_FACTOR).toFixed(2)),
      solarSourceLabel: `Solar ธุรกิจ ${sizeKwp.toFixed(1)} kWp`,
      hasUserSolar: false,
      estimatedDailyKwh,
      estimatedMonthlyKwh: Number((estimatedDailyKwh * 30.44).toFixed(1)),
      billBenchmark: null,
    };
  }

  const rooms: SmartHomeRoomModel[] = [
    {
      id: "bedroom",
      name: ROOM_META.bedroom.name,
      applianceSummary: "แอร์ Inverter 12,000 BTU",
      applianceCount: 1,
      scheduleLabel: "18:00–06:00 น.",
      ratedWatts: 715,
      weekdayHourlyWatts: createHourlyArray((h) => (h >= 18 || h < 6 ? 715 : 0)),
      weekendHourlyWatts: createHourlyArray((h) => (h >= 18 || h < 6 ? 715 : 0)),
    },
    {
      id: "living",
      name: ROOM_META.living.name,
      applianceSummary: "แอร์ 18,000 BTU + สมาร์ททีวี",
      applianceCount: 2,
      scheduleLabel: "13:00–22:00 น.",
      ratedWatts: 1170,
      weekdayHourlyWatts: createHourlyArray((h) => (h >= 13 && h < 22 ? 1170 : 0)),
      weekendHourlyWatts: createHourlyArray((h) => (h >= 13 && h < 22 ? 1170 : 0)),
    },
    {
      id: "kitchen",
      name: ROOM_META.kitchen.name,
      applianceSummary: "ตู้เย็น 24 ชม. + หม้อหุงข้าว",
      applianceCount: 2,
      scheduleLabel: "ตลอด 24 ชม.",
      ratedWatts: 190,
      weekdayHourlyWatts: createHourlyArray(() => 190),
      weekendHourlyWatts: createHourlyArray(() => 190),
    },
    {
      id: "garage",
      name: ROOM_META.garage.name,
      applianceSummary: "EV Charger / เครื่องซักผ้า & ปั๊มน้ำ",
      applianceCount: 2,
      scheduleLabel: "19:00–24:00 น.",
      ratedWatts: 870,
      weekdayHourlyWatts: createHourlyArray((h) => (h >= 19 || h === 0 ? 870 : 0)),
      weekendHourlyWatts: createHourlyArray((h) => (h >= 19 || h === 0 ? 870 : 0)),
    },
  ];

  const estimatedDailyKwh = computeWeightedDailyKwh(rooms);
  return {
    sourceKind: "demo",
    sourceLabel: "ข้อมูลบ้านตัวอย่าง",
    hasUserData: false,
    applianceCount: 7,
    rooms,
    solarSizeKwp: DEMO_SOLAR_SIZE_KWP,
    solarPeakDcKw: Number((DEMO_SOLAR_SIZE_KWP * SOLAR_DC_DERATE_FACTOR).toFixed(2)),
    solarSourceLabel: `Solar จำลอง ${DEMO_SOLAR_SIZE_KWP.toFixed(1)} kWp`,
    hasUserSolar: false,
    estimatedDailyKwh,
    estimatedMonthlyKwh: Number((estimatedDailyKwh * 30.44).toFixed(1)),
    billBenchmark: null,
  };
}

function parseMinutes(hhmm: string): number {
  const [hourStr, minStr] = hhmm.split(":");
  const hour = Number(hourStr);
  const min = Number(minStr ?? "0");
  if (!Number.isFinite(hour) || !Number.isFinite(min)) return 0;
  return Math.max(0, Math.min(23, hour)) * 60 + Math.max(0, Math.min(59, min));
}

function intervalOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): number {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
}

export function scheduleOverlapFractionInHour(
  schedule: Pick<ApplianceScheduleInput, "startTime" | "endTime">,
  hour: number,
): number {
  const startMin = parseMinutes(schedule.startTime);
  const endMin = parseMinutes(schedule.endTime);
  if (startMin === endMin) return 1;

  const hStart = hour * 60;
  const hEnd = (hour + 1) * 60;

  if (startMin < endMin) {
    return intervalOverlap(startMin, endMin, hStart, hEnd) / 60;
  }
  const overlapLate = intervalOverlap(startMin, 1440, hStart, hEnd);
  const overlapEarly = intervalOverlap(0, endMin, hStart, hEnd);
  return Math.min(1, (overlapLate + overlapEarly) / 60);
}

export function applianceEffectiveBaseWatts(item: ApplianceInput): number {
  const powerW = item.powerUnit === "kW" ? item.power * 1000 : item.power;
  return Math.max(0, powerW * item.quantity * item.dutyCycle);
}

export function computeApplianceWattsAtHour(
  item: ApplianceInput,
  hour: number,
  isWeekend: boolean,
): number {
  const baseWatts = applianceEffectiveBaseWatts(item);
  if (baseWatts <= 0) return 0;

  const targetDays = isWeekend ? [6, 0] : [1, 2, 3, 4, 5];
  const schedules =
    item.schedules && item.schedules.length > 0 ? item.schedules : [item.schedule];

  let totalFraction = 0;
  for (const day of targetDays) {
    let dayFraction = 0;
    for (const schedule of schedules) {
      if (schedule.daysOfWeek.includes(day)) {
        dayFraction = Math.min(
          1,
          dayFraction + scheduleOverlapFractionInHour(schedule, hour),
        );
      }
    }
    totalFraction += dayFraction;
  }

  return baseWatts * (totalFraction / targetDays.length);
}

export function classifyApplianceToRoom(
  item: ApplianceInput,
  acCounts: { bedroom: number; living: number },
): SmartHomeRoomId {
  const text = `${item.name} ${item.category}`.toLowerCase();

  if (
    text.includes("ครัว") ||
    text.includes("ตู้เย็น") ||
    text.includes("หม้อหุงข้าว") ||
    text.includes("ไมโครเวฟ") ||
    text.includes("กระติก") ||
    text.includes("ล้างจาน") ||
    text.includes("กาต้ม") ||
    text.includes("เตา") ||
    text.includes("ตู้แช่") ||
    text.includes("fridge") ||
    text.includes("kitchen")
  ) {
    return "kitchen";
  }

  if (
    text.includes("ยานยนต์") ||
    text.includes("ev") ||
    text.includes("ชาร์จ") ||
    text.includes("wallbox") ||
    text.includes("ซัก") ||
    text.includes("อบผ้า") ||
    text.includes("ปั๊ม") ||
    text.includes("โรงจอด") ||
    text.includes("garage")
  ) {
    return "garage";
  }

  if (
    text.includes("ห้องนอน") ||
    text.includes("นอน") ||
    text.includes("น้ำอุ่น") ||
    text.includes("ไดร์") ||
    text.includes("ฟอกอากาศ") ||
    text.includes("bedroom")
  ) {
    if (isAirConditioner(item)) acCounts.bedroom += 1;
    return "bedroom";
  }

  if (
    text.includes("นั่งเล่น") ||
    text.includes("รับแขก") ||
    text.includes("โถง") ||
    text.includes("ชั้นล่าง") ||
    text.includes("ทำงาน") ||
    text.includes("สำนักงาน") ||
    text.includes("living")
  ) {
    if (isAirConditioner(item)) acCounts.living += 1;
    return "living";
  }

  if (isAirConditioner(item)) {
    const startHour = Math.floor(parseMinutes(item.schedule.startTime) / 60);
    const isDaytimeAc = startHour >= 8 && startHour < 17;
    if (!isDaytimeAc && acCounts.bedroom === 0) {
      acCounts.bedroom += 1;
      return "bedroom";
    }
    acCounts.living += 1;
    return "living";
  }

  return "living";
}

function isAirConditioner(item: ApplianceInput): boolean {
  const text = `${item.name} ${item.category}`.toLowerCase();
  return (
    item.applianceKind === "air_conditioner" ||
    text.includes("แอร์") ||
    text.includes("ปรับอากาศ")
  );
}

function summarizeRoomSchedule(items: ApplianceInput[]): string {
  if (items.length === 0) return "ยังไม่มีอุปกรณ์ในโซนนี้";
  const all24h = items.some(
    (item) => item.schedule.startTime === item.schedule.endTime,
  );
  if (items.length === 1) {
    const only = items[0]!;
    return only.schedule.startTime === only.schedule.endTime
      ? "ตลอด 24 ชม."
      : `${only.schedule.startTime}–${only.schedule.endTime} น.`;
  }
  if (all24h) {
    return `มีอุปกรณ์ทำงานตลอด 24 ชม. (${items.length} รายการ)`;
  }
  const first = items[0]!;
  return `${first.schedule.startTime}–${first.schedule.endTime} น. และอีก ${items.length - 1} รายการ`;
}

function summarizeRoomAppliances(items: ApplianceInput[]): string {
  if (items.length === 0) return "ยังไม่มีอุปกรณ์ในโซนนี้";
  const sorted = [...items].sort(
    (a, b) => applianceEffectiveBaseWatts(b) - applianceEffectiveBaseWatts(a),
  );
  const top = sorted[0]!;
  const topLabel = top.quantity > 1 ? `${top.name} ×${top.quantity}` : top.name;
  if (sorted.length === 1) return topLabel;
  if (sorted.length === 2) {
    const second = sorted[1]!;
    const secondLabel =
      second.quantity > 1 ? `${second.name} ×${second.quantity}` : second.name;
    return `${topLabel} + ${secondLabel}`;
  }
  return `${topLabel} และอีก ${sorted.length - 1} รายการ`;
}

function resolveSolarSpec(input: {
  solarAnalysis?: StoredSolarAnalysis | null | undefined;
  solarAssumptions?: SolarAssumptionSettings | null | undefined;
}): {
  solarSizeKwp: number;
  solarPeakDcKw: number;
  solarSourceLabel: string;
  hasUserSolar: boolean;
} {
  const recommendedSize =
    input.solarAnalysis?.result.analysis.sizing.recommended?.systemSizeKwp;
  const analyzedSize =
    input.solarAnalysis?.result.analysis.solarProfile.assumptionsSnapshot
      .systemSizeKwp;
  const fromAnalysis =
    recommendedSize && recommendedSize > 0
      ? recommendedSize
      : analyzedSize && analyzedSize > 0
        ? analyzedSize
        : null;

  if (fromAnalysis !== null) {
    return {
      solarSizeKwp: Number(fromAnalysis.toFixed(2)),
      solarPeakDcKw: Number((fromAnalysis * SOLAR_DC_DERATE_FACTOR).toFixed(2)),
      solarSourceLabel: `Solar ${fromAnalysis.toFixed(1)} kWp (จากผลประเมินของคุณ)`,
      hasUserSolar: true,
    };
  }

  const fromAssumptions = input.solarAssumptions?.systemSizeKwp;
  if (fromAssumptions && fromAssumptions > 0) {
    return {
      solarSizeKwp: Number(fromAssumptions.toFixed(2)),
      solarPeakDcKw: Number(
        (fromAssumptions * SOLAR_DC_DERATE_FACTOR).toFixed(2),
      ),
      solarSourceLabel: `Solar ${fromAssumptions.toFixed(1)} kWp (จากค่าตั้งต้นของคุณ)`,
      hasUserSolar: true,
    };
  }

  return {
    solarSizeKwp: DEMO_SOLAR_SIZE_KWP,
    solarPeakDcKw: Number(
      (DEMO_SOLAR_SIZE_KWP * SOLAR_DC_DERATE_FACTOR).toFixed(2),
    ),
    solarSourceLabel: `Solar จำลอง ${DEMO_SOLAR_SIZE_KWP.toFixed(1)} kWp`,
    hasUserSolar: false,
  };
}

function resolveBillBenchmark(
  billWorkspace?: StoredBillWorkspace | null,
): SmartHome3DDataModel["billBenchmark"] {
  if (!billWorkspace || billWorkspace.mode !== "user") return null;
  const values = billWorkspace.rows
    .map((row) => Number(String(row.energyKwh).replace(/,/g, "").trim()))
    .filter((value) => Number.isFinite(value) && value > 0);
  if (values.length === 0) return null;
  const avgMonthlyKwh = values.reduce((sum, val) => sum + val, 0) / values.length;
  return {
    monthCount: values.length,
    avgMonthlyKwh: Number(avgMonthlyKwh.toFixed(1)),
  };
}

function computeWeightedDailyKwh(rooms: SmartHomeRoomModel[]): number {
  let weekdayWh = 0;
  let weekendWh = 0;
  for (const room of rooms) {
    for (let h = 0; h < 24; h += 1) {
      weekdayWh += room.weekdayHourlyWatts[h] ?? 0;
      weekendWh += room.weekendHourlyWatts[h] ?? 0;
    }
  }
  const weightedWh = (weekdayWh * 5 + weekendWh * 2) / 7;
  return Number((weightedWh / 1000).toFixed(2));
}

function buildRoomsFromLoadProfile(
  snapshot: LocalLoadProfileSnapshot,
): SmartHomeRoomModel[] | null {
  const intervals = snapshot.canonicalProfile?.intervals ?? [];
  if (intervals.length === 0) return null;

  const weekdayBuckets = Array.from({ length: 24 }, () => ({ sum: 0, count: 0 }));
  const weekendBuckets = Array.from({ length: 24 }, () => ({ sum: 0, count: 0 }));
  const allBuckets = Array.from({ length: 24 }, () => ({ sum: 0, count: 0 }));

  const hourFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });

  for (const row of intervals) {
    const dt = new Date(row.timestamp);
    if (!Number.isFinite(dt.getTime())) continue;
    const parts = hourFormatter.formatToParts(dt);
    const hourVal = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
    const weekdayVal = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
    const isWeekend = weekdayVal === "Sat" || weekdayVal === "Sun";
    const watts = Math.max(0, row.averagePowerKw * 1000);

    const allB = allBuckets[hourVal];
    if (allB) {
      allB.sum += watts;
      allB.count += 1;
    }
    const targetB = isWeekend ? weekendBuckets[hourVal] : weekdayBuckets[hourVal];
    if (targetB) {
      targetB.sum += watts;
      targetB.count += 1;
    }
  }

  const totalWeekdayWatts = Array.from({ length: 24 }, (_, h) => {
    const b = weekdayBuckets[h]!;
    const fallback = allBuckets[h]!;
    if (b.count > 0) return b.sum / b.count;
    return fallback.count > 0 ? fallback.sum / fallback.count : 0;
  });

  const totalWeekendWatts = Array.from({ length: 24 }, (_, h) => {
    const b = weekendBuckets[h]!;
    const fallback = allBuckets[h]!;
    if (b.count > 0) return b.sum / b.count;
    return fallback.count > 0 ? fallback.sum / fallback.count : 0;
  });

  return ROOM_ORDER.map((id) => {
    const spec = METER_PROFILE_ROOM_SHARES[id];
    const weekdayHourlyWatts = totalWeekdayWatts.map((w) =>
      Math.round(w * spec.share),
    );
    const weekendHourlyWatts = totalWeekendWatts.map((w) =>
      Math.round(w * spec.share),
    );
    const peakWatts = Math.max(...weekdayHourlyWatts, ...weekendHourlyWatts, 0);
    return {
      id,
      name: ROOM_META[id].name,
      applianceSummary: spec.summary,
      applianceCount: peakWatts > 0 ? 1 : 0,
      scheduleLabel: "ตามข้อมูลมิเตอร์จริง 24 ชม.",
      ratedWatts: peakWatts,
      weekdayHourlyWatts,
      weekendHourlyWatts,
    };
  });
}

export function buildUserSmartHome3DData(input: {
  applianceWorkspace?: StoredApplianceWorkspace | null | undefined;
  loadProfile?: LocalLoadProfileSnapshot | null | undefined;
  solarAnalysis?: StoredSolarAnalysis | null | undefined;
  solarAssumptions?: SolarAssumptionSettings | null | undefined;
  billWorkspace?: StoredBillWorkspace | null | undefined;
}): SmartHome3DDataModel | null {
  const solarSpec = resolveSolarSpec({
    solarAnalysis: input.solarAnalysis,
    solarAssumptions: input.solarAssumptions,
  });
  const billBenchmark = resolveBillBenchmark(input.billWorkspace);

  const userAppliances =
    input.applianceWorkspace &&
    input.applianceWorkspace.mode === "user" &&
    input.applianceWorkspace.appliances.length > 0
      ? input.applianceWorkspace.appliances
      : null;

  if (userAppliances) {
    const grouped: Record<SmartHomeRoomId, ApplianceInput[]> = {
      bedroom: [],
      living: [],
      kitchen: [],
      garage: [],
    };
    const acCounts = { bedroom: 0, living: 0 };

    for (const item of userAppliances) {
      const roomId = classifyApplianceToRoom(item, acCounts);
      grouped[roomId].push(item);
    }

    const rooms: SmartHomeRoomModel[] = ROOM_ORDER.map((id) => {
      const items = grouped[id];
      const weekdayHourlyWatts = createHourlyArray((hour) =>
        items.reduce(
          (sum, item) => sum + computeApplianceWattsAtHour(item, hour, false),
          0,
        ),
      );
      const weekendHourlyWatts = createHourlyArray((hour) =>
        items.reduce(
          (sum, item) => sum + computeApplianceWattsAtHour(item, hour, true),
          0,
        ),
      );
      const ratedWatts = Math.round(
        items.reduce((sum, item) => sum + applianceEffectiveBaseWatts(item), 0),
      );
      return {
        id,
        name: ROOM_META[id].name,
        applianceSummary: summarizeRoomAppliances(items),
        applianceCount: items.length,
        scheduleLabel: summarizeRoomSchedule(items),
        ratedWatts,
        weekdayHourlyWatts,
        weekendHourlyWatts,
      };
    });

    const estimatedDailyKwh = computeWeightedDailyKwh(rooms);
    return {
      sourceKind: "user_appliances",
      sourceLabel: `ข้อมูลบ้านของคุณ (${userAppliances.length} อุปกรณ์)`,
      hasUserData: true,
      applianceCount: userAppliances.length,
      rooms,
      ...solarSpec,
      estimatedDailyKwh,
      estimatedMonthlyKwh: Number((estimatedDailyKwh * 30.44).toFixed(1)),
      billBenchmark,
    };
  }

  if (
    input.loadProfile &&
    !input.loadProfile.isSample &&
    input.loadProfile.canonicalProfile?.intervals.length
  ) {
    const profileRooms = buildRoomsFromLoadProfile(input.loadProfile);
    if (profileRooms) {
      const estimatedDailyKwh = computeWeightedDailyKwh(profileRooms);
      return {
        sourceKind: "user_load_profile",
        sourceLabel: `ข้อมูลจากไฟล์โหลด (${input.loadProfile.sourceName})`,
        hasUserData: true,
        applianceCount: 0,
        rooms: profileRooms,
        ...solarSpec,
        estimatedDailyKwh,
        estimatedMonthlyKwh: Number((estimatedDailyKwh * 30.44).toFixed(1)),
        billBenchmark,
      };
    }
  }

  return null;
}

export function estimateSolarDcKwForPeak(
  hour: number,
  peakDcKw: number,
): number {
  if (hour < 6 || hour >= 18 || peakDcKw <= 0) return 0;
  const phase = (hour - 6) / 12;
  return Number((Math.sin(phase * Math.PI) * peakDcKw).toFixed(2));
}

/**
 * Maps configured Solar system size (kWp) to visible 3D panel count.
 */
export function resolveVisibleSolarPanelCount(
  solarSizeKwp: number,
  maxPanels: number,
  solarEnabled: boolean,
): number {
  if (!solarEnabled || maxPanels <= 0 || solarSizeKwp <= 0) return 0;
  if (maxPanels >= 12) {
    // Business roof: up to 12 panels (~0.9 kWp/panel visual scaling)
    return Math.max(4, Math.min(maxPanels, Math.round((solarSizeKwp / 10) * maxPanels)));
  }
  // Home / Shop roof: up to 8 panels
  if (solarSizeKwp <= 2.2) return Math.min(maxPanels, 4);
  if (solarSizeKwp <= 4.0) return Math.min(maxPanels, 6);
  return maxPanels;
}

export type HourlyBatteryFlowStep = {
  hour: number;
  socPct: number;
  chargeKw: number;
  dischargeKw: number;
  gridImportKw: number;
  gridExportKw: number;
};

/**
 * Runs a deterministic 2-pass steady-state 24-hour battery (BESS) dispatch loop.
 * Charges on solar surplus and discharges when load exceeds solar AC.
 */
export function simulate24HourBatteryFlow(input: {
  hourlyLoadKw: number[];
  hourlySolarAcKw: number[];
  batteryCapacityKwh: number;
  maxPowerKw: number;
  enabled: boolean;
}): HourlyBatteryFlowStep[] {
  const cap = Math.max(0, input.batteryCapacityKwh);
  const maxP = Math.max(0, input.maxPowerKw);
  const minSoc = 0.15;
  const maxSoc = 0.95;
  const chargeEff = Math.sqrt(0.92);
  const dischargeEff = Math.sqrt(0.92);

  if (!input.enabled || cap <= 0 || maxP <= 0) {
    return Array.from({ length: 24 }, (_, hour) => {
      const load = Math.max(0, input.hourlyLoadKw[hour] ?? 0);
      const solar = Math.max(0, input.hourlySolarAcKw[hour] ?? 0);
      return {
        hour,
        socPct: 0,
        chargeKw: 0,
        dischargeKw: 0,
        gridImportKw: Number(Math.max(0, load - solar).toFixed(2)),
        gridExportKw: Number(Math.max(0, solar - load).toFixed(2)),
      };
    });
  }

  let soc = 0.4;
  let lastPass: HourlyBatteryFlowStep[] = [];

  for (let pass = 0; pass < 2; pass += 1) {
    const steps: HourlyBatteryFlowStep[] = [];
    for (let hour = 0; hour < 24; hour += 1) {
      const load = Math.max(0, input.hourlyLoadKw[hour] ?? 0);
      const solar = Math.max(0, input.hourlySolarAcKw[hour] ?? 0);
      const net = solar - load; // + surplus, - deficit
      let chargeKw = 0;
      let dischargeKw = 0;
      let gridImportKw = 0;
      let gridExportKw = 0;

      if (net >= 0) {
        const headroomKwh = Math.max(0, (maxSoc - soc) * cap);
        chargeKw = Math.min(net, maxP, headroomKwh / chargeEff);
        soc = Math.min(maxSoc, soc + (chargeKw * chargeEff) / cap);
        gridExportKw = Math.max(0, net - chargeKw);
      } else {
        const deficit = -net;
        const availableKwh = Math.max(0, (soc - minSoc) * cap);
        dischargeKw = Math.min(deficit, maxP, availableKwh * dischargeEff);
        soc = Math.max(minSoc, soc - dischargeKw / (dischargeEff * cap));
        gridImportKw = Math.max(0, deficit - dischargeKw);
      }

      steps.push({
        hour,
        socPct: Math.round(soc * 100),
        chargeKw: Number(chargeKw.toFixed(2)),
        dischargeKw: Number(dischargeKw.toFixed(2)),
        gridImportKw: Number(gridImportKw.toFixed(2)),
        gridExportKw: Number(gridExportKw.toFixed(2)),
      });
    }
    lastPass = steps;
  }

  return lastPass;
}

export type CostComparisonSummary = {
  noSolarMonthlyThb: number;
  solarMonthlyThb: number;
  solarBessMonthlyThb: number;
  solarSavingsMonthlyThb: number;
  solarBessSavingsMonthlyThb: number;
};

export function computeDailyAndMonthlyCostComparison(input: {
  hourlyLoadKw: number[];
  hourlySolarAcKw: number[];
  isWeekend: boolean;
  batteryCapacityKwh: number;
  batteryMaxPowerKw: number;
  onPeakRate: number;
  offPeakRate: number;
}): CostComparisonSummary {
  const rateForHour = (h: number) =>
    !input.isWeekend && h >= 9 && h < 22 ? input.onPeakRate : input.offPeakRate;

  const noSolarDaily = input.hourlyLoadKw.reduce(
    (sum, kw, h) => sum + Math.max(0, kw) * rateForHour(h),
    0,
  );
  const solarDaily = input.hourlyLoadKw.reduce((sum, kw, h) => {
    const solar = Math.max(0, input.hourlySolarAcKw[h] ?? 0);
    return sum + Math.max(0, kw - solar) * rateForHour(h);
  }, 0);
  const bessSteps = simulate24HourBatteryFlow({
    hourlyLoadKw: input.hourlyLoadKw,
    hourlySolarAcKw: input.hourlySolarAcKw,
    batteryCapacityKwh: input.batteryCapacityKwh,
    maxPowerKw: input.batteryMaxPowerKw,
    enabled: true,
  });
  const solarBessDaily = bessSteps.reduce(
    (sum, step) => sum + step.gridImportKw * rateForHour(step.hour),
    0,
  );

  const days = 30.44;
  const noSolarMonthlyThb = Math.round(noSolarDaily * days);
  const solarMonthlyThb = Math.round(solarDaily * days);
  const solarBessMonthlyThb = Math.round(solarBessDaily * days);
  return {
    noSolarMonthlyThb,
    solarMonthlyThb,
    solarBessMonthlyThb,
    solarSavingsMonthlyThb: Math.max(0, noSolarMonthlyThb - solarMonthlyThb),
    solarBessSavingsMonthlyThb: Math.max(0, noSolarMonthlyThb - solarBessMonthlyThb),
  };
}
