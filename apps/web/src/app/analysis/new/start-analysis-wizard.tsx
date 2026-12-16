"use client";

import {
  ArrowRight,
  BatteryCharging,
  Building2,
  CarFront,
  FileSpreadsheet,
  FileUp,
  Gauge,
  Home,
  PlayCircle,
  PlugZap,
  ReceiptText,
  Store,
  SunMedium,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { HeroBackgroundVideo } from "@/components/hero-background-video";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  buildAnalysisStartHref,
  type AnalysisAudience,
  type AnalysisSource,
} from "@/lib/analysis-start";
import {
  billReportStorageKey,
  billWorkspaceStorageKey,
  type StoredBillWorkspace,
} from "@/lib/local-analysis-snapshot";
import {
  analysisGoalCopy,
  getAnalysisGoalGuidance,
  readAnalysisGoal,
  saveAnalysisGoal,
  type AnalysisGoal,
} from "@/lib/analysis-preferences";
import {
  isProductFeatureEnabled,
  type ProductFeature,
} from "@/lib/product-config";

const userTypes: Array<{
  value: AnalysisAudience;
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    value: "home",
    title: "บ้านพักอาศัย",
    description:
      "เหมาะกับเจ้าของบ้านที่อยากรู้ว่าค่าไฟสูงเพราะอะไร และ Solar คุ้มไหม",
    icon: Home,
  },
  {
    value: "shop",
    title: "ร้านค้า",
    description:
      "เหมาะกับร้านที่เปิดกลางวัน มีแอร์ ตู้แช่ หรือโหลดค่อนข้างสม่ำเสมอ",
    icon: Store,
  },
  {
    value: "business",
    title: "ธุรกิจขนาดเล็ก",
    description:
      "เหมาะกับออฟฟิศ โกดัง หรือกิจการที่อยากเทียบ Normal, TOU และ Solar",
    icon: Building2,
  },
];

const goals: Array<{ value: AnalysisGoal; icon: LucideIcon }> = [
  { value: "save", icon: Zap },
  { value: "tou", icon: Gauge },
  { value: "solar", icon: SunMedium },
  { value: "understand", icon: PlugZap },
];

const dataOptions: Array<{
  value: AnalysisSource;
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  badge: string;
}> = [
  {
    value: "interval",
    title: "มีไฟล์โหลด CSV/XLSX",
    description:
      "ใช้ข้อมูลละเอียดระดับเวลา เพื่อเทียบ TOU และ Solar ได้แม่นขึ้น",
    href: "/analysis/load-data/import",
    icon: FileUp,
    badge: "ถ้ามีไฟล์",
  },
  {
    value: "appliances",
    title: "สร้างจากเครื่องใช้ไฟฟ้า",
    description:
      "กรอกจำนวนเครื่อง กำลังไฟ และเวลาเปิดใช้งาน เพื่อให้ระบบคำนวณโหลดก่อนวิเคราะห์",
    href: "/analysis/load-data/appliances",
    icon: PlugZap,
    badge: "แนะนำ",
  },
];

const nextJourneys: Array<{
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  feature?: ProductFeature;
}> = [
  {
    title: "ดูภาพรวมโหลด",
    description: "สรุป kWh, peak, load factor และช่วงเวลาที่ใช้ไฟเยอะ",
    href: "/analysis/load-data/dashboard",
    icon: Gauge,
  },
  {
    title: "เทียบ Normal / TOU",
    description: "ดูว่าควรเปลี่ยนรูปแบบมิเตอร์หรือปรับเวลาใช้ไฟหรือไม่",
    href: "/analysis/scenarios",
    icon: Zap,
  },
  {
    title: "ลอง Solar",
    description: "ประเมินขนาดระบบ เงินลงทุน คืนทุน และผลประหยัดต่อปี",
    href: "/analysis/solar",
    icon: SunMedium,
  },
  {
    title: "ลอง Battery",
    description: "ดูว่าควรติดหรือไม่ ขนาด งบ ระยะสำรอง และความคุ้มค่า",
    href: "/analysis/battery",
    icon: BatteryCharging,
    feature: "battery",
  },
  {
    title: "วางแผนชาร์จ EV",
    description:
      "เทียบ Normal, TOU, Smart Charging, Solar และกำลังเครื่องชาร์จ",
    href: "/analysis/ev",
    icon: CarFront,
    feature: "ev",
  },
];

export function StartAnalysisWizard({ fresh = false }: { fresh?: boolean }) {
  const [audience, setAudience] = useState<AnalysisAudience>("home");
  const [goal, setGoal] = useState<AnalysisGoal>("save");
  useEffect(() => {
    const storedGoal = readAnalysisGoal();
    if (storedGoal) setGoal(storedGoal);
  }, []);
  const importHref = useMemo(
    () =>
      buildAnalysisStartHref(
        "/analysis/load-data/import",
        audience,
        "interval",
      ),
    [audience],
  );
  const appliancesHref = useMemo(
    () =>
      buildAnalysisStartHref(
        "/analysis/load-data/appliances",
        audience,
        "appliances",
      ),
    [audience],
  );
  const goalPrimaryHref = appliancesHref;
  const billHref = useMemo(
    () =>
      buildAnalysisStartHref("/analysis/load-data/bills", audience, "bills"),
    [audience],
  );

  function chooseGoal(value: AnalysisGoal) {
    setGoal(value);
    saveAnalysisGoal(value);
  }

  function startDemoWorkspace() {
    const payload: StoredBillWorkspace = {
      audience,
      mode: "sample",
      rows: buildDemoBillRows(audience),
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(
      billWorkspaceStorageKey,
      JSON.stringify(payload),
    );
    window.localStorage.removeItem(billReportStorageKey);
    window.location.href = "/analysis/load-data/dashboard";
  }

  return (
    <>
      {fresh ? (
        <div
          className="mx-auto mt-4 w-[calc(100%-2rem)] max-w-[1380px] rounded-2xl border border-[#3FB5A5]/40 bg-[#3FB5A5]/10 p-4 text-sm font-medium text-emerald-800 dark:text-[#7CE5D7] md:w-[calc(100%-2rem)]"
          role="status"
        >
          เริ่มการวิเคราะห์ใหม่แล้ว ข้อมูลการวิเคราะห์เดิมถูกล้างเรียบร้อย
          โดยธีมและการตั้งค่า UI ยังอยู่
        </div>
      ) : null}
      <section className="mx-auto w-full max-w-[1380px] px-3 pt-3 sm:px-4">
        <div className="grid items-stretch gap-3 lg:grid-cols-[0.48fr_0.52fr]">
          {/* Left Matte Charcoal Panel */}
          <div className="flex flex-col justify-between gap-6 rounded-[24px] border border-border bg-card p-6 sm:p-9 lg:p-10 dark:border-white/[0.08] dark:bg-[#252C2E]">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Badge>เริ่มวิเคราะห์</Badge>
                <Badge variant="outline">ใช้เวลาประมาณ 5–10 นาที</Badge>
              </div>
              <h1 className="max-w-xl text-3xl font-semibold leading-[1.2] tracking-tight text-foreground sm:text-4xl">
                เริ่มวิเคราะห์ค่าไฟแบบไม่ต้องรู้เทคนิคก่อน
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                บอกเป้าหมายและข้อมูลที่มี ระบบจะพาไปทีละขั้น
                เพื่อให้คุณเห็นคำแนะนำเรื่องค่าไฟ TOU หรือ Solar
                จากข้อมูลจริงของคุณ
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <a
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#F17837] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#FF8847] focus:outline-none focus:ring-2 focus:ring-ring"
                href={goalPrimaryHref}
              >
                {analysisGoalCopy[goal].nextStep}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </a>
              <a
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-muted/60 px-4 text-sm font-medium text-foreground transition hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring dark:border-white/15 dark:bg-white/[0.07] dark:text-white dark:hover:bg-white/[0.12]"
                href={importHref}
              >
                อัปโหลดไฟล์โหลด
                <FileSpreadsheet aria-hidden="true" className="h-4 w-4" />
              </a>
              <button
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-muted/60 px-4 text-sm font-medium text-foreground transition hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring dark:border-white/15 dark:bg-white/[0.07] dark:text-white dark:hover:bg-white/[0.12]"
                onClick={startDemoWorkspace}
                type="button"
              >
                ดู Dashboard จากบิลตัวอย่าง
                <PlayCircle aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right Luminous Solar Footage + Floating Frosted Selection Status */}
          <div className="relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded-[24px] border border-border bg-[#141A1C] p-5 sm:p-7 lg:min-h-[460px] dark:border-white/[0.08]">
            <HeroBackgroundVideo />
            <div className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-t from-[#141A1C]/90 via-[#141A1C]/30 to-[#141A1C]/15" />

            <Card className="relative z-10 border-white/20 bg-[#182022]/80 text-white shadow-[0_16px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl dark:bg-[#182022]/80">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-white">สถานะที่เลือกตอนนี้</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2.5 sm:grid-cols-2">
                <StatusRow
                  label="เป้าหมาย"
                  value={analysisGoalCopy[goal].label}
                />
                <StatusRow
                  label="ประเภทผู้ใช้"
                  value={
                    userTypes.find((item) => item.value === audience)?.title ??
                    "บ้านพักอาศัย"
                  }
                />
                <StatusRow
                  label="คำแนะนำแรก"
                  value={getAnalysisGoalGuidance(goal).focus}
                />
                <StatusRow
                  label="การส่งต่อข้อมูล"
                  value="ใช้ค่าเริ่มต้นและคำอธิบายตามประเภทที่เลือกอัตโนมัติ"
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-6 w-full max-w-[1380px] px-3 sm:px-4">
        <div className="rounded-[24px] border border-border bg-card p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#252C2E]">
          <div className="mb-5">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-primary">
              <span>01</span>
              <span>ขั้นที่ 1</span>
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              เป้าหมายของคุณคืออะไร
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              เลือกเพียงข้อเดียวเพื่อให้ระบบจัดลำดับข้อมูลและคำแนะนำที่จำเป็น
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {goals.map((item) => {
              const selected = item.value === goal;
              const copy = analysisGoalCopy[item.value];
              return (
                <button
                  key={item.value}
                  aria-pressed={selected}
                  className={`rounded-2xl text-left transition focus:outline-none focus:ring-2 focus:ring-ring ${selected ? "ring-2 ring-[#F17837]" : ""}`}
                  onClick={() => chooseGoal(item.value)}
                  type="button"
                >
                  <Card
                    className={`h-full transition ${selected ? "border-[#F17837] bg-[#F17837]/[0.07] dark:bg-[#F17837]/[0.1]" : "hover:border-primary/60 dark:bg-[#1D2426]"}`}
                  >
                    <CardContent className="flex h-full flex-col gap-3 p-5">
                      <item.icon
                        aria-hidden="true"
                        className="h-5 w-5 text-primary"
                      />
                      <div>
                        <h3 className="font-semibold">{copy.label}</h3>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {copy.description}
                        </p>
                        <p className="mt-3 border-t border-border/70 pt-3 text-xs leading-5 text-foreground dark:border-white/10">
                          ระบบจะเน้น:{" "}
                          {getAnalysisGoalGuidance(item.value).focus}
                        </p>
                      </div>
                      {selected ? (
                        <Badge variant="default" className="w-fit">
                          เลือกอยู่
                        </Badge>
                      ) : null}
                    </CardContent>
                  </Card>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-4 w-full max-w-[1380px] px-3 sm:px-4">
        <div className="rounded-[24px] border border-border bg-card p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#252C2E]">
          <div className="mb-5">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-primary">
              <span>02</span>
              <span>ขั้นที่ 2</span>
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              เลือกประเภทอาคารหรือผู้ใช้
            </h2>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {userTypes.map((item) => {
              const selected = item.value === audience;
              return (
                <button
                  key={item.value}
                  aria-pressed={selected}
                  className={`rounded-2xl text-left transition focus:outline-none focus:ring-2 focus:ring-ring ${
                    selected ? "ring-2 ring-[#F17837]" : ""
                  }`}
                  onClick={() => setAudience(item.value)}
                  type="button"
                >
                  <Card
                    className={`h-full transition ${selected ? "border-[#F17837] bg-[#F17837]/[0.07] dark:bg-[#F17837]/[0.1]" : "hover:border-primary/60 dark:bg-[#1D2426]"}`}
                  >
                    <CardContent className="flex h-full flex-col gap-3 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground dark:bg-white/[0.08]">
                          <item.icon aria-hidden="true" className="h-5 w-5" />
                        </div>
                        {selected ? (
                          <Badge variant="default">เลือกอยู่</Badge>
                        ) : null}
                      </div>
                      <div>
                        <h3 className="font-semibold">{item.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-4 w-full max-w-[1380px] px-3 sm:px-4">
        <div className="rounded-[24px] border border-border bg-card p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#252C2E]">
          <div className="mb-5">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-primary">
              <span>03</span>
              <span>ขั้นที่ 3</span>
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              สร้างรูปแบบการใช้ไฟ
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              เลือกสร้างจากเครื่องใช้ไฟฟ้า หรือใช้ไฟล์โหลดที่มีอยู่
              ทั้งสองทางจะได้ Load Profile ก่อนเพิ่มบิล
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {dataOptions.map((item) => (
              <a
                key={item.value}
                href={buildAnalysisStartHref(item.href, audience, item.value)}
                className="block rounded-2xl focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <Card className="h-full transition hover:border-[#F17837] dark:bg-[#1D2426]">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F17837]/15 text-[#F17837]">
                        <item.icon aria-hidden="true" className="h-5 w-5" />
                      </div>
                      <Badge
                        variant={
                          item.value === "appliances" ? "default" : "outline"
                        }
                      >
                        {item.badge}
                      </Badge>
                    </div>
                    <CardTitle>{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="min-h-14 text-sm leading-6 text-muted-foreground">
                      {item.description}
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2.5 rounded-xl border border-border bg-muted/60 p-1.5 pr-4 text-xs font-semibold text-foreground dark:border-white/12 dark:bg-white/[0.06]">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#F17837] text-white">
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </span>
                      ไปหน้านี้
                    </div>
                  </CardContent>
                </Card>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-4 w-full max-w-[1380px] px-3 sm:px-4">
        <div className="rounded-[24px] border border-border bg-card p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#252C2E]">
          <div className="mb-5">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-primary">
              <span>04</span>
              <span>ขั้นที่ 4 · แนะนำ</span>
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              เพิ่มบิลเพื่อปรับความแม่นยำ
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              บิลไม่ได้ใช้สร้างช่วงเวลาโหลด
              แต่ช่วยปรับปริมาณพลังงานและค่าใช้จ่ายรายเดือนให้ใกล้ข้อมูลจริง
              คุณข้ามแล้วกลับมาเพิ่มภายหลังได้
            </p>
          </div>
          <a
            href={billHref}
            className="block rounded-2xl focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <Card className="transition hover:-translate-y-0.5 hover:border-[#F17837]/70 dark:bg-[#1D2426]">
              <CardContent className="flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between md:p-7">
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F17837]/15 text-[#F17837]">
                    <ReceiptText aria-hidden="true" className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="font-semibold">เพิ่มข้อมูลบิลค่าไฟ</h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      ใช้บิลย้อนหลังอย่างน้อย 1 เดือน และแนะนำ 6–12
                      เดือนเพื่อเห็นฤดูกาล
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-2.5 rounded-xl border border-border bg-muted/60 p-1.5 pr-4 text-xs font-semibold text-foreground dark:border-white/12 dark:bg-white/[0.06]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F17837] text-white">
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </span>
                  เพิ่มบิลหลังมี Load Profile
                </span>
              </CardContent>
            </Card>
          </a>
        </div>
      </section>

      <section className="mx-auto mt-4 w-full max-w-[1380px] px-3 pb-8 sm:px-4">
        <div className="rounded-[24px] border border-border bg-card p-6 sm:p-8 dark:border-white/[0.08] dark:bg-[#252C2E]">
          <div className="mb-5">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-primary">
              <span>05</span>
              <span>ขั้นที่ 5</span>
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              วิเคราะห์ตามเป้าหมายที่เลือก
            </h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {nextJourneys
              .filter(
                (item) =>
                  !item.feature || isProductFeatureEnabled(item.feature),
              )
              .map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="block rounded-2xl focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <Card className="h-full transition hover:border-[#F17837] dark:bg-[#1D2426]">
                    <CardContent className="flex h-full flex-col gap-3 p-5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground dark:bg-white/[0.08]">
                        <item.icon aria-hidden="true" className="h-5 w-5" />
                      </div>
                      <div className="flex flex-1 flex-col">
                        <h3 className="font-semibold">{item.title}</h3>
                        <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">
                          {item.description}
                        </p>
                        <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-primary">
                          เปิดดู
                          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </a>
              ))}
          </div>
        </div>
      </section>
    </>
  );
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/15 bg-white/[0.07] p-3.5">
      <p className="text-[11px] font-medium text-white/65">{label}</p>
      <p className="mt-1 text-sm font-medium leading-5 text-white">{value}</p>
    </div>
  );
}

function buildDemoBillRows(
  audience: AnalysisAudience,
): StoredBillWorkspace["rows"] {
  const profile = {
    home: { baseKwh: 420, baseCost: 1810, stepKwh: 38, stepCost: 170 },
    shop: { baseKwh: 980, baseCost: 4550, stepKwh: 72, stepCost: 335 },
    business: { baseKwh: 1480, baseCost: 7020, stepKwh: 95, stepCost: 460 },
  }[audience];

  return ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"].map(
    (month, index) => ({
      id: `demo-${audience}-${month}`,
      month,
      energyKwh: String(
        profile.baseKwh +
          index * profile.stepKwh +
          (index === 3 ? profile.stepKwh : 0),
      ),
      totalCostThb: String(
        profile.baseCost +
          index * profile.stepCost +
          (index === 3 ? profile.stepCost : 0),
      ),
      authority: "PEA",
      meterMode: audience === "home" ? "normal" : "tou",
    }),
  );
}
