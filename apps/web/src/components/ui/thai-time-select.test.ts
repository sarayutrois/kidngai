import { describe, expect, it } from "vitest";
import { buildThaiTimeOptions, formatThaiTime } from "./thai-time-options";

describe("thai-time-select", () => {
  it("builds 48 24-hour Thai time options with no AM/PM labels", () => {
    const options = buildThaiTimeOptions();
    expect(options).toHaveLength(48);
    expect(options[0]).toEqual({ value: "00:00", label: "00:00 น." });
    expect(options[26]).toEqual({ value: "13:00", label: "13:00 น." });
    expect(options[47]).toEqual({ value: "23:30", label: "23:30 น." });
    expect(options.some((o) => /am|pm/i.test(o.label))).toBe(false);
  });

  it("inserts custom non-30-minute times in sorted chronological order", () => {
    const options = buildThaiTimeOptions("18:15");
    expect(options).toHaveLength(49);
    const idx = options.findIndex((o) => o.value === "18:15");
    expect(idx).toBeGreaterThan(0);
    expect(options[idx]).toEqual({ value: "18:15", label: "18:15 น." });
    expect(options[idx - 1]?.value).toBe("18:00");
    expect(options[idx + 1]?.value).toBe("18:30");
  });

  it("normalizes single-digit hour strings in formatThaiTime", () => {
    expect(formatThaiTime("6:05")).toBe("06:05 น.");
    expect(formatThaiTime("22:30")).toBe("22:30 น.");
  });
});
