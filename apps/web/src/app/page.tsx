import { ShieldCheck } from "lucide-react";
import { BioForgeHomeHero } from "@/components/bioforge-home-hero";
import { SmartHome3DVisualizer } from "@/components/smart-home-3d-visualizer";
import { HomeBentoShowcase } from "@/components/home-bento-showcase";
import { HomeSummaryCards } from "@/components/home-summary-cards";
import { PageContainer } from "@/components/app-shell";

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const fresh = (await searchParams)?.fresh === "1";

  return (
    <main className="overflow-x-clip pb-16">
      {/* 1. Unified Split Hero + Start Flow (Left Goal/Audience Picker | Right Solar Energy HUD) */}
      <BioForgeHomeHero fresh={fresh} />

      {/* 2. Interactive 3D Smart Home Energy Flow Model */}
      <section className="pt-10 md:pt-14" aria-label="แบบจำลองบ้าน 3 มิติ">
        <SmartHome3DVisualizer />
      </section>

      <PageContainer>
        {/* 3. Focused Interactive Scenario Tabs + Step-by-Step Optimization Curve */}
        <HomeBentoShowcase />

        {/* 4. Personal Energy Summary Cards */}
        <HomeSummaryCards />

        {/* Quiet Editorial Privacy Footer */}
        <section
          aria-label="ความปลอดภัยและความเป็นส่วนตัว"
          className="mt-14 flex flex-col gap-2 border-t border-border pt-8 text-xs text-muted-foreground dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            <span>
              ข้อมูลของคุณเก็บไว้ในอุปกรณ์ (Local Storage) เพื่อการคำนวณเท่านั้น ไม่ต้องสร้างบัญชี
            </span>
          </div>
          <span>เริ่มได้ทันที ไม่ต้องมี Smart Meter</span>
        </section>
      </PageContainer>
    </main>
  );
}
