import { describe, expect, it } from "vitest";
import {
  computePlaneOfArrayWeight,
  computePolygonAreaSqm,
  computeSolarPosition,
  computeSunPathForDate,
  estimateMaxPanelsFromRoofArea,
  estimateRoofOrientationSummary,
  estimateThaiRegionalMonthlyYieldKwhPerKwp,
  estimateThaiTurnkeyCapexThb,
  getThaiProvinceCoordinates,
} from "./solar-geometry.js";

describe("solar-geometry", () => {
  it("resolves Bangkok coordinates for Thai and English names", () => {
    const th = getThaiProvinceCoordinates("กรุงเทพมหานคร");
    const en = getThaiProvinceCoordinates("Bangkok");
    expect(th.lat).toBeCloseTo(13.7563, 3);
    expect(en.lon).toBeCloseTo(100.5018, 3);
  });

  it("computes realistic Bangkok sunrise, solar noon, and sunset", () => {
    const equinox = computeSunPathForDate({
      latitude: 13.7563,
      longitude: 100.5018,
      dayOfYear: 80,
    });
    expect(equinox.sunriseLocalHour).toBeGreaterThan(5.8);
    expect(equinox.sunriseLocalHour).toBeLessThan(6.8);
    expect(equinox.solarNoonLocalHour).toBeGreaterThan(11.8);
    expect(equinox.solarNoonLocalHour).toBeLessThan(12.8);
    expect(equinox.sunsetLocalHour).toBeGreaterThan(17.9);
    expect(equinox.sunsetLocalHour).toBeLessThan(18.8);
    expect(equinox.sunriseAzimuthDeg).toBeGreaterThan(75);
    expect(equinox.sunriseAzimuthDeg).toBeLessThan(105);
    expect(equinox.sunsetAzimuthDeg).toBeGreaterThan(255);
    expect(equinox.sunsetAzimuthDeg).toBeLessThan(285);
  });

  it("places June solstice sun north of zenith and Dec solstice south in Bangkok", () => {
    const june = computeSolarPosition({
      latitude: 13.7563,
      longitude: 100.5018,
      dayOfYear: 172,
      localHours: 12.3,
    });
    const dec = computeSolarPosition({
      latitude: 13.7563,
      longitude: 100.5018,
      dayOfYear: 355,
      localHours: 12.3,
    });
    // June sun declination (~23.4°) > Bangkok lat (13.76°) -> northern sky (azimuth near 0° or 360°)
    expect(june.azimuthDeg < 60 || june.azimuthDeg > 300).toBe(true);
    // December sun declination (~-23.4°) -> southern sky (azimuth near 180°)
    expect(dec.azimuthDeg).toBeGreaterThan(150);
    expect(dec.azimuthDeg).toBeLessThan(210);
  });

  it("shifts POA hourly weight morning vs afternoon for East vs West roofs", () => {
    const eastMorning = computePlaneOfArrayWeight({
      latitude: 13.7563,
      longitude: 100.5018,
      dayOfYear: 80,
      localHours: 9,
      roofAzimuthDeg: 90,
      roofTiltDeg: 20,
    });
    const westMorning = computePlaneOfArrayWeight({
      latitude: 13.7563,
      longitude: 100.5018,
      dayOfYear: 80,
      localHours: 9,
      roofAzimuthDeg: 270,
      roofTiltDeg: 20,
    });
    const eastAfternoon = computePlaneOfArrayWeight({
      latitude: 13.7563,
      longitude: 100.5018,
      dayOfYear: 80,
      localHours: 15.5,
      roofAzimuthDeg: 90,
      roofTiltDeg: 20,
    });
    const westAfternoon = computePlaneOfArrayWeight({
      latitude: 13.7563,
      longitude: 100.5018,
      dayOfYear: 80,
      localHours: 15.5,
      roofAzimuthDeg: 270,
      roofTiltDeg: 20,
    });

    expect(eastMorning).toBeGreaterThan(westMorning * 1.25);
    expect(westAfternoon).toBeGreaterThan(eastAfternoon * 1.25);
  });

  it("computes geodesic polygon area accurately (~10m x 10m = ~100 m²)", () => {
    const dLat = 10 / 111_195;
    const dLon = 10 / (111_195 * Math.cos((13.7563 * Math.PI) / 180));
    const area = computePolygonAreaSqm([
      { lat: 13.7563, lon: 100.5018 },
      { lat: 13.7563, lon: 100.5018 + dLon },
      { lat: 13.7563 + dLat, lon: 100.5018 + dLon },
      { lat: 13.7563 + dLat, lon: 100.5018 },
    ]);
    expect(area).toBeGreaterThan(95);
    expect(area).toBeLessThan(105);

    const panels = estimateMaxPanelsFromRoofArea(40, 550);
    expect(panels.maxPanels).toBeGreaterThanOrEqual(11);
    expect(panels.maxPanels).toBeLessThanOrEqual(13);
    expect(estimateThaiTurnkeyCapexThb(5)).toBe(150_000);
  });

  it("summarizes roof orientation advice for South, East, and West", () => {
    const south = estimateRoofOrientationSummary({
      latitude: 13.7563,
      longitude: 100.5018,
      roofAzimuthDeg: 180,
      roofTiltDeg: 12,
    });
    expect(south.directionLabel).toBe("ทิศใต้");
    expect(south.relativeYieldPercent).toBe(100);

    const west = estimateRoofOrientationSummary({
      latitude: 13.7563,
      longitude: 100.5018,
      roofAzimuthDeg: 270,
      roofTiltDeg: 20,
    });
    expect(west.peakWindowLabel).toContain("บ่าย");
  });

  it("returns 12 positive monthly yields across all 5 Thai solar regions", () => {
    const regions = [
      { province: "ขอนแก่น", expected: "ภาคตะวันออกเฉียงเหนือ" },
      { province: "เชียงใหม่", expected: "ภาคเหนือ" },
      { province: "ภูเก็ต", expected: "ภาคใต้" },
      { province: "ระยอง", expected: "ภาคตะวันออก" },
      { province: "กรุงเทพมหานคร", expected: "ภาคกลางและกรุงเทพฯ" },
    ];
    const results = regions.map((r) => {
      const res = estimateThaiRegionalMonthlyYieldKwhPerKwp({
        province: r.province,
      });
      expect(res.regionLabelTh).toBe(r.expected);
      expect(res.monthlySpecificYieldKwhPerKwp).toHaveLength(12);
      expect(res.monthlySpecificYieldKwhPerKwp.every((v) => v > 0)).toBe(true);
      return res;
    });
    const isanAnnual = results[0]!.monthlySpecificYieldKwhPerKwp.reduce(
      (s, v) => s + v,
      0,
    );
    const southAnnual = results[2]!.monthlySpecificYieldKwhPerKwp.reduce(
      (s, v) => s + v,
      0,
    );
    expect(isanAnnual).toBeGreaterThan(southAnnual);
  });
});
