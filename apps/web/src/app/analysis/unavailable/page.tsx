import Link from "next/link";

const labels = {
  battery: "Battery",
  cloudWorkspaces: "พื้นที่ทำงานบนบัญชี",
  ecosystem: "ระบบพลังงานรวม",
  ev: "EV",
  solar_detail: "รายละเอียด Solar",
  scenario_detail: "การเปรียบเทียบแผน",
} as const;

export default async function ModuleUnavailablePage({
  searchParams,
}: {
  searchParams: Promise<{ module?: string }>;
}) {
  const { module } = await searchParams;
  const label = labels[module as keyof typeof labels] ?? "หน้านี้";
  return (
    <main className="min-h-screen bg-background">
      <section className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-24 text-center md:px-6">
        <p className="text-sm font-medium text-primary">อยู่นอกขอบเขตรุ่นนี้</p>
        <h1 className="mt-3 text-3xl font-semibold">ยังไม่เปิดใช้ {label}</h1>
        <p className="mt-4 max-w-xl leading-7 text-muted-foreground">
          KIDNGAI รุ่นนี้เน้นคิดค่าไฟ เปรียบเทียบ TOU ประเมินโซลาร์
          และจัดทำรายงาน จึงยังไม่เปิดโมดูลนี้หรือแสดงผลประมาณการของโมดูลนี้
        </p>
        <Link
          className="mt-8 inline-flex rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground"
          href="/analysis/load-data"
        >
          กลับไปเริ่มวิเคราะห์ค่าไฟ
        </Link>
      </section>
    </main>
  );
}
