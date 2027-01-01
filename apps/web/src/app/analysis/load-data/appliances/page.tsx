import { ApplianceLoadBuilder } from "@/components/appliance-load-builder";
import { PageHeader } from "@/components/ui/page-layout";

export default function AppliancesPage() {
  return (
    <main className="energy-workspace-bg min-h-screen">
      <section className="mx-auto w-full max-w-[90rem] px-4 py-6 md:px-6 lg:px-8 lg:py-9">
        <PageHeader
          eyebrow="ขั้นที่ 1 · ใส่โหลดเครื่องใช้ไฟฟ้า"
          title="เลือกเครื่องใช้ไฟฟ้าในบ้านของคุณ"
          description="เลือกชุดบ้านใกล้เคียง หรือกดเพิ่มเครื่องใช้ไฟฟ้าด้านล่าง ระบบจะวางอุปกรณ์ลงในบ้าน 3 มิติและคำนวณโหลด 24 ชั่วโมงให้ทันที"
        />
        <div className="mt-6">
          <ApplianceLoadBuilder
            initialAppliances={[]}
            startDate="2026-07-01"
            endDate="2026-07-31"
          />
        </div>
      </section>
    </main>
  );
}
