"use client";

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
import type { LoadSummaryMetrics } from "@thai-energy-planner/calculation-engine";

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

export function LoadDashboardCharts({
  summary,
}: {
  summary: LoadSummaryMetrics;
}) {
  const hourly = summary.hourlyProfile.map((row) => ({
    hour: `${row.hour}:00`,
    energy: row.energyKwh,
    averageKw: row.averageKw,
  }));
  const dayOfWeekLabels = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
  const dayOfWeek = summary.energyByDayOfWeek.map((row) => ({
    day: dayOfWeekLabels[row.dayOfWeek] ?? String(row.dayOfWeek),
    energy: row.energyKwh,
  }));
  const peakOffPeak = [
    { label: "Peak", energy: summary.peakPeriodKwh },
    { label: "Off-Peak", energy: summary.offPeakPeriodKwh },
  ];
  const duration = summary.loadDurationCurve.slice(0, 24).map((row) => ({
    rank: row.rank,
    powerKw: row.powerKw,
  }));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartFrame title="Load profile 24 ชั่วโมง">
        <ResponsiveContainer height={260} width="100%">
          <LineChart data={hourly}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="hour" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} />
            <Tooltip contentStyle={bioforgeTooltipStyle} labelStyle={{ color: "hsl(var(--foreground))" }} />
            <Legend />
            <Line
              dataKey="energy"
              name="kWh"
              stroke="#F17837"
              strokeWidth={2}
              type="monotone"
            />
            <Line
              dataKey="averageKw"
              name="Average kW"
              stroke="#3FB5A5"
              strokeWidth={2}
              type="monotone"
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartFrame>

      <ChartFrame title="Energy by month">
        <ResponsiveContainer height={260} width="100%">
          <BarChart data={summary.energyByMonth}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="month" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} />
            <Tooltip contentStyle={bioforgeTooltipStyle} labelStyle={{ color: "hsl(var(--foreground))" }} />
            <Bar dataKey="energyKwh" fill="#F17837" name="kWh" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>

      <ChartFrame title="Energy by day of week">
        <ResponsiveContainer height={260} width="100%">
          <BarChart data={dayOfWeek}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="day" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} />
            <Tooltip contentStyle={bioforgeTooltipStyle} labelStyle={{ color: "hsl(var(--foreground))" }} />
            <Bar dataKey="energy" fill="#3FB5A5" name="kWh" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>

      <ChartFrame title="Peak vs Off-Peak">
        <ResponsiveContainer height={260} width="100%">
          <BarChart data={peakOffPeak}>
            <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="label" tick={bioforgeTickStyle} tickLine={false} />
            <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} />
            <Tooltip contentStyle={bioforgeTooltipStyle} labelStyle={{ color: "hsl(var(--foreground))" }} />
            <Bar dataKey="energy" fill="#F17837" name="kWh" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>

      <div className="lg:col-span-2">
        <ChartFrame title="Load duration curve">
          <ResponsiveContainer height={260} width="100%">
            <LineChart data={duration}>
              <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
              <XAxis axisLine={false} dataKey="rank" tick={bioforgeTickStyle} tickLine={false} />
              <YAxis axisLine={false} tick={bioforgeTickStyle} tickLine={false} />
              <Tooltip contentStyle={bioforgeTooltipStyle} labelStyle={{ color: "hsl(var(--foreground))" }} />
              <Line
                dataKey="powerKw"
                name="kW"
                stroke="#EE9B36"
                strokeWidth={2}
                type="monotone"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>
    </div>
  );
}

function ChartFrame({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 dark:border-white/10">
      <h3 className="mb-3 font-semibold text-card-foreground">{title}</h3>
      {children}
    </section>
  );
}
