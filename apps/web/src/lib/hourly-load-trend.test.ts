import { describe, expect, it } from "vitest";
import {
  annotateHourlyLoadTrend,
  type HourlyLoadInputRow,
} from "./hourly-load-trend";

function make24h(values: number[]): HourlyLoadInputRow[] {
  return values.map((loadKw, hour) => ({
    hour: `${String(hour).padStart(2, "0")}:00`,
    loadKw,
    isOnPeak: hour >= 9 && hour < 22,
    periodLabel: hour >= 9 && hour < 22 ? "On-Peak" : "Off-Peak",
  }));
}

describe("annotateHourlyLoadTrend", () => {
  it("handles empty input gracefully", () => {
    const res = annotateHourlyLoadTrend([]);
    expect(res.points).toEqual([]);
    expect(res.avgKw).toBe(0);
    expect(res.maxKw).toBe(0);
    expect(res.peakPoint).toBeNull();
    expect(res.miniBars).toEqual([]);
    expect(res.loadFactorPct).toBe(0);
    expect(res.peakCapacityPct).toBe(0);
  });

  it("handles all-zero 24-hour loads cleanly", () => {
    const res = annotateHourlyLoadTrend(make24h(Array(24).fill(0)));
    expect(res.points).toHaveLength(24);
    expect(res.maxKw).toBe(0);
    expect(res.peakPoint).toBeNull();
    expect(res.miniBars).toHaveLength(8);
    expect(res.loadFactorPct).toBe(0);
    expect(res.peakCapacityPct).toBe(0);
  });

  it("classifies up, down, flat_high, flat_low and wraps 00:00 against 23:00", () => {
    const values = [
      2.0, // 00:00 vs 23:00 (1.0) => up
      2.0, // 01:00 vs 00:00 (2.0) => flat_high (>= avg)
      1.0, // 02:00 vs 01:00 (2.0) => down
      0.2, // 03:00 vs 02:00 (1.0) => down
      0.2, // 04:00 vs 03:00 (0.2) => flat_low (< avg)
      0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2,
      1.5, // 16:00 vs 15:00 (0.2) => up
      2.6, // 17:00 => peak, up
      2.4, // 18:00 => down
      2.2, 2.0, 1.8, 1.4, 1.0,
    ];
    const res = annotateHourlyLoadTrend(make24h(values));

    expect(res.points[0]?.prevLoadKw).toBe(1.0);
    expect(res.points[0]?.trend).toBe("up");
    expect(res.points[0]?.isRising).toBe(true);

    expect(res.points[1]?.trend).toBe("flat_high");
    expect(res.points[1]?.isRising).toBe(true);

    expect(res.points[2]?.trend).toBe("down");
    expect(res.points[2]?.isRising).toBe(false);

    expect(res.points[4]?.trend).toBe("flat_low");
    expect(res.points[4]?.isRising).toBe(false);

    expect(res.peakPoint?.hour).toBe("17:00");
    expect(res.peakPoint?.loadKw).toBe(2.6);
    expect(res.points[17]?.isPeakHour).toBe(true);

    expect(res.miniBars).toHaveLength(8);
    expect(res.loadFactorPct).toBeGreaterThan(0);
    expect(res.loadFactorPct).toBeLessThanOrEqual(100);
    expect(res.peakCapacityPct).toBe(52); // 2.6 / 5 * 100
    expect(res.sparklinePoints).toHaveLength(12);
  });

  it("clamps peakCapacityPct to [8, 100] for extreme peak values", () => {
    const lowPeak = annotateHourlyLoadTrend(make24h(Array(24).fill(0.1)));
    expect(lowPeak.peakCapacityPct).toBe(8);

    const highPeak = annotateHourlyLoadTrend(make24h(Array(24).fill(9.5)));
    expect(highPeak.peakCapacityPct).toBe(100);
    expect(highPeak.loadFactorPct).toBe(100);
  });
});
