import { describe, expect, it } from "vitest";
import { ApplianceScheduleInputSchema } from "@thai-energy-planner/shared-types";
import {
  createCanonicalLoadProfileFromApplianceRange,
  createCanonicalLoadProfileFromAppliances,
  estimateNormalizedMonthlyKwh,
  simulateApplianceLoadProfileRange,
  simulateApplianceLoadProfile,
} from "./index";

const weekdayAppliance = {
  name: "Office air conditioner",
  category: "air_conditioner",
  power: 1,
  powerUnit: "kW" as const,
  quantity: 1,
  dutyCycle: 1,
  schedule: {
    startTime: "09:00",
    endTime: "10:00",
    daysOfWeek: [1, 2, 3, 4, 5],
    workingDayOnly: true,
    holidayOnly: false,
    seasonalMonths: [],
  },
};

describe("appliance load profiles", () => {
  it("rejects a schedule that is both working-day-only and holiday-only", () => {
    expect(
      ApplianceScheduleInputSchema.safeParse({
        ...weekdayAppliance.schedule,
        holidayOnly: true,
      }).success,
    ).toBe(false);
  });

  it("honors working days and declared holidays", () => {
    const weekday = simulateApplianceLoadProfile({
      appliances: [weekdayAppliance],
      date: "2026-07-06",
      intervalMinutes: 60,
    });
    const holiday = simulateApplianceLoadProfile({
      appliances: [weekdayAppliance],
      date: "2026-07-06",
      intervalMinutes: 60,
      holidays: ["2026-07-06"],
    });

    expect(weekday.kwhPerDay).toBe(1);
    expect(holiday.kwhPerDay).toBe(0);
  });

  it("uses the schedule start date for cross-midnight schedules", () => {
    const result = simulateApplianceLoadProfile({
      appliances: [
        {
          ...weekdayAppliance,
          schedule: {
            ...weekdayAppliance.schedule,
            startTime: "23:00",
            endTime: "02:00",
            daysOfWeek: [1],
          },
        },
      ],
      date: "2026-07-07",
      intervalMinutes: 60,
    });

    expect(result.kwhPerDay).toBe(2);
  });

  it("uses a separate schedule for each day without double-counting an appliance", () => {
    const appliance = {
      ...weekdayAppliance,
      schedule: { ...weekdayAppliance.schedule, daysOfWeek: [0] },
      schedules: [
        {
          ...weekdayAppliance.schedule,
          startTime: "12:00",
          endTime: "06:00",
          daysOfWeek: [0],
          workingDayOnly: false,
        },
        {
          ...weekdayAppliance.schedule,
          startTime: "18:00",
          endTime: "06:00",
          daysOfWeek: [1],
          workingDayOnly: false,
        },
      ],
    };
    const sunday = simulateApplianceLoadProfile({
      appliances: [appliance],
      date: "2026-07-12",
      intervalMinutes: 60,
    });
    const monday = simulateApplianceLoadProfile({
      appliances: [appliance],
      date: "2026-07-13",
      intervalMinutes: 60,
    });

    expect(sunday.kwhPerDay).toBe(12);
    expect(monday.kwhPerDay).toBe(12);
  });

  it("creates a canonical modeled profile from appliance intervals", () => {
    const result = createCanonicalLoadProfileFromAppliances({
      id: "appliance_profile_1",
      name: "Office weekday model",
      calculationVersion: "0.1.0",
      generatedAt: "2026-07-06T00:00:00.000Z",
      appliances: [weekdayAppliance],
      date: "2026-07-06",
      intervalMinutes: 60,
    });

    expect(result.profile.source.kind).toBe("appliance");
    expect(result.profile.quality.level).toBe("modeled");
    expect(result.profile.intervals).toHaveLength(24);
    expect(result.profile.intervals[9]!.energyKwh).toBe(1);
  });

  it("simulates inclusive multi-day ranges and creates a canonical range profile", () => {
    const range = simulateApplianceLoadProfileRange({
      appliances: [weekdayAppliance],
      startDate: "2026-07-06",
      endDate: "2026-07-07",
      intervalMinutes: 60,
    });
    const canonical = createCanonicalLoadProfileFromApplianceRange({
      id: "range_1",
      name: "Weekday range",
      calculationVersion: "0.1.0",
      appliances: [weekdayAppliance],
      startDate: "2026-07-06",
      endDate: "2026-07-07",
      intervalMinutes: 60,
    });

    expect(range.dayCount).toBe(2);
    expect(range.totalKwh).toBe(2);
    expect(canonical.profile.intervals).toHaveLength(48);
  });

  it("models fixed-speed AC (EER * 0.7) vs inverter AC (SEER without double-counting)", () => {
    const fixedAc = {
      ...weekdayAppliance,
      name: "Fixed-speed AC",
      applianceKind: "air_conditioner" as const,
      coolingCapacityBtu: 10000,
      compressorType: "fixed_speed" as const,
      calculationMethod: "ac_efficiency" as const,
      efficiencyRatio: 10,
      power: 1000,
      dutyCycle: 0.7,
    };
    const inverterAc = {
      ...weekdayAppliance,
      name: "Inverter AC",
      applianceKind: "air_conditioner" as const,
      coolingCapacityBtu: 15000,
      compressorType: "inverter" as const,
      calculationMethod: "ac_efficiency" as const,
      efficiencyRatio: 15,
      power: 1000,
      dutyCycle: 1,
    };

    const fixedRes = simulateApplianceLoadProfile({
      appliances: [fixedAc],
      date: "2026-07-06",
      intervalMinutes: 60,
    });
    const invRes = simulateApplianceLoadProfile({
      appliances: [inverterAc],
      date: "2026-07-06",
      intervalMinutes: 60,
    });

    expect(fixedRes.kwhPerDay).toBeCloseTo(0.7, 5);
    expect(invRes.kwhPerDay).toBeCloseTo(1.0, 5);
  });

  it("calculates refrigerator Mode 1 (annual kWh / 365) and Mode 2 (cu.ft. * 3.417 / 30)", () => {
    const allDaySchedule = {
      startTime: "00:00",
      endTime: "00:00",
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      workingDayOnly: false,
      holidayOnly: false,
      seasonalMonths: [],
    };
    const mode1 = simulateApplianceLoadProfile({
      appliances: [
        {
          name: "Fridge Label 5",
          category: "ตู้เย็น",
          power: 42,
          powerUnit: "W",
          quantity: 1,
          dutyCycle: 1,
          calculationMethod: "refrigerator_label",
          annualEnergyKwh: 365,
          schedule: allDaySchedule,
        },
      ],
      date: "2026-07-06",
      intervalMinutes: 60,
    });
    const mode2 = simulateApplianceLoadProfile({
      appliances: [
        {
          name: "Fridge Capacity",
          category: "ตู้เย็น",
          power: 47,
          powerUnit: "W",
          quantity: 1,
          dutyCycle: 1,
          calculationMethod: "refrigerator_capacity",
          capacityCuFt: 10,
          schedule: allDaySchedule,
        },
      ],
      date: "2026-07-06",
      intervalMinutes: 60,
    });

    expect(mode1.kwhPerDay).toBeCloseTo(1.0, 4);
    expect(mode2.kwhPerDay).toBeCloseTo(1.139, 4);
  });

  it("calculates dual-mode rice cooker (cook + keep-warm)", () => {
    const riceCooker = simulateApplianceLoadProfile({
      appliances: [
        {
          name: "หม้อหุงข้าว",
          category: "ครัว",
          power: 600,
          powerUnit: "W",
          quantity: 1,
          dutyCycle: 1,
          calculationMethod: "rice_cooker_dual",
          cookPowerW: 700,
          cookHoursPerDay: 0.5,
          warmPowerW: 50,
          warmHoursPerDay: 5,
          schedule: {
            startTime: "17:00",
            endTime: "18:00",
            daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
            workingDayOnly: false,
            holidayOnly: false,
            seasonalMonths: [],
          },
        },
      ],
      date: "2026-07-06",
      intervalMinutes: 60,
    });

    expect(riceCooker.kwhPerDay).toBeCloseTo(0.6, 5);
  });

  it("distributes dual-mode rice cooker energy across cook phase then keep-warm phase", () => {
    const res = simulateApplianceLoadProfile({
      appliances: [
        {
          name: "หม้อหุงข้าว",
          category: "ครัว",
          power: 122,
          powerUnit: "W",
          quantity: 1,
          dutyCycle: 1,
          calculationMethod: "rice_cooker_dual",
          cookPowerW: 700,
          cookHoursPerDay: 0.5,
          warmPowerW: 50,
          warmHoursPerDay: 4,
          schedule: {
            startTime: "17:30",
            endTime: "22:00",
            daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
            workingDayOnly: false,
            holidayOnly: false,
            seasonalMonths: [],
          },
        },
      ],
      date: "2026-07-06",
      intervalMinutes: 30,
    });

    // 700W * 0.5h + 50W * 4h = 0.55 kWh/day
    expect(res.kwhPerDay).toBeCloseTo(0.55, 5);
    const active = res.intervals.filter((i) => i.energyKwh > 0);
    expect(active).toHaveLength(9);
    // First 30-min interval cooks at 0.7 kW; subsequent keep-warm intervals are ~0.05 kW
    expect(active[0]!.powerKw).toBeCloseTo(0.7, 3);
    expect(active[1]!.powerKw).toBeCloseTo(0.05, 3);
    expect(active[0]!.powerKw!).toBeGreaterThan(active[1]!.powerKw! * 10);
  });

  it("normalizes monthly kWh from short (7-day) and long (365-day) interval datasets", () => {
    // 7 days of a 350 kWh/month house (~11.667 kWh/day -> ~81.67 kWh raw sum)
    const sevenDays = Array.from({ length: 7 }, (_, day) => ({
      timestamp: new Date(Date.UTC(2026, 6, 1 + day, 5, 0, 0)).toISOString(),
      energyKwh: 350 / 30,
    }));
    expect(estimateNormalizedMonthlyKwh(sevenDays)).toBeCloseTo(350, 2);

    // 365 days of a 100 kWh/month house (~3.333 kWh/day -> ~1216.67 kWh raw sum)
    const oneYear = Array.from({ length: 365 }, (_, day) => ({
      timestamp: new Date(Date.UTC(2026, 0, 1 + day, 5, 0, 0)).toISOString(),
      energyKwh: 100 / 30,
    }));
    expect(estimateNormalizedMonthlyKwh(oneYear)).toBeCloseTo(100, 2);
  });
});
