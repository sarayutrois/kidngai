import { describe, expect, it } from "vitest";
import type { ApplianceInput } from "@thai-energy-planner/shared-types";
import {
  buildDemoSmartHome3DData,
  buildUserSmartHome3DData,
  classifyApplianceToRoom,
  computeApplianceWattsAtHour,
  computeDailyAndMonthlyCostComparison,
  estimateSolarDcKwForPeak,
  resolveVisibleSolarPanelCount,
  scheduleOverlapFractionInHour,
  simulate24HourBatteryFlow,
} from "./smart-home-3d-data";
import type { StoredApplianceWorkspace } from "./local-appliance-workspace";
import type { SolarAssumptionSettings } from "./solar-assumptions";

function makeAppliance(overrides: Partial<ApplianceInput>): ApplianceInput {
  return {
    name: "เครื่องใช้ไฟฟ้าทดสอบ",
    category: "ทั่วไป",
    power: 1000,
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
    ...overrides,
  };
}

describe("smart-home-3d-data", () => {
  it("computes fractional overlap for half-hour, overnight, and 24-hour schedules", () => {
    expect(
      scheduleOverlapFractionInHour({ startTime: "06:30", endTime: "07:00" }, 6),
    ).toBeCloseTo(0.5, 4);
    expect(
      scheduleOverlapFractionInHour({ startTime: "06:30", endTime: "07:00" }, 7),
    ).toBe(0);
    expect(
      scheduleOverlapFractionInHour({ startTime: "18:00", endTime: "06:00" }, 23),
    ).toBe(1);
    expect(
      scheduleOverlapFractionInHour({ startTime: "18:00", endTime: "06:00" }, 5),
    ).toBe(1);
    expect(
      scheduleOverlapFractionInHour({ startTime: "18:00", endTime: "06:00" }, 6),
    ).toBe(0);
    expect(
      scheduleOverlapFractionInHour({ startTime: "00:00", endTime: "00:00" }, 13),
    ).toBe(1);
  });

  it("distinguishes weekday vs weekend schedules accurately", () => {
    const weekendWasher = makeAppliance({
      name: "เครื่องซักผ้า",
      category: "เครื่องซักผ้า",
      power: 500,
      schedule: {
        startTime: "10:00",
        endTime: "11:00",
        daysOfWeek: [6, 0],
        workingDayOnly: false,
        holidayOnly: false,
        seasonalMonths: [],
      },
    });
    expect(computeApplianceWattsAtHour(weekendWasher, 10, false)).toBe(0);
    expect(computeApplianceWattsAtHour(weekendWasher, 10, true)).toBe(500);
  });

  it("maps user appliances into 4 architectural rooms and splits two ACs between bedroom and living", () => {
    const acCounts = { bedroom: 0, living: 0 };
    const ac1 = makeAppliance({
      name: "เครื่องปรับอากาศ Inverter 12,000 BTU",
      category: "เครื่องปรับอากาศ",
      applianceKind: "air_conditioner",
      power: 1100,
      dutyCycle: 0.65,
      schedule: {
        startTime: "19:00",
        endTime: "06:00",
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        workingDayOnly: false,
        holidayOnly: false,
        seasonalMonths: [],
      },
    });
    const ac2 = makeAppliance({
      name: "เครื่องปรับอากาศ Inverter 18,000 BTU",
      category: "เครื่องปรับอากาศ",
      applianceKind: "air_conditioner",
      power: 1700,
      dutyCycle: 0.65,
      schedule: {
        startTime: "19:00",
        endTime: "23:00",
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        workingDayOnly: false,
        holidayOnly: false,
        seasonalMonths: [],
      },
    });
    const fridge = makeAppliance({
      name: "ตู้เย็น",
      category: "ตู้เย็น",
      power: 120,
      dutyCycle: 0.35,
      schedule: {
        startTime: "00:00",
        endTime: "00:00",
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        workingDayOnly: false,
        holidayOnly: false,
        seasonalMonths: [],
      },
    });
    const evCharger = makeAppliance({
      name: "EV Home Charger (Wallbox)",
      category: "ยานยนต์ไฟฟ้า",
      power: 7400,
      schedule: {
        startTime: "22:00",
        endTime: "04:00",
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        workingDayOnly: false,
        holidayOnly: false,
        seasonalMonths: [],
      },
    });

    expect(classifyApplianceToRoom(ac1, acCounts)).toBe("bedroom");
    expect(classifyApplianceToRoom(ac2, acCounts)).toBe("living");
    expect(classifyApplianceToRoom(fridge, acCounts)).toBe("kitchen");
    expect(classifyApplianceToRoom(evCharger, acCounts)).toBe("garage");

    const workspace: StoredApplianceWorkspace = {
      mode: "user",
      appliances: [ac1, ac2, fridge, evCharger],
      intervalMinutes: 30,
      startDate: "2026-07-01",
      endDate: "2026-07-31",
    };

    const userModel = buildUserSmartHome3DData({
      applianceWorkspace: workspace,
      solarAssumptions: { systemSizeKwp: 5 } as SolarAssumptionSettings,
      billWorkspace: {
        audience: "home",
        mode: "user",
        updatedAt: "2026-07-01T00:00:00.000Z",
        rows: [
          {
            id: "1",
            month: "2026-06",
            energyKwh: "600",
            totalCostThb: "2800",
            authority: "PEA",
            meterMode: "normal",
          },
        ],
      },
    });

    expect(userModel).not.toBeNull();
    expect(userModel!.sourceKind).toBe("user_appliances");
    expect(userModel!.solarSizeKwp).toBe(5);
    expect(userModel!.solarPeakDcKw).toBeCloseTo(4.3, 2);
    expect(userModel!.hasUserSolar).toBe(true);
    expect(userModel!.billBenchmark).toEqual({
      monthCount: 1,
      avgMonthlyKwh: 600,
    });

    const garage = userModel!.rooms.find((r) => r.id === "garage")!;
    expect(garage.weekdayHourlyWatts[22]).toBe(7400);
    expect(garage.weekdayHourlyWatts[13]).toBe(0);
    expect(garage.ratedWatts).toBe(7400);
  });

  it("ignores sample appliance workspace and returns null so demo mode stays default", () => {
    const sampleWorkspace: StoredApplianceWorkspace = {
      mode: "sample",
      appliances: [makeAppliance({ name: "ตู้เย็น", category: "ตู้เย็น" })],
      intervalMinutes: 30,
      startDate: "2026-07-01",
      endDate: "2026-07-31",
    };

    expect(
      buildUserSmartHome3DData({ applianceWorkspace: sampleWorkspace }),
    ).toBeNull();
    const demo = buildDemoSmartHome3DData();
    expect(demo.sourceKind).toBe("demo");
    expect(estimateSolarDcKwForPeak(12, demo.solarPeakDcKw)).toBeCloseTo(
      demo.solarPeakDcKw,
      2,
    );
    expect(estimateSolarDcKwForPeak(22, demo.solarPeakDcKw)).toBe(0);
  });

  it("provides distinct shop and business demo profiles", () => {
    const shop = buildDemoSmartHome3DData("shop");
    const business = buildDemoSmartHome3DData("business");
    expect(shop.solarSizeKwp).toBeGreaterThan(3.6);
    expect(business.solarSizeKwp).toBeGreaterThan(shop.solarSizeKwp);
    expect(shop.rooms).toHaveLength(4);
    expect(business.rooms).toHaveLength(4);
  });

  it("scales visible solar panels dynamically by kWp and solar toggle", () => {
    expect(resolveVisibleSolarPanelCount(5, 8, false)).toBe(0);
    expect(resolveVisibleSolarPanelCount(2, 8, true)).toBe(4);
    expect(resolveVisibleSolarPanelCount(3.6, 8, true)).toBe(6);
    expect(resolveVisibleSolarPanelCount(6, 8, true)).toBe(8);
    expect(resolveVisibleSolarPanelCount(10, 12, true)).toBe(12);
    expect(resolveVisibleSolarPanelCount(5, 12, true)).toBe(6);
  });

  it("simulates steady-state 24h battery SoC bounded between 15% and 95%", () => {
    const load = Array.from({ length: 24 }, (_, h) => (h >= 18 && h <= 22 ? 2.5 : 0.6));
    const solar = Array.from({ length: 24 }, (_, h) =>
      h >= 6 && h < 18 ? Math.sin(((h - 6) / 12) * Math.PI) * 4.5 : 0,
    );
    const steps = simulate24HourBatteryFlow({
      hourlyLoadKw: load,
      hourlySolarAcKw: solar,
      batteryCapacityKwh: 10,
      maxPowerKw: 5,
      enabled: true,
    });
    expect(steps).toHaveLength(24);
    for (const s of steps) {
      expect(s.socPct).toBeGreaterThanOrEqual(15);
      expect(s.socPct).toBeLessThanOrEqual(95);
    }
    expect(steps.some((s) => s.chargeKw > 0)).toBe(true);
    expect(steps[12]!.socPct).toBe(95);
    expect(steps[19]!.dischargeKw).toBeGreaterThan(0);
  });

  it("computes monotonic cost savings across no-solar, solar, and solar+BESS", () => {
    const load = Array.from({ length: 24 }, (_, h) => (h >= 18 && h <= 22 ? 2.2 : 0.9));
    const solar = Array.from({ length: 24 }, (_, h) =>
      h >= 6 && h < 18 ? Math.sin(((h - 6) / 12) * Math.PI) * 4.2 : 0,
    );
    const cmp = computeDailyAndMonthlyCostComparison({
      hourlyLoadKw: load,
      hourlySolarAcKw: solar,
      isWeekend: false,
      batteryCapacityKwh: 10,
      batteryMaxPowerKw: 5,
      onPeakRate: 5.79,
      offPeakRate: 2.63,
    });
    expect(cmp.solarMonthlyThb).toBeLessThan(cmp.noSolarMonthlyThb);
    expect(cmp.solarBessMonthlyThb).toBeLessThanOrEqual(cmp.solarMonthlyThb);
    expect(cmp.solarBessSavingsMonthlyThb).toBeGreaterThanOrEqual(
      cmp.solarSavingsMonthlyThb,
    );
  });
});
