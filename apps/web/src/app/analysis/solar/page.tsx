import {
  getSolarAssumptionDraft,
  hasExplicitSolarAssumptions,
  type SolarSearchParams,
} from "@/lib/solar-assumptions";
import { SolarApiRuntimePanel } from "./solar-api-runtime-panel";
import { SolarPageShell } from "./solar-page-parts";

export default async function SolarOverviewPage({
  searchParams,
}: {
  searchParams?: Promise<SolarSearchParams>;
}) {
  const params = (await searchParams) ?? {};
  const { settings } = getSolarAssumptionDraft(params);

  return (
    <SolarPageShell active="overview">
      <SolarApiRuntimePanel
        settings={settings}
        preferInitialSettings={hasExplicitSolarAssumptions(params)}
      />
    </SolarPageShell>
  );
}
