import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LocalAnalysisReportCards } from "./local-analysis-report-cards";
import { LocalReportCard } from "./local-report-card";
import { ReportReadinessPanel } from "./report-readiness-panel";
import { PageHeader } from "@/components/ui/page-layout";
import { AnalysisGoalBanner } from "@/components/analysis-goal-banner";

export default function AnalysisReportsPage() {
  return (
    <main className="energy-workspace-bg min-h-screen">
      <section className="mx-auto w-full max-w-[90rem] px-4 py-8 md:px-6 lg:px-8 lg:py-10">
        <PageHeader
          eyebrow="ผลลัพธ์ · รายงาน"
          title="รายงานผลวิเคราะห์"
          description="รวมรายงานที่สร้างจากบิลและผลวิเคราะห์ที่บันทึกไว้ หากยังไม่มีรายงาน ให้เริ่มจากเพิ่มบิลหรือวิเคราะห์ค่าไฟและ Solar ก่อน"
        />
        <AnalysisGoalBanner />
        <div className="mt-6">
          <ReportReadinessPanel />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <h2 className="text-xl font-semibold">รายงานที่บันทึกไว้</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              รายงานจะแสดงเฉพาะผลที่มีข้อมูลต้นทางและสมมติฐานย้อนหลังได้
            </p>
          </div>
          <div className="grid gap-4">
            <Card className="border-violet-500/35 bg-violet-500/[0.03] dark:border-violet-400/35 dark:bg-gradient-to-br dark:from-[#18162c]/95 dark:to-[#0c141f]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-violet-600 ring-1 ring-violet-400/35 dark:bg-violet-400/20 dark:text-violet-300">
                    <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                  </span>
                  รูปแบบรายงานที่ระบบรองรับ
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3">
                <div className="flex flex-wrap gap-2">
                  <Badge className="border-rose-500/35 bg-rose-500/12 text-rose-700 dark:border-rose-400/40 dark:bg-rose-400/15 dark:text-rose-300">
                    PDF
                  </Badge>
                  <Badge variant="success">CSV</Badge>
                  <Badge variant="information">Print</Badge>
                </div>
                <p className="text-sm leading-6 text-muted-foreground">
                  โปรแกรมรองรับการส่งออก PDF, CSV และการพิมพ์เมื่อมีรายงานที่บันทึกไว้แล้ว
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="mt-6 grid gap-4">
          <LocalReportCard />
          <LocalAnalysisReportCards />
        </div>
      </section>
    </main>
  );
}
