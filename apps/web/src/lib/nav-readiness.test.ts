import { describe, expect, it } from "vitest";
import {
  buildApplianceRedirectHref,
  EMPTY_NAV_READINESS,
  getNavItemReadinessState,
  NAV_NEXT_TARGETS,
  parseNavNextTarget,
} from "./nav-readiness";

describe("nav-readiness", () => {
  it("parses valid next targets and rejects invalid values", () => {
    expect(parseNavNextTarget("tou")).toBe("tou");
    expect(parseNavNextTarget("solar")).toBe("solar");
    expect(parseNavNextTarget("reports")).toBe("reports");
    expect(parseNavNextTarget("bills")).toBeNull();
    expect(parseNavNextTarget("")).toBeNull();
    expect(parseNavNextTarget(null)).toBeNull();
    expect(parseNavNextTarget(undefined)).toBeNull();
  });

  it("builds redirect hrefs preserving next target and locked flag", () => {
    expect(buildApplianceRedirectHref("tou")).toBe(
      "/analysis/load-data/appliances?next=tou&locked=1",
    );
    expect(buildApplianceRedirectHref("solar")).toBe(
      "/analysis/load-data/appliances?next=solar&locked=1",
    );
    expect(buildApplianceRedirectHref("reports")).toBe(
      "/analysis/load-data/appliances?next=reports&locked=1",
    );
    expect(NAV_NEXT_TARGETS.solar.href).toBe("/analysis/solar/config");
  });

  it("keeps all nav items unlocked and incomplete before hydration", () => {
    expect(
      getNavItemReadinessState({
        key: "tou",
        requiresLoadProfile: true,
        readinessLoaded: false,
        readiness: EMPTY_NAV_READINESS,
      }),
    ).toEqual({ locked: false, completed: false });

    expect(
      getNavItemReadinessState({
        key: "appliances",
        readinessLoaded: false,
        readiness: {
          hasLoadProfile: true,
          hasScenarioReport: true,
          hasSolarAnalysis: true,
          hasAnyReport: true,
        },
      }),
    ).toEqual({ locked: false, completed: false });
  });

  it("soft-locks downstream items after hydration when load profile is missing", () => {
    expect(
      getNavItemReadinessState({
        key: "appliances",
        readinessLoaded: true,
        readiness: EMPTY_NAV_READINESS,
      }),
    ).toEqual({ locked: false, completed: false });

    for (const key of ["tou", "solar", "reports"] as const) {
      expect(
        getNavItemReadinessState({
          key,
          requiresLoadProfile: true,
          readinessLoaded: true,
          readiness: EMPTY_NAV_READINESS,
        }),
      ).toEqual({ locked: true, completed: false });
    }
  });

  it("unlocks and reports completion per item once load profile and analyses exist", () => {
    const readiness = {
      hasLoadProfile: true,
      hasScenarioReport: true,
      hasSolarAnalysis: false,
      hasAnyReport: true,
    };

    expect(
      getNavItemReadinessState({
        key: "home",
        readinessLoaded: true,
        readiness,
      }),
    ).toEqual({ locked: false, completed: false });

    expect(
      getNavItemReadinessState({
        key: "appliances",
        readinessLoaded: true,
        readiness,
      }),
    ).toEqual({ locked: false, completed: true });

    expect(
      getNavItemReadinessState({
        key: "tou",
        requiresLoadProfile: true,
        readinessLoaded: true,
        readiness,
      }),
    ).toEqual({ locked: false, completed: true });

    expect(
      getNavItemReadinessState({
        key: "solar",
        requiresLoadProfile: true,
        readinessLoaded: true,
        readiness,
      }),
    ).toEqual({ locked: false, completed: false });

    expect(
      getNavItemReadinessState({
        key: "reports",
        requiresLoadProfile: true,
        readinessLoaded: true,
        readiness,
      }),
    ).toEqual({ locked: false, completed: true });
  });
});
