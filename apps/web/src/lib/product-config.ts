export const productConfig = {
  name: "KIDNGAI",
  thaiName: "คิดง่าย",
  tagline: "คิดค่าไฟ · วางแผน TOU · ประเมินโซลาร์",
} as const;

export type ProductFeature = "cloudWorkspaces" | "battery" | "ev" | "ecosystem";

// Keep the legacy switch in one place so navigation and route guards cannot
// drift apart. KIDNGAI production keeps this false for the MVP.
const experimentalModulesEnabled =
  process.env.NEXT_PUBLIC_ENABLE_EXPERIMENTAL_MODULES === "true";

export const productFeatures: Readonly<Record<ProductFeature, boolean>> = {
  cloudWorkspaces: false,
  battery: experimentalModulesEnabled,
  ev: experimentalModulesEnabled,
  ecosystem: experimentalModulesEnabled,
};

export function isProductFeatureEnabled(feature: ProductFeature) {
  return productFeatures[feature];
}

export function disabledAnalysisModule(pathname: string) {
  const match = pathname.match(/^\/analysis\/(battery|ev|ecosystem)(?:\/|$)/);
  if (!match) return null;
  const moduleName = match[1] as "battery" | "ev" | "ecosystem";
  return productFeatures[moduleName] ? null : moduleName;
}

export function isProductReportModuleEnabled(moduleName: string) {
  if (moduleName === "scenario" || moduleName === "solar") return true;
  if (
    moduleName === "battery" ||
    moduleName === "ev" ||
    moduleName === "ecosystem"
  ) {
    return productFeatures[moduleName];
  }
  return false;
}
