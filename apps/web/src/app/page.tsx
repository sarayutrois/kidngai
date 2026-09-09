import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Leaf,
  Lock,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { HeroBackgroundVideo } from "@/components/hero-background-video";
import { WorkflowSteps } from "@/components/workflow-steps";
import { HomeSummaryCards } from "@/components/home-summary-cards";
import { PageContainer } from "@/components/app-shell";
import { productConfig } from "@/lib/product-config";

export default function Home() {
  return (
    <div className="space-y-10 py-6 md:py-8 lg:py-10">
      <PageContainer>
        {/* Hero Banner Section */}
        <section
          aria-labelledby="hero-title"
          className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card to-amber-50/40 p-6 shadow-sm md:p-10 lg:p-12 dark:to-amber-950/20"
        >
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            {/* Hero Left Content */}
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-primary/10 text-primary border-primary/25 font-bold">
                  <Zap className="mr-1 h-3.5 w-3.5 fill-primary" />
                  {productConfig.name} · {productConfig.thaiName}
                </Badge>
                <Badge variant="outline" className="text-muted-foreground">
                  สำหรับทุกวัยและผู้สูงอายุ
                </Badge>
              </div>

              <h1
                id="hero-title"
                className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl leading-[1.15]"
              >
                วางแผนค่าไฟให้เข้าใจง่าย
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-muted-foreground leading-relaxed">
                เริ่มจากข้อมูลค่าไฟ แล้วเปรียบเทียบทางเลือกที่เหมาะกับคุณ
                ช่วยให้มองเห็นภาพรวมการใช้ไฟ ความคุ้มค่าของมิเตอร์ TOU
                และการติดโซลาร์เซลล์ได้อย่างชัดเจน
              </p>

              <p className="text-sm font-semibold text-primary">
                {productConfig.tagline}
              </p>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                <Link
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-base font-bold text-primary-foreground shadow-md shadow-primary/25 transition hover:-translate-y-0.5 hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary"
                  href="/analysis/new"
                >
                  เริ่มวิเคราะห์ค่าไฟ
                  <ArrowRight aria-hidden="true" className="h-5 w-5" />
                </Link>
                <Link
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-background px-5 text-base font-semibold text-foreground transition hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary"
                  href="#steps"
                >
                  ดู 3 ขั้นตอนการทำงาน
                </Link>
              </div>

              <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  เริ่มได้ทันที ไม่ต้องมี Smart Meter
                </span>
                <span className="flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-primary" />
                  บันทึกในเครื่อง ไม่ต้องสร้างบัญชี
                </span>
              </div>
            </div>

            {/* Hero Right Media / Visual Card */}
            <div className="relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:h-80 w-full overflow-hidden rounded-2xl border border-border/80 bg-slate-950 text-white shadow-md">
              <HeroBackgroundVideo />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />

              <div className="absolute inset-x-0 bottom-0 p-5 space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                  <Sparkles className="h-3 w-3 text-amber-300" />
                  บ้านที่ใช้พลังงานอย่างฉลาด
                </span>
                <p className="text-base sm:text-lg font-bold text-white drop-shadow">
                  คือบ้านที่น่าอยู่และประหยัดกว่า
                </p>
                <p className="text-xs text-white/80">
                  ประเมินระบบ On-grid และคำนวณระยะเวลาคืนทุนเบื้องต้น
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Step Process Flow Section */}
        <section id="steps" aria-labelledby="steps-title" className="mt-12">
          <div className="mb-6">
            <h2
              id="steps-title"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              3 ขั้นตอนวางแผนพลังงาน
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              ทำตามลำดับเพื่อความแม่นยำ หรือเลือกทำเฉพาะส่วนที่คุณต้องการ
            </p>
          </div>

          <WorkflowSteps />
        </section>

        {/* Summary Cards Section (Cards + Real/Sample detection) */}
        <HomeSummaryCards />

        {/* Bottom Trust & Privacy Banner */}
        <section
          aria-label="ความปลอดภัยและความเป็นส่วนตัว"
          className="mt-12 rounded-2xl border border-success/30 bg-success/5 p-4 sm:p-5 shadow-sm"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-success text-white shadow-sm">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="font-bold text-foreground text-sm">
                  ข้อมูลของคุณจะถูกใช้เพื่อการคำนวณเท่านั้น
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  ระบบเก็บข้อมูลในอุปกรณ์ของคุณ (Local Storage)
                  และคำนวณผ่านระบบความปลอดภัย
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-success shrink-0 pl-12 sm:pl-0">
              <Leaf className="h-4 w-4" />
              <span>เราให้ความสำคัญกับความเป็นส่วนตัวของคุณ</span>
            </div>
          </div>
        </section>
      </PageContainer>
    </div>
  );
}
