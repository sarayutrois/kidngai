import { describe, expect, it } from "vitest";
import { calculateMonthlyNormalBill } from "@thai-energy-planner/calculation-engine";
import {
  estimateRequestSchema,
  runEstimateApiCalculation,
  runSolarAnalyzeApiCalculation,
  solarAnalyzeRequestSchema,
} from "./calculation-api";

describe("calculation API helpers", () => {
  it("rejects invalid estimate payloads before they reach the engine", () => {
    const parsed = estimateRequestSchema.safeParse({
      monthlyBillThb: -1,
      province: "bangkok",
      propertyType: "home",
      usageShape: "day",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects empty uploaded solar load intervals", () => {
    const parsed = solarAnalyzeRequestSchema.safeParse({
      province: "bangkok",
      profile: "daytime_home",
      modelMode: "xhigh",
      billDate: "2026-07-01",
      loadIntervals: [],
    });

    expect(parsed.success).toBe(false);
  });

  it("runs an estimate with official tariff trace metadata", () => {
    const request = estimateRequestSchema.parse({
      monthlyBillThb: 3500,
      province: "bangkok",
      propertyType: "home",
      usageShape: "day",
      billDate: "2026-07-01",
    });
    const payload = runEstimateApiCalculation(request);

    expect(payload.trace.authority).toBe("MEA");
    expect(payload.trace.customerSegment).toBe("residential");
    expect(
      payload.trace.tariffVersionIds.every((id) => id.includes("mea-")),
    ).toBe(true);
    expect(payload.result.estimatedMonthlyKwh).toBeGreaterThan(0);
    expect(payload.result.annualSavingsThb).toBeGreaterThan(0);
  });

  it("warns when a factory request uses the small-business screening scope", () => {
    const request = estimateRequestSchema.parse({
      monthlyBillThb: 12000,
      province: "chonburi",
      propertyType: "factory",
      usageShape: "both",
      billDate: "2026-07-01",
    });
    const payload = runEstimateApiCalculation(request);

    expect(payload.trace.authority).toBe("PEA");
    expect(payload.trace.customerSegment).toBe("small_business");
    expect(payload.warnings.join(" ")).toContain("Factory");
  });

  it("rejects solar analysis without a user load profile", () => {
    const parsed = solarAnalyzeRequestSchema.safeParse({
      province: "bangkok",
      profile: "daytime_home",
      modelMode: "xhigh",
      billDate: "2026-07-01",
      systemSizeKwp: 3,
      capexThb: 126000,
    });

    expect(parsed.success).toBe(false);
  });

  it("uses uploaded load intervals when provided to solar analysis", () => {
    const request = solarAnalyzeRequestSchema.parse({
      province: "bangkok",
      profile: "daytime_home",
      modelMode: "xhigh",
      billDate: "2026-07-01",
      systemSizeKwp: 3,
      loadIntervals: [
        { timestamp: "2026-07-01T09:00:00+07:00", energyKwh: 1, powerKw: 2 },
        {
          timestamp: "2026-07-01T09:30:00+07:00",
          energyKwh: 1.2,
          powerKw: 2.4,
        },
        {
          timestamp: "2026-07-01T10:00:00+07:00",
          energyKwh: 1.4,
          powerKw: 2.8,
        },
        {
          timestamp: "2026-07-01T10:30:00+07:00",
          energyKwh: 1.2,
          powerKw: 2.4,
        },
      ],
    });
    const payload = runSolarAnalyzeApiCalculation(request);

    expect(payload.trace.inputIntervalCount).toBe(4);
    expect(payload.trace.authority).toBe("MEA");
    expect(
      payload.trace.tariffVersionIds.every((id) => id.includes("mea-")),
    ).toBe(true);
    expect(
      payload.analysis.billComparison.bestWithoutSolar.bill.tariffStatus,
    ).toBe("published");
    expect(payload.warnings).toContain(
      "Solar yield is using the screening profile. Add latitude and longitude to use PVGIS site data.",
    );
    expect(payload.analysis.selfConsumption.totalLoadKwh).toBeCloseTo(1752, 6);
  });

  it("reproduces 10-month historical PEA residential kWh within >97% accuracy and aligns seasonal scaling", () => {
    const months = [
      "2025-11",
      "2025-12",
      "2026-01",
      "2026-02",
      "2026-03",
      "2026-04",
      "2026-05",
      "2026-06",
      "2026-07",
      "2026-08",
    ];
    const monthlyKwh = [365, 385, 390, 410, 465, 520, 495, 440, 420, 410];
    const monthlyBills = months.map((month, idx) => {
      const bill = calculateMonthlyNormalBill({
        authority: "PEA",
        customerSegment: "residential",
        billDate: `${month}-01`,
        energyKwh: monthlyKwh[idx]!,
      });
      return { month, billThb: Number(bill.grandTotal) };
    });

    const parsed = estimateRequestSchema.parse({
      province: "chonburi",
      propertyType: "home",
      usageShape: "both",
      billDate: "2026-07-01",
      monthlyBills,
    });
    const payload = runEstimateApiCalculation(parsed);

    const trueMeanKwh =
      monthlyKwh.reduce((sum, k) => sum + k, 0) / monthlyKwh.length; // 430
    const relativeAccuracy =
      1 -
      Math.abs(payload.result.estimatedMonthlyKwh - trueMeanKwh) / trueMeanKwh;

    expect(payload.trace.processedMonths).toHaveLength(12);
    expect(relativeAccuracy).toBeGreaterThanOrEqual(0.97);
  });
});
