export const navNextTargetChangedEvent =
  "thai-energy-planner:nav-next-target-changed";

export type NavItemKey = "home" | "appliances" | "tou" | "solar" | "reports";

export type NavNextTarget = "tou" | "solar" | "reports";

export type NavReadiness = {
  hasLoadProfile: boolean;
  hasScenarioReport: boolean;
  hasSolarAnalysis: boolean;
  hasAnyReport: boolean;
};

export const EMPTY_NAV_READINESS: NavReadiness = {
  hasLoadProfile: false,
  hasScenarioReport: false,
  hasSolarAnalysis: false,
  hasAnyReport: false,
};

export const NAV_NEXT_TARGETS: Record<
  NavNextTarget,
  { label: string; href: string; ctaLabel: string }
> = {
  tou: {
    label: "เปรียบเทียบ TOU",
    href: "/analysis/scenarios",
    ctaLabel: "วิเคราะห์ค่าไฟและ TOU ต่อ",
  },
  solar: {
    label: "ประเมิน Solar",
    href: "/analysis/solar/config",
    ctaLabel: "บันทึกและไปประเมิน Solar ต่อ",
  },
  reports: {
    label: "รายงาน",
    href: "/analysis/reports",
    ctaLabel: "บันทึกและไปดูรายงานต่อ",
  },
};

export function parseNavNextTarget(
  value: string | null | undefined,
): NavNextTarget | null {
  if (value === "tou" || value === "solar" || value === "reports") {
    return value;
  }
  return null;
}

export function buildApplianceRedirectHref(target: NavNextTarget): string {
  return `/analysis/load-data/appliances?next=${target}&locked=1`;
}

export function getNavItemReadinessState(input: {
  key: NavItemKey;
  requiresLoadProfile?: boolean;
  readinessLoaded: boolean;
  readiness: NavReadiness;
}): { locked: boolean; completed: boolean } {
  const locked = Boolean(
    input.readinessLoaded &&
      input.requiresLoadProfile &&
      !input.readiness.hasLoadProfile,
  );

  if (!input.readinessLoaded) {
    return { locked: false, completed: false };
  }

  let completed = false;
  switch (input.key) {
    case "appliances":
      completed = input.readiness.hasLoadProfile;
      break;
    case "tou":
      completed = input.readiness.hasScenarioReport;
      break;
    case "solar":
      completed = input.readiness.hasSolarAnalysis;
      break;
    case "reports":
      completed = input.readiness.hasAnyReport;
      break;
    case "home":
    default:
      completed = false;
      break;
  }

  return { locked, completed };
}

export function announceNavNextTargetChanged(target: NavNextTarget | null) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<NavNextTarget | null>(navNextTargetChangedEvent, {
      detail: target,
    }),
  );
}
