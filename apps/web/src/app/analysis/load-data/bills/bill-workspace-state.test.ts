import { describe, expect, it } from "vitest";
import {
  completedBillInputs,
  customerSegmentForAudience,
  getStoredWorkspaceMode,
  isUserWorkspace,
  nextBillMonth,
} from "./bill-workspace-state";

describe("bill workspace source state", () => {
  const row = {
    id: "1",
    month: "2026-01",
    energyKwh: "465",
    totalCostThb: "2038",
    authority: "PEA" as const,
    meterMode: "normal" as const,
  };

  it("uses empty mode when no workspace exists", () => {
    expect(getStoredWorkspaceMode(null, "home")).toBe("empty");
  });

  it("does not restore legacy unlabelled rows as real data", () => {
    expect(
      getStoredWorkspaceMode({ audience: "home", rows: [row] }, "home"),
    ).toBe("empty");
  });

  it("keeps sample and user data distinct", () => {
    expect(
      getStoredWorkspaceMode(
        { audience: "home", mode: "sample", rows: [row] },
        "home",
      ),
    ).toBe("sample");
    expect(
      isUserWorkspace({ audience: "home", mode: "sample", rows: [row] }),
    ).toBe(false);
    expect(
      isUserWorkspace({
        audience: "home",
        mode: "user",
        rows: [row],
        updatedAt: "2026-01-01",
      }),
    ).toBe(true);
  });

  it("does not count blank or zero-value rows as bill data", () => {
    expect(
      completedBillInputs([
        { month: "2026-01", energyKwh: 0, totalCostThb: 0 },
        { month: "", energyKwh: 500, totalCostThb: 2200 },
      ]),
    ).toEqual([]);
    expect(
      completedBillInputs([
        { month: "2026-01", energyKwh: 500, totalCostThb: 2200 },
      ]),
    ).toHaveLength(1);
  });

  it("advances nextBillMonth to the following month and skips existing months", () => {
    expect(nextBillMonth("2026-05")).toBe("2026-06");
    expect(nextBillMonth("2026-12")).toBe("2027-01");
    expect(
      nextBillMonth("2026-05", ["2026-05", "2026-06", "2026-07"]),
    ).toBe("2026-08");
  });

  it("maps audience to the matching Thai tariff customerSegment", () => {
    expect(customerSegmentForAudience("home")).toBe("residential");
    expect(customerSegmentForAudience("shop")).toBe("small_business");
    expect(customerSegmentForAudience("business")).toBe("medium_business");
  });
});
