import {
  getSolarAssumptionDraft,
  hasExplicitSolarAssumptions,
  type SolarSearchParams,
} from "@/lib/solar-assumptions";
import { SolarControls, SolarPageShell } from "../solar-page-parts";

export default async function SolarConfigPage({
  searchParams,
}: {
  searchParams?: Promise<SolarSearchParams>;
}) {
  const params = (await searchParams) ?? {};
  const { settings, savedBillContext } = getSolarAssumptionDraft(params);

  return (
    <SolarPageShell active="config">
      <SolarControls
        settings={settings}
        action="/analysis/solar"
        preferInitialSettings={hasExplicitSolarAssumptions(params)}
        savedBillContext={savedBillContext}
        submitLabel="บันทึกตั้งค่าและไปประเมิน Solar"
        showSizingLink={false}
      />
    </SolarPageShell>
  );
}
