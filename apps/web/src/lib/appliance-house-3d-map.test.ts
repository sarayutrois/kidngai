import { describe, expect, it } from "vitest";
import type { ApplianceInput } from "@thai-energy-planner/shared-types";
import {
  allocateAppliancesToSlots,
  APPLIANCE_3D_CATALOG,
  ALL_APPLIANCE_3D_IDS,
  computeSimulatedSolarKw,
  getEffectiveApplianceActiveWatts,
  isApplianceActiveAtHour,
  resolveAppliance3DId,
} from "./appliance-house-3d-map";

function makeAppliance(
  name: string,
  category: string,
  quantity = 1,
  power = 100,
): ApplianceInput {
  return {
    name,
    category,
    power,
    powerUnit: "W",
    quantity,
    dutyCycle: 1,
    applianceKind: category === "เครื่องปรับอากาศ" ? "air_conditioner" : "other",
    powerSource: "catalog",
    schedule: {
      startTime: "18:00",
      endTime: "22:00",
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      workingDayOnly: false,
      holidayOnly: false,
      seasonalMonths: [],
    },
  };
}

describe("appliance-house-3d-map", () => {
  it("returns no placed slots when appliance list is empty", () => {
    expect(allocateAppliancesToSlots([], "1story")).toEqual([]);
    expect(allocateAppliancesToSlots([], "2story")).toEqual([]);
  });

  it("maps all 18 website presets uniquely to their 3D catalog IDs and GLB paths", () => {
    const presetPairs: Array<[string, string, string]> = [
      ["เครื่องปรับอากาศ Inverter 9,000 BTU", "เครื่องปรับอากาศ", "air_conditioner"],
      ["ตู้เย็น", "ตู้เย็น", "refrigerator"],
      ["เครื่องทำน้ำอุ่น", "เครื่องทำน้ำอุ่น", "water_heater"],
      ["เครื่องซักผ้า", "เครื่องซักผ้า", "washing_machine"],
      ["โทรทัศน์", "เครื่องใช้ไฟฟ้าภายในบ้าน", "television"],
      ["ไฟส่องสว่าง LED", "แสงสว่าง", "led_light"],
      ["คอมพิวเตอร์ตั้งโต๊ะ", "สำนักงาน", "desktop_computer"],
      ["หม้อหุงข้าว", "ครัว", "rice_cooker"],
      ["ไมโครเวฟ", "ครัว", "microwave"],
      ["ปั๊มน้ำ", "ปั๊มน้ำ", "water_pump"],
      ["เตารีด", "เครื่องใช้ไฟฟ้าภายในบ้าน", "iron"],
      ["กระติกน้ำร้อน (Thermo Pot)", "ครัว", "thermo_pot"],
      ["พัดลม", "เครื่องใช้ไฟฟ้าภายในบ้าน", "electric_fan"],
      ["เครื่องฟอกอากาศ", "เครื่องใช้ไฟฟ้าภายในบ้าน", "air_purifier"],
      ["ไดร์เป่าผม", "เครื่องใช้ไฟฟ้าภายในบ้าน", "hair_dryer"],
      ["เครื่องอบผ้า", "เครื่องซักผ้า", "clothes_dryer"],
      ["เครื่องล้างจาน", "ครัว", "dishwasher"],
      ["EV Home Charger (Wallbox)", "ยานยนต์ไฟฟ้า", "ev_wallbox"],
    ];

    const resolvedIds = new Set<string>();
    for (const [name, category, expectedId] of presetPairs) {
      const id = resolveAppliance3DId({
        name,
        category,
        applianceKind: category === "เครื่องปรับอากาศ" ? "air_conditioner" : "other",
      });
      expect(id).toBe(expectedId);
      expect(APPLIANCE_3D_CATALOG[id!].modelUrl).toMatch(/^\/models\/appliances\/.+\.glb$/);
      resolvedIds.add(id!);
    }

    expect(resolvedIds.size).toBe(18);
    expect(ALL_APPLIANCE_3D_IDS.length).toBe(18);

    expect(
      resolveAppliance3DId({
        name: "โน้ตบุ๊ก (Laptop)",
        category: "สำนักงาน",
        applianceKind: "other",
      }),
    ).toBe("desktop_computer");
    expect(
      resolveAppliance3DId({
        name: "โน้ตบุ๊ก Gaming",
        category: "สำนักงาน",
        applianceKind: "other",
      }),
    ).toBe("desktop_computer");
    expect(
      resolveAppliance3DId({
        name: "ชาร์จมือถือ / แท็บเล็ต",
        category: "เครื่องใช้ไฟฟ้าภายในบ้าน",
        applianceKind: "other",
      }),
    ).toBeNull();
    expect(
      resolveAppliance3DId({
        name: "เราเตอร์ Wi-Fi",
        category: "สำนักงาน",
        applianceKind: "other",
      }),
    ).toBeNull();
  });

  it("allocates multiple slots cleanly and removes slots when appliances are removed", () => {
    const twoAcs = [
      makeAppliance("เครื่องปรับอากาศ Inverter 9,000 BTU", "เครื่องปรับอากาศ", 1, 600),
      makeAppliance("เครื่องปรับอากาศ Inverter 18,000 BTU", "เครื่องปรับอากาศ", 1, 1700),
    ];
    const placedTwo = allocateAppliancesToSlots(twoAcs, "2story");
    expect(placedTwo.map((s) => s.slotName)).toEqual([
      "Slot_air_conditioner_1",
      "Slot_air_conditioner_2",
    ]);

    const oneAc = [
      makeAppliance("เครื่องปรับอากาศ Inverter 9,000 BTU", "เครื่องปรับอากาศ", 1, 600),
    ];
    const placedOne = allocateAppliancesToSlots(oneAc, "2story");
    expect(placedOne.map((s) => s.slotName)).toEqual(["Slot_air_conditioner_1"]);

    const manyLeds = [makeAppliance("ไฟส่องสว่าง LED", "แสงสว่าง", 10, 9)];
    const placedLeds = allocateAppliancesToSlots(manyLeds, "1story");
    expect(placedLeds.map((s) => s.slotName)).toEqual([
      "Slot_led_light_1",
      "Slot_led_light_2",
      "Slot_led_light_3",
    ]);
    expect(placedLeds.reduce((sum, s) => sum + s.quantityInSlot, 0)).toBe(10);
    expect(placedLeds.every((s) => s.floor === 1)).toBe(true);

    const mixed2Story = [
      makeAppliance("ตู้เย็น", "ตู้เย็น", 1, 120),
      makeAppliance("เครื่องซักผ้า", "เครื่องซักผ้า", 1, 500),
      makeAppliance("เครื่องทำน้ำอุ่น", "เครื่องทำน้ำอุ่น", 1, 3500),
      makeAppliance("คอมพิวเตอร์ตั้งโต๊ะ", "สำนักงาน", 1, 250),
      makeAppliance("เตารีด", "เครื่องใช้ไฟฟ้าภายในบ้าน", 1, 1000),
      makeAppliance("เครื่องปรับอากาศ Inverter 9,000 BTU", "เครื่องปรับอากาศ", 1, 600),
    ];
    const placed2s = allocateAppliancesToSlots(mixed2Story, "2story");
    const bySlot = Object.fromEntries(placed2s.map((s) => [s.slotName, s.floor]));
    expect(bySlot["Slot_refrigerator_1"]).toBe(1);
    expect(bySlot["Slot_washing_machine_1"]).toBe(1);
    expect(bySlot["Slot_water_heater_1"]).toBe(1);
    expect(bySlot["Slot_desktop_computer_1"]).toBe(2);
    expect(bySlot["Slot_iron_1"]).toBe(2);
    expect(bySlot["Slot_air_conditioner_1"]).toBe(2);
  });

  it("evaluates active appliance hours, solar output curve, and source indices", () => {
    const fridge = makeAppliance("ตู้เย็น", "ตู้เย็น", 1, 120);
    fridge.schedule.startTime = "00:00";
    fridge.schedule.endTime = "00:00";

    const nightAc = makeAppliance("เครื่องปรับอากาศ Inverter 12,000 BTU", "เครื่องปรับอากาศ", 1, 800);
    nightAc.schedule.startTime = "20:00";
    nightAc.schedule.endTime = "06:00";

    const tv = makeAppliance("โทรทัศน์", "เครื่องใช้ไฟฟ้าภายในบ้าน", 1, 100);
    tv.schedule.startTime = "18:00";
    tv.schedule.endTime = "22:00";

    expect(isApplianceActiveAtHour(fridge, 3)).toBe(true);
    expect(isApplianceActiveAtHour(fridge, 13)).toBe(true);
    expect(isApplianceActiveAtHour(nightAc, 22)).toBe(true);
    expect(isApplianceActiveAtHour(nightAc, 3)).toBe(true);
    expect(isApplianceActiveAtHour(nightAc, 13)).toBe(false);
    expect(isApplianceActiveAtHour(tv, 13)).toBe(false);
    expect(isApplianceActiveAtHour(tv, 19)).toBe(true);

    expect(computeSimulatedSolarKw(5, 0)).toBe(0);
    expect(computeSimulatedSolarKw(5, 21)).toBe(0);
    expect(computeSimulatedSolarKw(0, 12.25)).toBe(0);
    const morning = computeSimulatedSolarKw(5, 8);
    const noon = computeSimulatedSolarKw(5, 12.25);
    const afternoon = computeSimulatedSolarKw(5, 16.5);
    expect(noon).toBeGreaterThan(morning);
    expect(noon).toBeGreaterThan(afternoon);
    expect(noon).toBeGreaterThan(3.5);

    const placedAtNoon = allocateAppliancesToSlots([fridge, nightAc, tv], "1story", 13);
    const byId = Object.fromEntries(placedAtNoon.map((s) => [s.applianceId, s]));
    expect(byId["refrigerator"]?.sourceApplianceIndex).toBe(0);
    expect(byId["refrigerator"]?.isActiveAtHour).toBe(true);
    expect(byId["air_conditioner"]?.sourceApplianceIndex).toBe(1);
    expect(byId["air_conditioner"]?.isActiveAtHour).toBe(false);
    expect(byId["television"]?.sourceApplianceIndex).toBe(2);
    expect(byId["television"]?.isActiveAtHour).toBe(false);
  });

  it("handles weekend-only and overnight day-of-week schedules plus AC efficiency watts", () => {
    const washer = makeAppliance("เครื่องซักผ้า", "เครื่องซักผ้า", 1, 500);
    washer.schedule.startTime = "10:00";
    washer.schedule.endTime = "11:00";
    washer.schedule.daysOfWeek = [6, 0];

    expect(isApplianceActiveAtHour(washer, 10.5, 1)).toBe(false);
    expect(isApplianceActiveAtHour(washer, 10.5, 6)).toBe(true);
    expect(isApplianceActiveAtHour(washer, 10.5, 0)).toBe(true);

    const mondayNight = makeAppliance("เครื่องทำน้ำอุ่น", "เครื่องทำน้ำอุ่น", 1, 3500);
    mondayNight.schedule.startTime = "23:00";
    mondayNight.schedule.endTime = "02:00";
    mondayNight.schedule.daysOfWeek = [1];

    expect(isApplianceActiveAtHour(mondayNight, 23.5, 1)).toBe(true);
    expect(isApplianceActiveAtHour(mondayNight, 1.0, 2)).toBe(true); // Tuesday 01:00 continues Monday schedule
    expect(isApplianceActiveAtHour(mondayNight, 1.0, 1)).toBe(false); // Monday 01:00 would belong to Sunday

    const invAc = makeAppliance("เครื่องปรับอากาศ Inverter 18,000 BTU", "เครื่องปรับอากาศ", 1, 1700);
    invAc.calculationMethod = "ac_efficiency";
    invAc.coolingCapacityBtu = 18000;
    invAc.compressorType = "inverter";
    invAc.efficiencyRatio = 15;
    invAc.dutyCycle = 0.65;
    expect(getEffectiveApplianceActiveWatts(invAc)).toBeCloseTo(1200, 3);
  });
});
