"use client";

import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type ScenarioChartDatum = {
  name: string;
  monthlyBill: number;
  annualBill: number;
  peakKwh: number;
  offPeakKwh: number;
  annualSavings: number;
};

export type LoadShiftChartDatum = {
  label: string;
  peakKwh: number;
  offPeakKwh: number;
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

export function ScenarioComparisonCharts({
  scenarios,
  loadShift,
}: {
  scenarios: ScenarioChartDatum[];
  loadShift: LoadShiftChartDatum[];
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <ChartPanel title="ค่าไฟรายเดือน">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={scenarios}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="name" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} width={72} />
            <Tooltip
              contentStyle={bioforgeTooltipStyle}
              formatter={(value) => formatNumber(Number(value))}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Bar
              dataKey="monthlyBill"
              name="บาท/เดือน"
              fill="#F17837"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="Peak vs Off-Peak">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={scenarios}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="name" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} width={72} />
            <Tooltip
              contentStyle={bioforgeTooltipStyle}
              formatter={(value) => `${formatNumber(Number(value))} kWh`}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Legend />
            <Bar
              dataKey="peakKwh"
              name="Peak"
              stackId="energy"
              fill="#F17837"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="offPeakKwh"
              name="Off-Peak"
              stackId="energy"
              fill="#3FB5A5"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="เงินประหยัดต่อปี">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={scenarios}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="name" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} width={72} />
            <Tooltip
              contentStyle={bioforgeTooltipStyle}
              formatter={(value) => `${formatNumber(Number(value))} บาท`}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Bar
              dataKey="annualSavings"
              name="บาท/ปี"
              fill="#3FB5A5"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel title="ก่อน/หลัง Load Shift">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={loadShift}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="label" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} width={72} />
            <Tooltip
              contentStyle={bioforgeTooltipStyle}
              formatter={(value) => `${formatNumber(Number(value))} kWh`}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="peakKwh"
              name="Peak"
              stroke="#F17837"
              strokeWidth={2}
            />
            <Line
              type="monotone"
              dataKey="offPeakKwh"
              name="Off-Peak"
              stroke="#3FB5A5"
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
