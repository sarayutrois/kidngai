import type { ApplianceInput } from "@thai-energy-planner/shared-types";

export type HouseStoryMode = "1story" | "2story";

export type Appliance3DId =
  | "air_conditioner"
  | "refrigerator"
  | "water_heater"
  | "washing_machine"
  | "television"
  | "led_light"
  | "desktop_computer"
  | "rice_cooker"
  | "microwave"
  | "water_pump"
  | "iron"
  | "thermo_pot"
  | "electric_fan"
  | "air_purifier"
  | "hair_dryer"
  | "clothes_dryer"
  | "dishwasher"
  | "ev_wallbox";

export type Appliance3DCatalogEntry = {
  id: Appliance3DId;
  modelUrl: string;
  thaiName: string;
  maxSlots: number;
  roomByStory: Record<HouseStoryMode, string>;
  slotRoomLabels: Record<HouseStoryMode, string[]>;
};

export type PlacedApplianceSlot = {
  slotName: string;
  applianceId: Appliance3DId;
  label: string;
  roomLabel: string;
  floor: 1 | 2;
  powerW: number;
  quantityInSlot: number;
  sourceApplianceIndex: number;
  isActiveAtHour?: boolean;
  activePowerW?: number;
};

export const HOUSE_STORY_MODELS: Record<HouseStoryMode, string> = {
  "1story": "/models/kidngai_house_1story.glb",
  "2story": "/models/kidngai_house_2story.glb",
};

export const HOUSE_STORY_LABELS: Record<HouseStoryMode, string> = {
  "1story": "บ้าน 1 ชั้น",
  "2story": "บ้าน 2 ชั้น",
};

export const APPLIANCE_3D_CATALOG: Readonly<
  Record<Appliance3DId, Appliance3DCatalogEntry>
> = {
  air_conditioner: {
    id: "air_conditioner",
    modelUrl: "/models/appliances/01_air_conditioner.glb",
    thaiName: "เครื่องปรับอากาศ",
    maxSlots: 2,
    roomByStory: { "1story": "ห้องนอน / ห้องนั่งเล่น", "2story": "ห้องนอน ชั้น 2 / นั่งเล่น ชั้น 1" },
    slotRoomLabels: {
      "1story": ["ห้องนอน", "ห้องนั่งเล่น"],
      "2story": ["ห้องนอน ชั้น 2", "ห้องนั่งเล่น ชั้น 1"],
    },
  },
  refrigerator: {
    id: "refrigerator",
    modelUrl: "/models/appliances/02_refrigerator.glb",
    thaiName: "ตู้เย็น",
    maxSlots: 1,
    roomByStory: { "1story": "ห้องครัว", "2story": "ห้องครัว ชั้น 1" },
    slotRoomLabels: { "1story": ["ห้องครัว"], "2story": ["ห้องครัว ชั้น 1"] },
  },
  water_heater: {
    id: "water_heater",
    modelUrl: "/models/appliances/03_water_heater.glb",
    thaiName: "เครื่องทำน้ำอุ่น",
    maxSlots: 1,
    roomByStory: { "1story": "โซนห้องน้ำ", "2story": "ห้องน้ำ ชั้น 1" },
    slotRoomLabels: { "1story": ["โซนห้องน้ำ"], "2story": ["ห้องน้ำ ชั้น 1"] },
  },
  washing_machine: {
    id: "washing_machine",
    modelUrl: "/models/appliances/04_washing_machine.glb",
    thaiName: "เครื่องซักผ้า",
    maxSlots: 1,
    roomByStory: { "1story": "ลานซักล้าง", "2story": "ซักล้าง ชั้น 1" },
    slotRoomLabels: { "1story": ["ลานซักล้าง"], "2story": ["ซักล้าง ชั้น 1"] },
  },
  television: {
    id: "television",
    modelUrl: "/models/appliances/05_television.glb",
    thaiName: "โทรทัศน์",
    maxSlots: 2,
    roomByStory: { "1story": "ห้องนั่งเล่น", "2story": "นั่งเล่น ชั้น 1 / ชั้น 2" },
    slotRoomLabels: {
      "1story": ["ห้องนั่งเล่น", "มุมทีวีเสริม"],
      "2story": ["ห้องนั่งเล่น ชั้น 1", "ห้องนั่งเล่น ชั้น 2"],
    },
  },
  led_light: {
    id: "led_light",
    modelUrl: "/models/appliances/06_led_light.glb",
    thaiName: "ไฟส่องสว่าง LED",
    maxSlots: 3,
    roomByStory: { "1story": "เพดานทุกโซน", "2story": "เพดานชั้น 1–2" },
    slotRoomLabels: {
      "1story": ["เพดานห้องนอน", "เพดานห้องนั่งเล่น", "เพดานห้องครัว"],
      "2story": ["เพดานห้องนอน ชั้น 2", "เพดานนั่งเล่น ชั้น 2", "เพดานนั่งเล่น ชั้น 1"],
    },
  },
  desktop_computer: {
    id: "desktop_computer",
    modelUrl: "/models/appliances/07_desktop_computer.glb",
    thaiName: "คอมพิวเตอร์ตั้งโต๊ะ",
    maxSlots: 1,
    roomByStory: { "1story": "มุมทำงาน", "2story": "โฮมออฟฟิศ ชั้น 2" },
    slotRoomLabels: { "1story": ["มุมทำงาน"], "2story": ["โฮมออฟฟิศ ชั้น 2"] },
  },
  rice_cooker: {
    id: "rice_cooker",
    modelUrl: "/models/appliances/08_rice_cooker.glb",
    thaiName: "หม้อหุงข้าว",
    maxSlots: 1,
    roomByStory: { "1story": "เคาน์เตอร์ครัว", "2story": "ไอส์แลนด์ครัว ชั้น 1" },
    slotRoomLabels: { "1story": ["ไอส์แลนด์ครัว"], "2story": ["ไอส์แลนด์ครัว ชั้น 1"] },
  },
  microwave: {
    id: "microwave",
    modelUrl: "/models/appliances/09_microwave.glb",
    thaiName: "ไมโครเวฟ",
    maxSlots: 1,
    roomByStory: { "1story": "เคาน์เตอร์ครัว", "2story": "เคาน์เตอร์ครัว ชั้น 1" },
    slotRoomLabels: { "1story": ["เคาน์เตอร์ครัว"], "2story": ["เคาน์เตอร์ครัว ชั้น 1"] },
  },
  water_pump: {
    id: "water_pump",
    modelUrl: "/models/appliances/10_water_pump.glb",
    thaiName: "ปั๊มน้ำ",
    maxSlots: 1,
    roomByStory: { "1story": "แท่นข้างบ้าน", "2story": "แท่นข้างบ้าน" },
    slotRoomLabels: { "1story": ["แท่นข้างบ้าน"], "2story": ["แท่นข้างบ้าน"] },
  },
  iron: {
    id: "iron",
    modelUrl: "/models/appliances/11_iron.glb",
    thaiName: "เตารีด",
    maxSlots: 1,
    roomByStory: { "1story": "ตู้ข้างเตียง", "2story": "ตู้ข้างเตียง ชั้น 2" },
    slotRoomLabels: { "1story": ["ตู้ข้างเตียง"], "2story": ["ตู้ข้างเตียง ชั้น 2"] },
  },
  thermo_pot: {
    id: "thermo_pot",
    modelUrl: "/models/appliances/12_thermo_pot.glb",
    thaiName: "กระติกน้ำร้อน",
    maxSlots: 1,
    roomByStory: { "1story": "ไอส์แลนด์ครัว", "2story": "ไอส์แลนด์ครัว ชั้น 1" },
    slotRoomLabels: { "1story": ["ไอส์แลนด์ครัว"], "2story": ["ไอส์แลนด์ครัว ชั้น 1"] },
  },
  electric_fan: {
    id: "electric_fan",
    modelUrl: "/models/appliances/13_electric_fan.glb",
    thaiName: "พัดลม",
    maxSlots: 2,
    roomByStory: { "1story": "นั่งเล่น / ห้องนอน", "2story": "นั่งเล่น ชั้น 1 / ออฟฟิศ ชั้น 2" },
    slotRoomLabels: {
      "1story": ["ห้องนั่งเล่น", "ห้องนอน"],
      "2story": ["ห้องนั่งเล่น ชั้น 1", "โฮมออฟฟิศ ชั้น 2"],
    },
  },
  air_purifier: {
    id: "air_purifier",
    modelUrl: "/models/appliances/14_air_purifier.glb",
    thaiName: "เครื่องฟอกอากาศ",
    maxSlots: 2,
    roomByStory: { "1story": "ห้องนอน / นั่งเล่น", "2story": "ชั้น 2 นอน / นั่งเล่น" },
    slotRoomLabels: {
      "1story": ["ห้องนอน", "ห้องนั่งเล่น"],
      "2story": ["ห้องนอน ชั้น 2", "ห้องนั่งเล่น ชั้น 2"],
    },
  },
  hair_dryer: {
    id: "hair_dryer",
    modelUrl: "/models/appliances/15_hair_dryer.glb",
    thaiName: "ไดร์เป่าผม",
    maxSlots: 1,
    roomByStory: { "1story": "เคาน์เตอร์ห้องน้ำ", "2story": "โต๊ะเครื่องแป้ง ชั้น 2" },
    slotRoomLabels: { "1story": ["เคาน์เตอร์ห้องน้ำ"], "2story": ["โต๊ะเครื่องแป้ง ชั้น 2"] },
  },
  clothes_dryer: {
    id: "clothes_dryer",
    modelUrl: "/models/appliances/16_clothes_dryer.glb",
    thaiName: "เครื่องอบผ้า",
    maxSlots: 1,
    roomByStory: { "1story": "ลานซักล้าง", "2story": "ซักล้าง ชั้น 1" },
    slotRoomLabels: { "1story": ["ลานซักล้าง"], "2story": ["ซักล้าง ชั้น 1"] },
  },
  dishwasher: {
    id: "dishwasher",
    modelUrl: "/models/appliances/17_dishwasher.glb",
    thaiName: "เครื่องล้างจาน",
    maxSlots: 1,
    roomByStory: { "1story": "ใต้เคาน์เตอร์ครัว", "2story": "ใต้เคาน์เตอร์ครัว ชั้น 1" },
    slotRoomLabels: {
      "1story": ["ใต้เคาน์เตอร์ครัว"],
      "2story": ["ใต้เคาน์เตอร์ครัว ชั้น 1"],
    },
  },
  ev_wallbox: {
    id: "ev_wallbox",
    modelUrl: "/models/appliances/18_ev_wallbox.glb",
    thaiName: "EV Wallbox",
    maxSlots: 1,
    roomByStory: { "1story": "โรงจอดรถ", "2story": "โรงจอดรถ" },
    slotRoomLabels: { "1story": ["โรงจอดรถ"], "2story": ["โรงจอดรถ"] },
  },
};

export const ALL_APPLIANCE_3D_IDS = Object.keys(
  APPLIANCE_3D_CATALOG,
) as Appliance3DId[];

export function resolveAppliance3DId(
  item: Pick<ApplianceInput, "name" | "category" | "applianceKind">,
): Appliance3DId | null {
  if (item.applianceKind === "air_conditioner") {
    return "air_conditioner";
  }

  const text = `${item.name} ${item.category}`.toLowerCase();

  // Check more specific terms first to avoid collisions
  if (text.includes("เครื่องอบผ้า") || text.includes("clothes dryer") || text.includes("tumble dryer")) {
    return "clothes_dryer";
  }
  if (text.includes("เครื่องซักผ้า") || text.includes("washing machine") || text.includes("ซักผ้า")) {
    return "washing_machine";
  }
  if (text.includes("เครื่องล้างจาน") || text.includes("dishwasher") || text.includes("ล้างจาน")) {
    return "dishwasher";
  }
  if (text.includes("เครื่องทำน้ำอุ่น") || text.includes("water heater") || text.includes("น้ำอุ่น")) {
    return "water_heater";
  }
  if (text.includes("กระติกน้ำร้อน") || text.includes("thermo pot") || text.includes("กาน้ำร้อน")) {
    return "thermo_pot";
  }
  if (text.includes("เครื่องฟอกอากาศ") || text.includes("air purifier") || text.includes("ฟอกอากาศ")) {
    return "air_purifier";
  }
  if (text.includes("ไดร์เป่าผม") || text.includes("hair dryer") || text.includes("เป่าผม")) {
    return "hair_dryer";
  }
  if (text.includes("หม้อหุงข้าว") || text.includes("rice cooker")) {
    return "rice_cooker";
  }
  if (text.includes("ไมโครเวฟ") || text.includes("microwave")) {
    return "microwave";
  }
  if (text.includes("ปั๊มน้ำ") || text.includes("water pump") || text.includes("ปั๊ม")) {
    return "water_pump";
  }
  if (text.includes("เตารีด") || text.includes("steam iron") || text.includes("iron")) {
    return "iron";
  }
  if (text.includes("เครื่องปรับอากาศ") || text.includes("แอร์") || text.includes("air condition")) {
    return "air_conditioner";
  }
  if (text.includes("ตู้เย็น") || text.includes("refrigerator") || text.includes("fridge")) {
    return "refrigerator";
  }
  if (text.includes("โทรทัศน์") || text.includes("ทีวี") || text.includes("television") || /\btv\b/.test(text)) {
    return "television";
  }
  if (
    text.includes("คอมพิวเตอร์") ||
    text.includes("โน้ตบุ๊ก") ||
    text.includes("โน้ตบุ๊ค") ||
    text.includes("laptop") ||
    text.includes("notebook") ||
    text.includes("desktop") ||
    text.includes("computer") ||
    /\bpc\b/.test(text)
  ) {
    return "desktop_computer";
  }
  if (text.includes("พัดลม") || text.includes("electric fan") || /\bfan\b/.test(text)) {
    return "electric_fan";
  }
  if (text.includes("wallbox") || text.includes("ev home charger") || text.includes("ชาร์จรถ") || text.includes("ยานยนต์ไฟฟ้า") || /\bev\b/.test(text)) {
    return "ev_wallbox";
  }
  if (text.includes("ไฟส่องสว่าง") || text.includes("led") || text.includes("หลอดไฟ") || text.includes("แสงสว่าง")) {
    return "led_light";
  }

  return null;
}

const TWO_STORY_SLOT_FLOOR: Record<string, 1 | 2> = {
  Slot_air_conditioner_1: 2,
  Slot_air_conditioner_2: 1,
  Slot_refrigerator_1: 1,
  Slot_water_heater_1: 1,
  Slot_washing_machine_1: 1,
  Slot_clothes_dryer_1: 1,
  Slot_television_1: 1,
  Slot_television_2: 2,
  Slot_led_light_1: 2,
  Slot_led_light_2: 2,
  Slot_led_light_3: 1,
  Slot_desktop_computer_1: 2,
  Slot_rice_cooker_1: 1,
  Slot_thermo_pot_1: 1,
  Slot_microwave_1: 1,
  Slot_dishwasher_1: 1,
  Slot_water_pump_1: 1,
  Slot_iron_1: 2,
  Slot_hair_dryer_1: 2,
  Slot_electric_fan_1: 1,
  Slot_electric_fan_2: 2,
  Slot_air_purifier_1: 2,
  Slot_air_purifier_2: 2,
  Slot_ev_wallbox_1: 1,
};

function parseTimeToHours(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 24 || m < 0 || m >= 60) {
    return null;
  }
  return h + m / 60;
}

export function getEffectiveApplianceActiveWatts(
  item: ApplianceInput,
): number {
  const qty = Math.max(
    0,
    Math.floor(Number.isFinite(item.quantity) ? item.quantity : 0),
  );
  if (qty <= 0) return 0;

  if (
    item.calculationMethod === "ac_efficiency" &&
    item.coolingCapacityBtu &&
    item.efficiencyRatio &&
    item.efficiencyRatio > 0
  ) {
    const duty = item.compressorType === "inverter" ? 1 : 0.7;
    return (item.coolingCapacityBtu / item.efficiencyRatio) * qty * duty;
  }

  const unitW = item.powerUnit === "kW" ? item.power * 1000 : item.power;
  const safeW = Number.isFinite(unitW) && unitW > 0 ? unitW : 0;
  const duty =
    Number.isFinite(item.dutyCycle) && item.dutyCycle > 0 ? item.dutyCycle : 1;
  return safeW * qty * duty;
}

export function isApplianceActiveAtHour(
  item: ApplianceInput,
  hour: number,
  dayOfWeek = 1,
): boolean {
  const normalizedHour = ((hour % 24) + 24) % 24;
  const prevDay = (dayOfWeek + 6) % 7;
  const schedules = item.schedules?.length ? item.schedules : [item.schedule];

  return schedules.some((schedule) => {
    const start = parseTimeToHours(schedule.startTime);
    const end = parseTimeToHours(schedule.endTime);
    const days = schedule.daysOfWeek;
    const matchesDay = (d: number) => !days?.length || days.includes(d);

    if (start === null || end === null) return matchesDay(dayOfWeek);
    // 24-hour always-on schedule (e.g., 00:00-00:00 refrigerator)
    if (Math.abs(start - end) < 1e-4) return matchesDay(dayOfWeek);
    // Normal daytime window
    if (start < end) {
      return (
        matchesDay(dayOfWeek) && normalizedHour >= start && normalizedHour < end
      );
    }
    // Overnight wrap window (e.g., 20:00-06:00): post-midnight belongs to prevDay's schedule
    if (normalizedHour >= start) return matchesDay(dayOfWeek);
    if (normalizedHour < end) return matchesDay(prevDay);
    return false;
  });
}

export function computeSimulatedSolarKw(
  solarKwp: number,
  hour: number,
): number {
  if (!Number.isFinite(solarKwp) || solarKwp <= 0) return 0;
  const normalizedHour = ((hour % 24) + 24) % 24;
  const sunrise = 6.0;
  const sunset = 18.5;
  if (normalizedHour <= sunrise || normalizedHour >= sunset) return 0;
  const phase = (normalizedHour - sunrise) / (sunset - sunrise);
  // Smooth bell curve peaking near 12:15 at ~82% of nameplate DC capacity
  const curve = Math.pow(Math.sin(phase * Math.PI), 1.25);
  return Math.round(solarKwp * 0.82 * curve * 100) / 100;
}

export function allocateAppliancesToSlots(
  appliances: ApplianceInput[],
  storyMode: HouseStoryMode,
  simulatedHour?: number,
  dayOfWeek = 1,
): PlacedApplianceSlot[] {
  if (!appliances.length) return [];

  const totals = new Map<
    Appliance3DId,
    {
      quantity: number;
      powerW: number;
      activePowerW: number;
      label: string;
      sources: Array<{ index: number; item: ApplianceInput; active: boolean; unitW: number }>;
    }
  >();

  appliances.forEach((item, index) => {
    const id = resolveAppliance3DId(item);
    if (!id) return;
    const qty = Math.max(0, Math.floor(Number.isFinite(item.quantity) ? item.quantity : 0));
    if (qty <= 0) return;
    const unitPowerW = item.powerUnit === "kW" ? item.power * 1000 : item.power;
    const safePowerW = Number.isFinite(unitPowerW) && unitPowerW > 0 ? unitPowerW : 0;
    const active =
      simulatedHour === undefined
        ? true
        : isApplianceActiveAtHour(item, simulatedHour, dayOfWeek);
    const activeContrib = active ? getEffectiveApplianceActiveWatts(item) : 0;

    const existing = totals.get(id);
    if (existing) {
      existing.quantity += qty;
      existing.powerW += safePowerW * qty;
      existing.activePowerW += activeContrib;
      existing.sources.push({ index, item, active, unitW: safePowerW });
    } else {
      totals.set(id, {
        quantity: qty,
        powerW: safePowerW * qty,
        activePowerW: activeContrib,
        label: item.name.trim() || APPLIANCE_3D_CATALOG[id].thaiName,
        sources: [{ index, item, active, unitW: safePowerW }],
      });
    }
  });

  const placed: PlacedApplianceSlot[] = [];

  for (const id of ALL_APPLIANCE_3D_IDS) {
    const bucket = totals.get(id);
    if (!bucket || bucket.quantity <= 0) continue;

    const entry = APPLIANCE_3D_CATALOG[id];
    const slotCount = Math.min(entry.maxSlots, bucket.quantity);
    const basePerSlot = Math.floor(bucket.quantity / slotCount);
    let remainder = bucket.quantity % slotCount;
    const avgPowerPerUnit = bucket.powerW / bucket.quantity;

    for (let i = 0; i < slotCount; i++) {
      const qtyInSlot = basePerSlot + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder -= 1;

      const source = bucket.sources[Math.min(i, bucket.sources.length - 1)]!;
      const slotPowerW = Math.round(avgPowerPerUnit * qtyInSlot);
      const isActiveAtHour =
        bucket.sources.length > i
          ? source.active
          : bucket.sources.some((s) => s.active);
      const duty =
        Number.isFinite(source.item.dutyCycle) && source.item.dutyCycle > 0
          ? source.item.dutyCycle
          : 1;
      const activePowerW =
        simulatedHour === undefined
          ? Math.round(slotPowerW * duty)
          : isActiveAtHour
            ? Math.round(
                bucket.sources.length === slotCount
                  ? source.unitW * qtyInSlot * duty
                  : (bucket.activePowerW / bucket.quantity) * qtyInSlot,
              )
            : 0;

      const roomLabel =
        entry.slotRoomLabels[storyMode][i] ?? entry.roomByStory[storyMode];

      placed.push({
        slotName: `Slot_${id}_${i + 1}`,
        applianceId: id,
        label: source.item.name.trim() || bucket.label,
        roomLabel,
        floor:
          storyMode === "1story"
            ? 1
            : (TWO_STORY_SLOT_FLOOR[`Slot_${id}_${i + 1}`] ?? 1),
        powerW: slotPowerW,
        quantityInSlot: qtyInSlot,
        sourceApplianceIndex: source.index,
        isActiveAtHour,
        activePowerW,
      });
    }
  }

  return placed;
}
