import { describe, expect, it } from "vitest";
import type { LocalLoadProfileSnapshot } from "./local-load-profile";
import { assessAnalysisDataTrust } from "./analysis-data-trust";

describe("analysis data trust", () => {
  it("rates consecutive calibrated real data as high confidence", () => {
    const profile = createProfile({ calibrated: true });
    const bills = Array.from({ length: 6 }, (_, index) => ({
      month: `2026-${String(index + 1).padStart(2, "0")}`,
      energyKwh: 304.4,
      totalCostThb: 1_500,
      authority: "PEA" as const,
      meterMode: "normal" as const,
    }));

    const trust = assessAnalysisDataTrust({
      profileSnapshot: profile,
      bills,
      asOf: new Date("2026-07-18T00:00:00.000Z"),
    });

    expect(trust.level).toBe("high");
    expect(trust.score).toBeGreaterThanOrEqual(75);
    expect(trust.billMonthCount).toBe(6);
    expect(trust.consecutiveBillMonthCount).toBe(6);
    expect(trust.missingBillMonthCount).toBe(0);
    expect(trust.reconciliation.isCalibrated).toBe(true);
    expect(trust.issues.map((issue) => issue.code)).not.toContain(
      "uncalibrated",
    );
  });

  it("keeps sample data without bills at low confidence", () => {
    const trust = assessAnalysisDataTrust({
      profileSnapshot: createProfile({ isSample: true }),
      bills: [],
      asOf: new Date("2026-07-18T00:00:00.000Z"),
    });

    expect(trust.level).toBe("low");
    expect(trust.score).toBeLessThanOrEqual(35);
    expect(trust.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining(["sample_data", "no_bills"]),
    );
  });

  it("detects missing months, outliers, and mixed bill metadata", () => {
    const trust = assessAnalysisDataTrust({
      profileSnapshot: createProfile({}),
      bills: [
        {
          month: "2026-01",
          energyKwh: 100,
          totalCostThb: 500,
          authority: "PEA",
          meterMode: "normal",
        },
        {
          month: "2026-03",
          energyKwh: 100,
          totalCostThb: 500,
          authority: "PEA",
          meterMode: "normal",
        },
        {
          month: "2026-04",
          energyKwh: 100,
          totalCostThb: 500,
          authority: "MEA",
          meterMode: "tou",
        },
        {
          month: "2026-05",
          energyKwh: 500,
          totalCostThb: 50_000,
          authority: "MEA",
          meterMode: "tou",
        },
      ],
      asOf: new Date("2026-07-18T00:00:00.000Z"),
    });

    expect(trust.missingBillMonthCount).toBe(1);
    expect(trust.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining([
        "missing_bill_months",
        "usage_outlier",
        "cost_outlier",
        "mixed_authority",
        "mixed_meter_mode",
        "uncalibrated",
      ]),
    );
  });

  it("shows both the pre-calibration variance and the remaining residual", () => {
    const profile = createProfile({ calibrated: true });
    profile.calibration = {
      appliedAt: "2026-07-01T00:00:00.000Z",
      factor: 2,
      billMonthlyKwh: 304.4,
      profileMonthlyKwhBefore: 152.2,
    };

    const trust = assessAnalysisDataTrust({
      profileSnapshot: profile,
      bills: [{ month: "2026-06", energyKwh: 304.4, totalCostThb: 1_500 }],
      asOf: new Date("2026-07-18T00:00:00.000Z"),
    });

    expect(trust.reconciliation.varianceBeforePercent).toBeCloseTo(-50);
    expect(trust.reconciliation.residualPercent).toBeCloseTo(0);
  });

  it("reaches >= 90 trust score and ~0% kWh residual when calibrating a 10-month Thai bill series", () => {
    const tenMonthKwh = [365, 385, 390, 410, 465, 520, 495, 440, 420, 410];
    const tenMonthBills = tenMonthKwh.map((kwh, index) => {
      const monthIndex = index + 1;
      const month =
        monthIndex <= 2
          ? `2025-${String(10 + monthIndex).padStart(2, "0")}`
          : `2026-${String(monthIndex - 2).padStart(2, "0")}`;
      return {
        month,
        energyKwh: kwh,
        totalCostThb: Math.round(kwh * 4.48 * 100) / 100,
        authority: "PEA" as const,
        meterMode: "normal" as const,
      };
    });
    const avgBillKwh =
      tenMonthKwh.reduce((sum, val) => sum + val, 0) / tenMonthKwh.length; // 430

    // Case 1: Appliance profile within 15% before calibration (380.5 kWh vs 430 kWh -> -11.5%)
    const closeFactor = avgBillKwh / 380.5;
    const closeRows = Array.from({ length: 30 }, (_, index) => ({
      timestamp: `2026-08-${String(index + 1).padStart(2, "0")}T00:00:00.000+07:00`,
      energyKwh: (380.5 / 30.44) * closeFactor,
      powerKw: 1,
    }));
    const closeTrust = assessAnalysisDataTrust({
      profileSnapshot: {
        ...createProfile({ calibrated: true }),
        rows: closeRows,
        totalKwh: closeRows.reduce((s, r) => s + r.energyKwh, 0),
        calibration: {
          appliedAt: "2026-08-31T00:00:00.000Z",
          factor: closeFactor,
          billMonthlyKwh: avgBillKwh,
          profileMonthlyKwhBefore: 380.5,
        },
      },
      bills: tenMonthBills,
      asOf: new Date("2026-09-01T00:00:00.000Z"),
    });

    expect(closeTrust.billMonthCount).toBe(10);
    expect(closeTrust.consecutiveBillMonthCount).toBe(10);
    expect(closeTrust.level).toBe("high");
    expect(closeTrust.score).toBe(100);
    expect(
      Math.abs(closeTrust.reconciliation.residualPercent ?? 100),
    ).toBeLessThan(0.01);

    // Case 2: Appliance profile ~28% under before calibration (310 kWh vs 430 kWh) -> score >= 90 (93/100)
    const moderateFactor = avgBillKwh / 310;
    const moderateRows = Array.from({ length: 30 }, (_, index) => ({
      timestamp: `2026-08-${String(index + 1).padStart(2, "0")}T00:00:00.000+07:00`,
      energyKwh: (310 / 30.44) * moderateFactor,
      powerKw: 1,
    }));
    const moderateTrust = assessAnalysisDataTrust({
      profileSnapshot: {
        ...createProfile({ calibrated: true }),
        rows: moderateRows,
        totalKwh: moderateRows.reduce((s, r) => s + r.energyKwh, 0),
        calibration: {
          appliedAt: "2026-08-31T00:00:00.000Z",
          factor: moderateFactor,
          billMonthlyKwh: avgBillKwh,
          profileMonthlyKwhBefore: 310,
        },
      },
      bills: tenMonthBills,
      asOf: new Date("2026-09-01T00:00:00.000Z"),
    });

    expect(moderateTrust.level).toBe("high");
    expect(moderateTrust.score).toBe(93);
    expect(
      Math.abs(moderateTrust.reconciliation.residualPercent ?? 100),
    ).toBeLessThan(0.01);
  });
});

function createProfile(input: {
  calibrated?: boolean;
  isSample?: boolean;
}): LocalLoadProfileSnapshot {
  const rows = Array.from({ length: 30 }, (_, index) => ({
    timestamp: `2026-06-${String(index + 1).padStart(2, "0")}T00:00:00.000+07:00`,
    energyKwh: 10,
    powerKw: 1,
  }));
  return {
    id: "profile-trust-test",
    createdAt: "2026-06-01T00:00:00.000Z",
    updatedAt: "2026-07-01T00:00:00.000Z",
    sourceName: "Load Profile ทดสอบ",
    rowCount: rows.length,
    totalKwh: 300,
    peakKw: 1,
    detectedIntervalMinutes: 60,
    rows,
    ...(input.isSample ? { isSample: true } : {}),
    ...(input.calibrated
      ? {
          calibration: {
            appliedAt: "2026-07-01T00:00:00.000Z",
            factor: 1,
            billMonthlyKwh: 304.4,
            profileMonthlyKwhBefore: 304.4,
          },
        }
      : {}),
  };
}
