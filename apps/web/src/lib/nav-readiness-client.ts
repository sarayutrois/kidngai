import { readActiveProject } from "@/lib/active-project";
import {
  localAnalysisReportMatchesProject,
  readLocalAnalysisReports,
} from "@/lib/local-analysis-report";
import {
  localLoadProfileMatchesProject,
  readLocalLoadProfileSnapshot,
} from "@/lib/local-load-profile";
import { readStoredSolarAnalysis } from "@/lib/local-solar-analysis";
import { EMPTY_NAV_READINESS, type NavReadiness } from "@/lib/nav-readiness";
import { isProductReportModuleEnabled } from "@/lib/product-config";

export function readClientNavReadiness(): NavReadiness {
  if (typeof window === "undefined") {
    return { ...EMPTY_NAV_READINESS };
  }

  try {
    const projectId = readActiveProject(window.localStorage)?.id;
    const profile = readLocalLoadProfileSnapshot();
    const hasLoadProfile = Boolean(
      localLoadProfileMatchesProject(profile, projectId) &&
        profile?.canonicalProfile,
    );

    const reports = readLocalAnalysisReports().filter(
      (report) =>
        localAnalysisReportMatchesProject(report, projectId) &&
        isProductReportModuleEnabled(report.module),
    );
    const hasScenarioReport = reports.some(
      (report) => report.module === "scenario",
    );
    const hasAnyReport = reports.length > 0;

    const storedSolar = readStoredSolarAnalysis(window.localStorage, projectId);
    const hasSolarAnalysis =
      Boolean(storedSolar) || reports.some((report) => report.module === "solar");

    return {
      hasLoadProfile,
      hasScenarioReport,
      hasSolarAnalysis,
      hasAnyReport,
    };
  } catch {
    return { ...EMPTY_NAV_READINESS };
  }
}
