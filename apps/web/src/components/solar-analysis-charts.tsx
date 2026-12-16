"use client";

import type { ReactNode } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type SolarIntervalChartDatum = {
  label: string;
  loadKwh: number;
  solarKwh: number;
  gridImportKwh: number;
  gridExportKwh: number;
};

export type SolarMonthlyChartDatum = {
  month: string;
  generationKwh: number;
};

export type SolarShareChartDatum = {
  name: string;
  kwh: number;
};

export type SolarCashFlowChartDatum = {
  year: number;
  netCashFlowThb: number;
  cumulativeCashFlowThb: number;
};

export type SolarSizingChartDatum = {
  systemSizeKwp: number;
  npvThb: number;
  paybackYears: number | null;
  annualNetBenefitThb: number;
};

const bioforgeTooltipStyle = {
  backgroundColor: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "0.5rem",
  color: "hsl(var(--popover-foreground))",
};

const bioforgeTickStyle = {
  fontSize: 11,
  fill: "hsl(var(--muted-foreground))",
};

export function SolarAnalysisCharts({
  intervals,
  monthlyGeneration,
  selfConsumption,
  cashFlows,
  sizing,
}: {
  intervals: SolarIntervalChartDatum[];
  monthlyGeneration: SolarMonthlyChartDatum[];
  selfConsumption: SolarShareChartDatum[];
  cashFlows: SolarCashFlowChartDatum[];
  sizing: SolarSizingChartDatum[];
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <ChartPanel title="การใช้ไฟและพลังงานจาก Solar">
        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart data={intervals}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="label" tick={bioforgeTickStyle} tickLine={false} interval={3} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} width={72} />
            <Tooltip
              contentStyle={bioforgeTooltipStyle}
              formatter={(value) => `${formatNumber(Number(value))} kWh`}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Legend />
            <Area
              type="monotone"
              dataKey="loadKwh"
              name="การใช้ไฟ"
              fill="#97A0A3"
              fillOpacity={0.2}
              stroke="#97A0A3"
            />
            <Line
              type="monotone"
              dataKey="solarKwh"
              name="Solar"
              stroke="#F17837"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="ไฟฟ้าจากโครงข่ายและไฟฟ้าที่ส่งกลับเข้าสู่ระบบ">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={intervals}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="label" tick={bioforgeTickStyle} tickLine={false} interval={3} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} width={72} />
            <Tooltip
              contentStyle={bioforgeTooltipStyle}
              formatter={(value) => `${formatNumber(Number(value))} kWh`}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Legend />
            <Bar
              dataKey="gridImportKwh"
              name="ไฟฟ้าจากโครงข่าย"
              fill="#97A0A3"
              radius={[3, 3, 0, 0]}
            />
            <Bar
              dataKey="gridExportKwh"
              name="ไฟฟ้าที่ส่งกลับเข้าสู่ระบบ"
              fill="#F17837"
              radius={[3, 3, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="พลังงาน Solar รายเดือน">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={monthlyGeneration}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="month" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} width={72} />
            <Tooltip
              contentStyle={bioforgeTooltipStyle}
              formatter={(value) => `${formatNumber(Number(value))} kWh`}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Bar
              dataKey="generationKwh"
              name="kWh"
              fill="#F17837"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="ไฟฟ้า Solar ที่ใช้ภายในและไฟฟ้าที่ส่งกลับเข้าสู่ระบบ">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={selfConsumption}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="name" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} width={72} />
            <Tooltip
              contentStyle={bioforgeTooltipStyle}
              formatter={(value) => `${formatNumber(Number(value))} kWh`}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Bar
              dataKey="kwh"
              name="kWh"
              fill="#3FB5A5"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="กระแสเงินสดรายปี">
        <ResponsiveContainer width="100%" height={250}>
          <ComposedChart data={cashFlows}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="year" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} width={82} />
            <Tooltip
              contentStyle={bioforgeTooltipStyle}
              formatter={(value) => `${formatNumber(Number(value))} บาท`}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Legend />
            <Bar
              dataKey="netCashFlowThb"
              name="กระแสเงินสด"
              fill="#F17837"
              radius={[3, 3, 0, 0]}
            />
            <Line
              type="monotone"
              dataKey="cumulativeCashFlowThb"
              name="สะสม"
              stroke="#3FB5A5"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="มูลค่าปัจจุบันสุทธิและระยะเวลาคืนทุนตามขนาดระบบ">
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={sizing}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="systemSizeKwp" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} yAxisId="left" tick={bioforgeTickStyle} tickLine={false} width={82} />
            <YAxis axisLine={false} yAxisId="right" orientation="right" tick={bioforgeTickStyle} tickLine={false} width={72} />
            <Tooltip
              contentStyle={bioforgeTooltipStyle}
              formatter={(value) => formatNumber(Number(value))}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Legend />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="npvThb"
              name="NPV"
              stroke="#3FB5A5"
              strokeWidth={2}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="paybackYears"
              name="ระยะเวลาคืนทุน"
              stroke="#F17837"
              strokeWidth={2}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartPanel>
    </div>
  );
}

function ChartPanel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 dark:border-white/10">
      <h3 className="text-sm font-semibold text-card-foreground">{title}</h3>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(
    value,
  );
}
