import { ClipboardList, FileUp, Gauge, PlugZap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-layout";
import { SmartHome3DVisualizer } from "@/components/smart-home-3d-visualizer";
import { LoadDataStatusBanner } from "./load-data-status-banner";

const methods = [
  {
    label: "กรอกข้อมูลจากบิล",
    href: "/analysis/load-data/bills",
    icon: ClipboardList,
    description:
      "กรอกหน่วยไฟและค่าไฟย้อนหลังเพื่อเห็นค่าเฉลี่ยรายเดือนและประเมินค่าไฟ TOU หรือ Solar เบื้องต้น",
    tag: "แนะนำสำหรับทุกคน",
    recommended: true,
  },
  {
    label: "สร้างจากเครื่องใช้ไฟฟ้า",
    href: "/analysis/load-data/appliances",
    icon: PlugZap,
    description:
      "ระบุกำลังไฟและช่วงเวลาเปิดปิดเครื่องใช้ไฟฟ้าเพื่อจำลองกราฟการใช้ไฟตลอด 24 ชั่วโมง",
    tag: "สำหรับดูพฤติกรรมใช้ไฟ",
    recommended: false,
  },
  {
    label: "นำเข้าข้อมูลมิเตอร์",
    href: "/analysis/load-data/import",
    icon: FileUp,
    description:
      "นำเข้าไฟล์ CSV หรือ XLSX ที่มีข้อมูลราย 15, 30 หรือ 60 นาทีจาก Smart Meter เพื่อความแม่นยำสูงสุด",
    tag: "ไฟล์ละเอียด 15-60 นาที",
    recommended: false,
  },
  {
    label: "ตรวจสอบ Load Profile",
    href: "/analysis/load-data/dashboard",
    icon: Gauge,
    description:
      "ดูภาพรวม Peak Load กำลังไฟเฉลี่ย คะแนนความน่าเชื่อถือ และแนวโน้มการใช้พลังงาน",
    tag: "สรุปภาพรวม",
    recommended: false,
  },
];

export function LoadDataHubHidden() {
  return (
    <main className="energy-workspace-bg min-h-screen">
      <section className="mx-auto w-full max-w-[90rem] px-4 py-8 md:px-6 lg:px-8 lg:py-10">
        <PageHeader
          eyebrow="ข้อมูลของฉัน · บันทึกในอุปกรณ์"
          title="เริ่มจากข้อมูลการใช้ไฟที่คุณมี"
          description="เลือกวิธีที่สะดวกที่สุด ระบบจะบันทึกข้อมูลไว้ในอุปกรณ์นี้โดยอัตโนมัติ เพื่อนำไปเปรียบเทียบค่าไฟ TOU และประเมิน Solar ในขั้นถัดไป"
        />

        <div className="mt-6">
          <LoadDataStatusBanner />
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {methods.map((method) => (
            <a
              key={method.href}
              href={method.href}
              className="block rounded-xl focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <Card
                className={`energy-panel h-full transition hover:-translate-y-0.5 hover:border-primary hover:shadow-float ${
                  method.recommended
                    ? "energy-panel-load border-primary/50"
                    : "energy-panel-neutral"
                }`}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <method.icon
                      aria-hidden="true"
                      className="h-6 w-6 text-primary"
                    />
                    {method.recommended ? (
                      <Badge variant="outline">แนะนำ</Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-[11px] text-muted-foreground"
                      >
                        {method.tag}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="pt-2 text-lg">{method.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {method.description}
                  </p>
                </CardContent>
              </Card>
            </a>
          ))}
        </div>

        <div className="energy-panel-neutral mt-6 rounded-xl border p-4 text-sm text-muted-foreground shadow-panel">
          <strong className="text-foreground">ยังไม่มีบิลค่าไฟ?</strong>{" "}
          สามารถเริ่มสร้างรูปแบบการใช้ไฟจากรายการเครื่องใช้ไฟฟ้าก่อนได้
          ระบบจะระบุชัดเจนว่าเป็นผลประมาณการ
          และคุณสามารถเพิ่มข้อมูลจากบิลภายหลังเพื่อเพิ่มความน่าเชื่อถือ
        </div>
      </section>

      <section
        className="overflow-x-clip border-t border-border/60 py-10 md:py-12"
        aria-label="แบบจำลองบ้าน 3 มิติ"
      >
        <SmartHome3DVisualizer />
      </section>
    </main>
  );
}
