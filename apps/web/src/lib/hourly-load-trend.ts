export type HourlyTrendDirection = "up" | "down" | "flat_high" | "flat_low";

export type HourlyLoadInputRow = {
  hour: string;
  loadKw: number;
  isOnPeak: boolean;
  periodLabel: string;
};

export type HourlyLoadPoint = {
  hour: string;
  hourIndex: number;
  loadKw: number;
  prevLoadKw: number;
  deltaKw: number;
  trend: HourlyTrendDirection;
  isRising: boolean;
  isOnPeak: boolean;
  periodLabel: string;
  isPeakHour: boolean;
};

export type MiniLoadBar = {
  label: string;
  avgKw: number;
  ratio: number;
  trend: "up" | "down";
};

export type SparklinePoint = {
  x: number;
  y: number;
  trend: "up" | "down";
};

export type HourlyLoadAnalytics = {
  points: HourlyLoadPoint[];
  avgKw: number;
  maxKw: number;
  peakPoint: HourlyLoadPoint | null;
  miniBars: MiniLoadBar[];
  loadFactorPct: number;
  peakCapacityPct: number;
  sparklinePoints: SparklinePoint[];
};

const TREND_EPSILON = 0.005;
const HOME_ONE_PHASE_BENCHMARK_KW = 5;

export function annotateHourlyLoadTrend(
  rows: HourlyLoadInputRow[],
): HourlyLoadAnalytics {
  if (rows.length === 0) {
    return {
      points: [],
      avgKw: 0,
      maxKw: 0,
      peakPoint: null,
      miniBars: [],
      loadFactorPct: 0,
      peakCapacityPct: 0,
      sparklinePoints: [],
    };
  }

  const sanitized = rows.map((row) => ({
    ...row,
    loadKw: Number.isFinite(row.loadKw) && row.loadKw > 0 ? row.loadKw : 0,
  }));

  const sumKw = sanitized.reduce((sum, row) => sum + row.loadKw, 0);
  const avgKw = sumKw / sanitized.length;

  let maxKw = 0;
  let peakIndex = -1;
  for (let i = 0; i < sanitized.length; i += 1) {
    const val = sanitized[i]!.loadKw;
    if (val > maxKw) {
      maxKw = val;
      peakIndex = i;
    }
  }

  const points: HourlyLoadPoint[] = sanitized.map((row, i) => {
    const prevRow = sanitized[(i + sanitized.length - 1) % sanitized.length]!;
    const prevLoadKw = prevRow.loadKw;
    const deltaKw = row.loadKw - prevLoadKw;

    let trend: HourlyTrendDirection;
    let isRising: boolean;
    if (deltaKw > TREND_EPSILON) {
      trend = "up";
      isRising = true;
    } else if (deltaKw < -TREND_EPSILON) {
      trend = "down";
      isRising = false;
    } else if (row.loadKw >= avgKw) {
      trend = "flat_high";
      isRising = true;
    } else {
      trend = "flat_low";
      isRising = false;
    }

    return {
      hour: row.hour,
      hourIndex: i,
      loadKw: row.loadKw,
      prevLoadKw,
      deltaKw,
      trend,
      isRising,
      isOnPeak: row.isOnPeak,
      periodLabel: row.periodLabel,
      isPeakHour: maxKw > 0 && i === peakIndex,
    };
  });

  const peakPoint = peakIndex >= 0 ? (points[peakIndex] ?? null) : null;

  // 8 mini bars grouping every 3 hours (00-02 ... 21-23)
  const bucketCount = 8;
  const bucketAvgs: Array<{ label: string; avgKw: number }> = [];
  for (let b = 0; b < bucketCount; b += 1) {
    const start = Math.floor((b * sanitized.length) / bucketCount);
    const end = Math.max(
      start + 1,
      Math.floor(((b + 1) * sanitized.length) / bucketCount),
    );
    const slice = sanitized.slice(start, Math.min(end, sanitized.length));
    const bucketAvg =
      slice.length > 0
        ? slice.reduce((acc, item) => acc + item.loadKw, 0) / slice.length
        : 0;
    const startLabel = String(b * 3).padStart(2, "0");
    const endLabel = String(b * 3 + 2).padStart(2, "0");
    bucketAvgs.push({ label: `${startLabel}-${endLabel}`, avgKw: bucketAvg });
  }
  const maxBucketAvg = bucketAvgs.reduce(
    (max, item) => Math.max(max, item.avgKw),
    0,
  );
  const miniBars: MiniLoadBar[] = bucketAvgs.map((bucket, idx) => {
    const prevBucket =
      bucketAvgs[(idx + bucketAvgs.length - 1) % bucketAvgs.length]!;
    return {
      label: bucket.label,
      avgKw: bucket.avgKw,
      ratio: maxBucketAvg > 0 ? bucket.avgKw / maxBucketAvg : 0,
      trend: bucket.avgKw >= prevBucket.avgKw ? "up" : "down",
    };
  });

  const loadFactorPct =
    maxKw > 0 ? Math.min(100, Math.max(0, Math.round((avgKw / maxKw) * 100))) : 0;
  const peakCapacityPct =
    maxKw > 0
      ? Math.min(
          100,
          Math.max(8, Math.round((maxKw / HOME_ONE_PHASE_BENCHMARK_KW) * 100)),
        )
      : 0;

  // 12 sampled 2-hour sparkline points mapped to x: [0..48], y: [2..18] (inverted for SVG)
  const sampleStep = Math.max(1, Math.floor(sanitized.length / 12));
  const sampled: number[] = [];
  for (let i = 0; i < sanitized.length && sampled.length < 12; i += sampleStep) {
    sampled.push(sanitized[i]!.loadKw);
  }
  const sparkMax = sampled.reduce((max, val) => Math.max(max, val), 0);
  const sparkMin = sampled.reduce((min, val) => Math.min(min, val), sparkMax);
  const sparkRange = sparkMax - sparkMin;
  const sparklinePoints: SparklinePoint[] = sampled.map((val, idx) => {
    const x =
      sampled.length > 1 ? Number(((idx / (sampled.length - 1)) * 48).toFixed(2)) : 0;
    const normalized = sparkRange > 0 ? (val - sparkMin) / sparkRange : 0.5;
    const y = Number((18 - normalized * 15).toFixed(2));
    const prevVal = idx > 0 ? sampled[idx - 1]! : val;
    return {
      x,
      y,
      trend: val >= prevVal ? "up" : "down",
    };
  });

  return {
    points,
    avgKw,
    maxKw,
    peakPoint,
    miniBars,
    loadFactorPct,
    peakCapacityPct,
    sparklinePoints,
  };
}
