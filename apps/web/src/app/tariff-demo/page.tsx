import {
  Calculator,
  Clock3,
  Database,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import type {
  CalculationLineItem,
  TariffCalculationResult,
} from "@thai-energy-planner/tariff-engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getOfficialTariffDemo,
  type TariffDemoSearchParams,
} from "@/lib/tariff-demo";

export default async function TariffDemoPage({
  searchParams,
}: {
  searchParams?: Promise<TariffDemoSearchParams>;
}) {
  const params = (await searchParams) ?? {};
  const {
    authority,
    billDate,
    customerSegment,
    normalKwh,
    normalResult,
    touResult,
    warnings,
  } = getOfficialTariffDemo({
    ...params,
    customerSegment: "residential",
  });
  const tariffReady =
    normalResult.tariffStatus === "published" &&
    Boolean(getFtPeriod(normalResult, billDate));

  return (
    <main className="energy-workspace-bg min-h-screen">
      <section className="relative bg-card/75 backdrop-blur-md dark:bg-[#0e1622]/80">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-8 md:px-6 lg:py-10">
          <div className="flex flex-wrap gap-2">
            <Badge variant="information">อัตราค่าไฟ</Badge>
            <Badge variant="outline">ข้อมูลอัตราที่ใช้คำนวณ</Badge>
            <Badge variant={tariffReady ? "success" : "warning"}>
              {tariffReady ? "ตรวจสอบแล้ว" : "ข้อมูลอัตรายังไม่พร้อม"}
            </Badge>
          </div>
          <div className="max-w-3xl space-y-3">
            <h1 className="text-3xl font-semibold tracking-normal md:text-4xl">
              ตรวจสอบอัตราค่าไฟที่ใช้คำนวณ
            </h1>
            <p className="leading-7 text-muted-foreground">
              ตรวจสอบอัตราค่าไฟที่ใช้คำนวณ พร้อมแหล่งอ้างอิงอัตราค่าไฟฐานและค่า
              Ft แยกกันอย่างชัดเจน
            </p>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none h-px w-full bg-gradient-to-r from-cyan-400/50 via-emerald-400/35 to-orange-400/35"
        />
      </section>

      <section className="mx-auto grid w-full max-w-7xl gap-5 px-4 py-8 md:px-6 lg:grid-cols-[360px_1fr] lg:py-10">
        <Card className="border-cyan-500/30 dark:border-cyan-400/28">
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-600 ring-1 ring-cyan-400/35 dark:bg-cyan-400/15 dark:text-cyan-300">
                <Calculator aria-hidden="true" className="h-4 w-4" />
              </span>
              ข้อมูลสำหรับคำนวณค่าไฟ
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4" method="get">
              <label className="grid gap-2 text-sm font-medium">
                การไฟฟ้า
                <select
                  className="h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground dark:border-cyan-400/20 dark:bg-[#0d1623]"
                  defaultValue={authority}
                  name="authority"
                >
                  <option value="PEA">PEA</option>
                  <option value="MEA">MEA</option>
                </select>
              </label>
              <div className="grid gap-2 text-sm font-medium">
                <span>ประเภทผู้ใช้</span>
                <input type="hidden" name="customerSegment" value="residential" />
                <div className="flex h-10 items-center rounded-xl border border-input bg-muted/40 px-3 text-sm text-foreground dark:border-cyan-400/15 dark:bg-[#0d1623]/70">
                  บ้านอยู่อาศัย (ประเภทที่ 1)
                </div>
              </div>
              <label className="grid gap-2 text-sm font-medium">
                วันที่บิล
                <input
                  className="h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground dark:border-cyan-400/20 dark:bg-[#0d1623]"
                  defaultValue={billDate}
                  name="billDate"
                  type="date"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                หน่วยไฟรายเดือน (kWh)
                <input
                  className="h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground dark:border-cyan-400/20 dark:bg-[#0d1623]"
                  defaultValue={normalKwh}
                  inputMode="decimal"
                  min="0"
                  name="normalKwh"
                  step="0.01"
                  type="number"
                />
              </label>
              <Button type="submit">คำนวณใหม่</Button>
            </form>

            {warnings.length > 0 ? (
              <div className="mt-6 rounded-md border border-warning bg-warning/10 p-4 text-sm leading-6 text-warning-foreground">
                {warnings.map((warning) => (
                  <p key={warning}>{warning}</p>
                ))}
              </div>
            ) : null}

            {!tariffReady ? (
              <div className="mt-6 rounded-md border border-warning bg-warning/10 p-4 text-sm leading-6 text-warning-foreground">
                ข้อมูลอัตราค่าไฟหรือค่า Ft สำหรับวันที่เลือกยังไม่พร้อมตรวจสอบ
                ระบบจะไม่ใช้ข้อมูลนี้สร้างผลลัพธ์โดยอัตโนมัติ
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="grid gap-5">
          <TariffSummary
            result={normalResult}
            billDate={billDate}
            customerSegment={customerSegment}
          />
          <ResultPanel
            icon={ReceiptText}
            result={normalResult}
            title="รายละเอียดค่าไฟอัตราปกติ"
          />
          <ResultPanel
            icon={Clock3}
            result={touResult}
            title="รายละเอียดค่าไฟตามช่วงเวลา (TOU)"
          />

          <details className="rounded-lg border border-border bg-card">
            <summary className="cursor-pointer px-5 py-4 text-lg font-semibold">
              รายละเอียดทางเทคนิค
            </summary>
            <div className="border-t border-border p-5">
              <div className="grid gap-3 text-sm leading-6 text-muted-foreground">
                <p>
                  <strong className="text-foreground">รหัสเวอร์ชัน:</strong>{" "}
                  {normalResult.tariffVersionId}
                </p>
                <p>
                  <strong className="text-foreground">สำเนาแหล่งข้อมูล:</strong>{" "}
                  {normalResult.tariffSnapshot.capturedAt}
                </p>
                <p>
                  <strong className="text-foreground">
                    การตั้งค่าการคำนวณ:
                  </strong>{" "}
                  {normalResult.tariffVersionLabel}
                </p>
                <p>
                  <strong className="text-foreground">
                    เวลาที่ตรวจสอบล่าสุด:
                  </strong>{" "}
                  {normalResult.verifiedAt ?? "ไม่มี"}
                </p>
                <p>
                  <strong className="text-foreground">
                    โครงสร้างอัตราค่าไฟ:
                  </strong>{" "}
                  {normalResult.tariffSnapshot.tariffVersion.meterMode}
                </p>
                <p>
                  <strong className="text-foreground">
                    อัตราค่าไฟรายละเอียด:
                  </strong>{" "}
                  {normalResult.tariffSnapshot.tariffVersion.energyRateTiers
                    .map((tier) => `${formatRate(tier.rateThbPerKwh)} บาท/kWh`)
                    .join(", ")}
                </p>
              </div>
            </div>
          </details>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database aria-hidden="true" className="h-5 w-5 text-primary" />
                รายละเอียดช่วงเวลา TOU
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-md border border-border">
                <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                  <thead className="bg-muted text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">เวลา</th>
                      <th className="px-3 py-2 font-medium">วันที่</th>
                      <th className="px-3 py-2 font-medium">ช่วงเวลา</th>
                      <th className="px-3 py-2 font-medium">วันหยุด</th>
                      <th className="px-3 py-2 font-medium">kWh</th>
                      <th className="px-3 py-2 font-medium">อัตรา</th>
                      <th className="px-3 py-2 font-medium">ค่าใช้จ่าย</th>
                    </tr>
                  </thead>
                  <tbody>
                    {touResult.intervalTraces.map((trace) => (
                      <tr
                        key={trace.timestamp}
                        className="border-t border-border"
                      >
                        <td className="px-3 py-2">{trace.timestamp}</td>
                        <td className="px-3 py-2">{trace.localDate}</td>
                        <td className="px-3 py-2">{trace.periodLabel}</td>
                        <td className="px-3 py-2">
                          {trace.isHoliday ? "ใช่" : "ไม่ใช่"}
                        </td>
                        <td className="px-3 py-2">
                          {formatKwh(trace.energyKwh)}
                        </td>
                        <td className="px-3 py-2">
                          {formatRate(trace.rateThbPerKwh)} บาท/kWh
                        </td>
                        <td className="px-3 py-2">
                          {formatThb(trace.energyChargeThb)} บาท
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}

function ResultPanel({
  icon: Icon,
  result,
  title,
}: {
  icon: typeof ReceiptText;
  result: TariffCalculationResult;
  title: string;
}) {
  const isTou = result.mode === "tou";
  return (
    <Card
      className={
        isTou
          ? "border-emerald-500/35 dark:border-emerald-400/35 dark:bg-gradient-to-b dark:from-[#0f231d]/85 dark:to-[#0c141f]"
          : "border-cyan-500/35 dark:border-cyan-400/35 dark:bg-gradient-to-b dark:from-[#0f202e]/85 dark:to-[#0c141f]"
      }
    >
      <CardHeader>
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <CardTitle className="flex items-center gap-2.5">
            <span
              className={
                isTou
                  ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-400/35 dark:text-emerald-300"
                  : "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-600 ring-1 ring-cyan-400/35 dark:text-cyan-300"
              }
            >
              <Icon aria-hidden="true" className="h-4 w-4" />
            </span>
            {title}
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            <Badge variant={isTou ? "success" : "information"}>
              {result.mode.toUpperCase()}
            </Badge>
            <Badge
              variant={
                result.tariffStatus === "published" ? "success" : "warning"
              }
            >
              {translateStatus(result.tariffStatus)}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 grid gap-3 sm:grid-cols-4">
          <Summary
            label="พลังงาน"
            tone="cyan"
            value={formatKwh(result.energyKwh)}
            unit="kWh"
          />
          <Summary
            label="รวมก่อนภาษี"
            tone="sky"
            value={formatThb(result.subtotalBeforeVat)}
            unit="บาท"
          />
          <Summary
            label="VAT"
            tone="violet"
            value={formatThb(result.vat)}
            unit="บาท"
          />
          <Summary
            label="รวมภาษีแล้ว"
            tone={isTou ? "emerald" : "amber"}
            value={formatThb(result.grandTotal)}
            unit="บาท"
          />
        </div>
        <BreakdownTable items={result.lineItems} />
      </CardContent>
    </Card>
  );
}

const summaryToneStyles = {
  cyan: "border-cyan-500/35 bg-cyan-500/[0.04] dark:border-cyan-400/40 dark:bg-gradient-to-br dark:from-[#0f222e]/90 dark:to-[#0d1520]",
  sky: "border-sky-500/35 bg-sky-500/[0.04] dark:border-sky-400/40 dark:bg-gradient-to-br dark:from-[#102132]/90 dark:to-[#0d1520]",
  emerald:
    "border-emerald-500/35 bg-emerald-500/[0.04] dark:border-emerald-400/40 dark:bg-gradient-to-br dark:from-[#0f241d]/90 dark:to-[#0d1520]",
  amber:
    "border-amber-500/40 bg-amber-500/[0.04] dark:border-amber-400/45 dark:bg-gradient-to-br dark:from-[#261b14]/90 dark:to-[#0d1520]",
  violet:
    "border-violet-500/35 bg-violet-500/[0.04] dark:border-violet-400/40 dark:bg-gradient-to-br dark:from-[#1c162d]/90 dark:to-[#0d1520]",
  rose: "border-rose-500/35 bg-rose-500/[0.04] dark:border-rose-400/40 dark:bg-gradient-to-br dark:from-[#261720]/90 dark:to-[#0d1520]",
} as const;

function Summary({
  label,
  unit,
  value,
  tone = "cyan",
}: {
  label: string;
  unit: string;
  value: string;
  tone?: keyof typeof summaryToneStyles;
}) {
  return (
    <div className={`rounded-xl border p-3.5 ${summaryToneStyles[tone]}`}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 text-xl font-semibold tracking-normal tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{unit}</p>
    </div>
  );
}

function BreakdownTable({ items }: { items: CalculationLineItem[] }) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full min-w-[760px] border-collapse text-left text-sm">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">รายการ</th>
            <th className="px-3 py-2 font-medium">จำนวน</th>
            <th className="px-3 py-2 font-medium">หน่วย</th>
            <th className="px-3 py-2 font-medium">อัตรา</th>
            <th className="px-3 py-2 font-medium">จำนวนเงิน</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.component} className="border-t border-border">
              <td className="px-3 py-2 font-medium">{item.labelTh}</td>
              <td className="px-3 py-2">{formatQuantity(item.quantity)}</td>
              <td className="px-3 py-2">{item.unit}</td>
              <td className="px-3 py-2">
                {item.rate === null ? "-" : formatRate(item.rate)}
              </td>
              <td className="px-3 py-2">{formatThb(item.amountThb)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatThb(value: string) {
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function TariffSummary({
  result,
  billDate,
  customerSegment,
}: {
  result: TariffCalculationResult;
  billDate: string;
  customerSegment: string;
}) {
  const snapshot = result.tariffSnapshot;
  const ftPeriod = getFtPeriod(result, billDate);
  const baseRates = snapshot.tariffVersion.energyRateTiers
    .map((tier) => Number(tier.rateThbPerKwh))
    .filter((rate) => Number.isFinite(rate));
  const minimumBaseRate = baseRates.length ? Math.min(...baseRates) : null;
  const maximumBaseRate = baseRates.length ? Math.max(...baseRates) : null;
  const hasTieredBaseRate =
    minimumBaseRate !== null &&
    maximumBaseRate !== null &&
    minimumBaseRate !== maximumBaseRate;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck aria-hidden="true" className="h-5 w-5 text-primary" />
          สรุปอัตราค่าไฟสำหรับผู้ใช้ทั่วไป
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Summary
            label="ประเภทอัตราค่าไฟ"
            tone="cyan"
            value={
              customerSegment === "small_business"
                ? "ธุรกิจขนาดเล็ก"
                : "บ้านอยู่อาศัย"
            }
            unit={result.mode === "tou" ? "ตามช่วงเวลา" : "อัตราปกติ"}
          />
          <Summary
            label="การไฟฟ้าที่ใช้"
            tone="sky"
            value={snapshot.authority}
            unit={
              snapshot.authority === "PEA"
                ? "การไฟฟ้าส่วนภูมิภาค"
                : "การไฟฟ้านครหลวง"
            }
          />
          <Summary
            label={
              hasTieredBaseRate ? "อัตราค่าไฟฐานแบบขั้นบันได" : "อัตราค่าไฟฐาน"
            }
            tone="emerald"
            value={
              minimumBaseRate === null || maximumBaseRate === null
                ? "ไม่มีข้อมูล"
                : hasTieredBaseRate
                  ? `${formatRate(minimumBaseRate)}–${formatRate(maximumBaseRate)} บาท/หน่วย`
                  : `${formatRate(minimumBaseRate)} บาท/หน่วย`
            }
            unit={
              hasTieredBaseRate
                ? "คิดแยกตามช่วงหน่วย ก่อน Ft และ VAT"
                : "ก่อน Ft และ VAT"
            }
          />
          <Summary
            label="ค่า Ft ปัจจุบัน"
            tone="amber"
            value={
              ftPeriod
                ? `${formatRate(ftPeriod.ftThbPerKwh)} บาท/หน่วย`
                : "ไม่มีข้อมูล Ft"
            }
            unit={
              ftPeriod
                ? `มีผล ${formatRange(ftPeriod.effectiveFrom, ftPeriod.effectiveTo)}`
                : "ไม่ควรใช้สร้างผลลัพธ์"
            }
          />
          <Summary
            label="วันที่มีผล"
            tone="violet"
            value={formatRange(snapshot.effectiveFrom, snapshot.effectiveTo)}
            unit="อัตราค่าไฟฐาน"
          />
          <Summary
            label="ตรวจสอบล่าสุด"
            tone="cyan"
            value={formatDate(snapshot.verifiedAt)}
            unit="ภาษีมูลค่าเพิ่มรวมอยู่ในยอดรวมแล้ว"
          />
        </div>
        <div className="grid gap-2 text-sm">
          <a
            className="w-fit text-primary underline underline-offset-4"
            href={snapshot.sourceUrl ?? "#"}
            target="_blank"
            rel="noreferrer"
          >
            ดูแหล่งอ้างอิงอัตราค่าไฟฐาน
          </a>
          {ftPeriod?.sourceUrl ? (
            <a
              className="w-fit text-primary underline underline-offset-4"
              href={ftPeriod.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              ดูแหล่งอ้างอิงค่า Ft
            </a>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function getFtPeriod(result: TariffCalculationResult, billDate: string) {
  return result.tariffSnapshot.tariffVersion.ftPeriods.find(
    (period) =>
      billDate >= period.effectiveFrom &&
      (period.effectiveTo === null || billDate <= period.effectiveTo),
  );
}
function translateStatus(status: string) {
  return status === "published"
    ? "เผยแพร่แล้ว"
    : status === "verified"
      ? "ตรวจสอบแล้ว"
      : status === "draft"
        ? "ฉบับร่าง"
        : status;
}
function formatRate(value: string | number) {
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(Number(value));
}
function formatKwh(value: string) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(
    Number(value),
  );
}
function formatQuantity(value: string) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(
    Number(value),
  );
}
function formatRange(from: string, to: string | null) {
  return `${formatDate(from)}${to ? ` ถึง ${formatDate(to)}` : " เป็นต้นไป"}`;
}
function formatDate(value: string | null) {
  if (!value) return "ยังไม่ตรวจสอบ";
  const date = new Date(`${value.slice(0, 10)}T12:00:00+07:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("th-TH-u-ca-gregory", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
}
