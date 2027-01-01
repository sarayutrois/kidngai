import { z } from "zod";
import {
  calculationEngineVersion,
  estimateMonthlyKwhFromBill,
  estimateNormalizedMonthlyKwh,
  estimateSolarFromMonthlyBill,
  estimateThaiRegionalMonthlyYieldKwhPerKwp,
  inferThaiAuthorityFromProvince,
  runSolarAnalysis,
  type SolarAnalysisInput,
  type SolarAnalysisResult,
  type SolarGenerationIntervalInput,
  type SolarModelDetailLevel,
} from "@thai-energy-planner/calculation-engine";
import { getOfficialThaiTariffPair } from "@thai-energy-planner/tariff-engine";
import type {
  Authority,
  CustomerSegment,
  LoadIntervalInput,
} from "@thai-energy-planner/shared-types";

const propertyTypeSchema = z.enum(["home", "business", "factory"]);
const usageShapeSchema = z.enum(["day", "night", "both"]);
const voltageLevelSchema = z.enum(["low_voltage", "medium_voltage"]);
const solarProfileSchema = z.enum([
  "evening_home",
  "daytime_home",
  "daytime_shop",
]);
const modelModeSchema = z.enum(["easy", "advanced", "xhigh"]);

export const estimateRequestSchema = z
  .object({
    monthlyBillThb: z.number().positive().max(1_000_000).optional(),
    monthlyBills: z
      .array(
        z.object({
          month: z
            .string()
            .regex(
              /^\d{4}-(0[1-9]|1[0-2])$/,
              "Invalid month format. Expected YYYY-MM",
            ),
          billThb: z.number().positive().max(1_000_000),
        }),
      )
      .min(1)
      .max(12)
      .optional(),
    province: z.string().min(1).default("bangkok"),
    propertyType: propertyTypeSchema.default("home"),
    usageShape: usageShapeSchema.default("both"),
    billDate: z.string().date().default("2026-07-01"),
    systemSizeKwp: z.number().positive().max(100).optional(),
    capexPerKwpThb: z.number().positive().max(1_000_000).optional(),
    voltageLevel: voltageLevelSchema.default("low_voltage"),
  })
  .refine(
    (data) =>
      data.monthlyBillThb !== undefined ||
      (data.monthlyBills !== undefined && data.monthlyBills.length > 0),
    {
      message:
        "Either monthlyBillThb or monthlyBills must be provided and non-empty",
      path: ["monthlyBillThb"],
    },
  )
  .refine(
    (data) => {
      if (data.monthlyBills) {
        const months = data.monthlyBills.map((b) => b.month);
        const uniqueMonths = new Set(months);
        return uniqueMonths.size === months.length;
      }
      return true;
    },
    {
      message: "monthlyBills cannot contain duplicate months",
      path: ["monthlyBills"],
    },
  );

export type EstimateApiRequest = z.infer<typeof estimateRequestSchema>;

export type EstimateApiResult = {
  estimatedMonthlyKwh: number;
  recommendedSystemSizeKwp: number;
  estimatedPanelCount: { min: number; max: number };
  monthlySavingsThb: number;
  annualSavingsThb: number;
  annualExportRevenueThb: number;
  paybackYears: number | null;
  capexThb: number;
  beforeSolar: {
    cheaperMode: "normal" | "tou";
    normalGrandTotalThb: number;
    touGrandTotalThb: number;
    touSavingsThb: number;
  };
  afterSolar: {
    cheaperMode: "normal" | "tou";
    normalGrandTotalThb: number;
    touGrandTotalThb: number;
    touSavingsThb: number;
  };
};

export type EstimateApiPayload = {
  result: EstimateApiResult;
  trace: {
    authority: Authority;
    customerSegment: Extract<CustomerSegment, "residential" | "small_business">;
    billDate: string;
    supportedTariffScope: "residential_small_business";
    tariffVersionIds: string[];
    processedMonths: string[];
    filledBills: Array<{ month: string; billThb: number }>;
  };
  warnings: string[];
};

export const solarAnalyzeRequestSchema = z
  .object({
    province: z.string().min(1).default("Bangkok"),
    authority: z.enum(["PEA", "MEA"]).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    customerSegment: z.enum(["residential", "small_business"]).optional(),
    profile: solarProfileSchema.default("evening_home"),
    modelMode: modelModeSchema.default("xhigh"),
    billDate: z.string().date().default("2026-07-01"),
    voltageLevel: voltageLevelSchema.default("low_voltage"),
    systemSizeKwp: z.number().positive().max(100).optional(),
    roofAreaSqm: z.number().nonnegative().max(20_000).optional(),
    roofAzimuth: z.number().min(0).max(360).optional(),
    roofTilt: z.number().min(0).max(60).optional(),
    systemLossPercent: z.number().min(0).max(100).optional(),
    shadingLossPercent: z.number().min(0).max(100).optional(),
    degradationPercentPerYear: z.number().min(0).max(100).optional(),
    capexThb: z.number().nonnegative().max(100_000_000).optional(),
    oAndMCostPerYear: z.number().nonnegative().max(10_000_000).optional(),
    projectLifeYears: z.number().int().positive().max(40).optional(),
    discountRatePercent: z.number().min(0).max(30).optional(),
    electricityEscalationRatePercent: z.number().min(0).max(30).optional(),
    inverterReplacementCostThb: z
      .number()
      .nonnegative()
      .max(20_000_000)
      .optional(),
    inverterReplacementYear: z.number().int().min(0).max(40).optional(),
    exportEnabled: z.boolean().optional(),
    exportRateThbPerKwh: z.number().nonnegative().max(20).optional(),
    exportLimitKw: z.number().nonnegative().max(10_000).optional(),
    loadIntervals: z
      .array(
        z.object({
          timestamp: z.string().datetime({ offset: true }),
          energyKwh: z.number().nonnegative(),
          powerKw: z.number().nonnegative().optional(),
        }),
      )
      .min(1)
      .max(50_000),
    solarProfile: z
      .array(
        z.object({
          timestamp: z.string().datetime({ offset: true }),
          generationKwh: z.number().nonnegative(),
          powerKw: z.number().nonnegative().optional(),
        }),
      )
      .max(50_000)
      .optional(),
    monthlyBills: z
      .array(
        z.object({
          month: z
            .string()
            .regex(
              /^\d{4}-(0[1-9]|1[0-2])$/,
              "Invalid month format. Expected YYYY-MM",
            ),
          billThb: z.number().positive().max(1_000_000),
        }),
      )
      .min(1)
      .max(12)
      .optional(),
  })
  .refine(
    (data) => {
      if (data.monthlyBills) {
        const months = data.monthlyBills.map((b) => b.month);
        const uniqueMonths = new Set(months);
        return uniqueMonths.size === months.length;
      }
      return true;
    },
    {
      message: "monthlyBills cannot contain duplicate months",
      path: ["monthlyBills"],
    },
  );

export type SolarAnalyzeApiRequest = z.infer<typeof solarAnalyzeRequestSchema>;

export type SolarAnalyzeApiPayload = {
  analysis: SolarAnalysisResult;
  trace: {
    authority: Authority;
    customerSegment: Extract<CustomerSegment, "residential" | "small_business">;
    billDate: string;
    inputIntervalCount: number;
    uploadedSolarIntervalCount: number;
    tariffVersionIds: string[];
    ftVersionIds: string[];
    calculationEngineVersion: string;
    calculatedAt: string;
    timezone: "Asia/Bangkok";
  };
  warnings: string[];
};

function buildMonthlyKwhScaleFactors(input: {
  filledBills: { month: string; billThb: number }[];
  averageBillThb: number;
  authority: Authority;
  customerSegment: Extract<CustomerSegment, "residential" | "small_business">;
  billDate: string;
  voltageLevel: z.infer<typeof voltageLevelSchema>;
}) {
  const scaleFactors = Array(12).fill(1.0);
  const billKwhList = input.filledBills.map((bill) => ({
    monthNum: Number(bill.month.split("-")[1]),
    kwh: estimateMonthlyKwhFromBill({
      authority: input.authority,
      customerSegment: input.customerSegment,
      billDate: input.billDate,
      energyKwh: 0,
      monthlyBillThb: bill.billThb,
      voltageLevel: input.voltageLevel,
    }),
    billThb: bill.billThb,
  }));
  const avgKwh =
    billKwhList.reduce((sum, item) => sum + item.kwh, 0) /
    (billKwhList.length || 1);
  for (const item of billKwhList) {
    scaleFactors[item.monthNum - 1] =
      avgKwh > 0 ? item.kwh / avgKwh : item.billThb / (input.averageBillThb || 1);
  }
  return scaleFactors;
}

function processMonthlyBills(
  monthlyBills: { month: string; billThb: number }[],
) {
  const sorted = [...monthlyBills].sort((a, b) =>
    a.month.localeCompare(b.month),
  );
  const total = sorted.reduce((sum, b) => sum + b.billThb, 0);
  const average = total / sorted.length;

  const [startYear, startMonth] = sorted[0]!.month.split("-").map(Number);
  const filledBills: { month: string; billThb: number }[] = [];
  const processedMonths: string[] = [];

  for (let i = 0; i < 12; i++) {
    let year = startYear!;
    let month = startMonth! + i;
    while (month > 12) {
      month -= 12;
      year += 1;
    }
    const monthStr = `${year}-${String(month).padStart(2, "0")}`;
    const existing = sorted.find((b) => b.month === monthStr);
    if (existing) {
      filledBills.push({ month: monthStr, billThb: existing.billThb });
    } else {
      filledBills.push({ month: monthStr, billThb: average });
    }
    processedMonths.push(monthStr);
  }

  return { filledBills, processedMonths, average };
}

export function runEstimateApiCalculation(
  request: EstimateApiRequest,
): EstimateApiPayload {
  const { authority, customerSegment, warnings } = resolveTariffScope(
    request.province,
    request.propertyType,
  );

  const inputBills =
    request.monthlyBills && request.monthlyBills.length > 0
      ? request.monthlyBills
      : [
          {
            month: request.billDate.slice(0, 7),
            billThb: request.monthlyBillThb!,
          },
        ];

  const { filledBills, processedMonths, average } =
    processMonthlyBills(inputBills);

  const finalWarnings = [...warnings];
  if (request.monthlyBills && request.monthlyBills.length < 12) {
    finalWarnings.push(
      "Missing months in monthlyBills were averaged and padded to complete a 12-month period.",
    );
  }

  const scaleFactors = buildMonthlyKwhScaleFactors({
    filledBills,
    averageBillThb: average,
    authority,
    customerSegment,
    billDate: request.billDate,
    voltageLevel: request.voltageLevel,
  });

  const calculation = estimateSolarFromMonthlyBill({
    monthlyBillThb: average,
    authority,
    customerSegment,
    usageShape: request.usageShape,
    billDate: request.billDate,
    voltageLevel: request.voltageLevel,
    monthlyScaleFactors: scaleFactors,
    ...(request.systemSizeKwp === undefined
      ? {}
      : { systemSizeKwp: request.systemSizeKwp }),
    ...(request.capexPerKwpThb === undefined
      ? {}
      : { capexPerKwpThb: request.capexPerKwpThb }),
  });

  return {
    result: {
      estimatedMonthlyKwh: calculation.estimatedMonthlyKwh,
      recommendedSystemSizeKwp: calculation.recommendedSystemSizeKwp,
      estimatedPanelCount: calculation.estimatedPanelCount,
      monthlySavingsThb: round(calculation.annualSavingsThb / 12, 2),
      annualSavingsThb: calculation.annualSavingsThb,
      annualExportRevenueThb: calculation.annualExportRevenueThb,
      paybackYears: calculation.paybackYears,
      capexThb: calculation.capexThb,
      beforeSolar: compactComparison(calculation.beforeSolar),
      afterSolar: compactComparison(calculation.afterSolar),
    },
    trace: {
      authority,
      customerSegment,
      billDate: request.billDate,
      supportedTariffScope: "residential_small_business",
      tariffVersionIds: [
        calculation.beforeSolar.normalBill.tariffVersionId,
        calculation.beforeSolar.touBill.tariffVersionId,
        calculation.afterSolar.normalBill.tariffVersionId,
        calculation.afterSolar.touBill.tariffVersionId,
      ],
      processedMonths,
      filledBills,
    },
    warnings: finalWarnings,
  };
}

export type SolarResourceOverride = {
  monthlySpecificYieldKwhPerKwp: number[];
  source: {
    status: "published";
    sourceUrl: string;
    authority: string;
    notes: string;
    verifiedAt: string;
  };
};

export function runSolarAnalyzeApiCalculation(
  request: SolarAnalyzeApiRequest,
  solarResource?: SolarResourceOverride,
): SolarAnalyzeApiPayload {
  const authority =
    request.authority ?? inferThaiAuthorityFromProvince(request.province);
  const customerSegment =
    request.customerSegment ??
    (request.profile === "daytime_shop" ? "small_business" : "residential");
  const systemSizeKwp =
    request.systemSizeKwp ?? (request.profile === "daytime_shop" ? 8 : 5);
  const capexThb = request.capexThb ?? systemSizeKwp * 42_000;
  const tariffs = getOfficialThaiTariffPair({
    authority,
    customerSegment,
    billDate: request.billDate,
    monthlyEnergyKwh: estimateNormalizedMonthlyKwh(request.loadIntervals),
    voltageLevel: request.voltageLevel,
  });

  const scaleFactors: number[] | undefined = (() => {
    if (request.monthlyBills && request.monthlyBills.length > 0) {
      const { filledBills, average } = processMonthlyBills(
        request.monthlyBills,
      );
      return buildMonthlyKwhScaleFactors({
        filledBills,
        averageBillThb: average,
        authority,
        customerSegment,
        billDate: request.billDate,
        voltageLevel: request.voltageLevel,
      });
    }
    return undefined;
  })();

  const alignedLoadIntervals: LoadIntervalInput[] = request.solarProfile
    ? request.loadIntervals.map((interval) => ({ ...interval }))
    : alignSubHourlyLoadIntervalsToHourly(
        request.loadIntervals as LoadIntervalInput[],
      );

  const regionalYield = solarResource
    ? null
    : estimateThaiRegionalMonthlyYieldKwhPerKwp({
        latitude: request.latitude,
        longitude: request.longitude,
        province: request.province,
      });

  const input: SolarAnalysisInput = {
    loadIntervals: alignedLoadIntervals,
    normalTariff: tariffs.normalTariff,
    touTariff: tariffs.touTariff,
    billDate: request.billDate,
    modelDetailLevel: request.modelMode as SolarModelDetailLevel,
    ...(scaleFactors ? { monthlyScaleFactors: scaleFactors } : {}),
    ...(request.solarProfile
      ? {
          solarProfile: request.solarProfile.map((interval) => ({
            ...interval,
          })) as SolarGenerationIntervalInput[],
        }
      : {}),
    solarAssumptions: {
      province: request.province,
      systemSizeKwp,
      panelWatt: 550,
      inverterSizeKw: systemSizeKwp,
      roofAreaSqm: request.roofAreaSqm ?? systemSizeKwp * 6,
      roofAzimuth: request.roofAzimuth ?? 180,
      roofTilt: request.roofTilt ?? 12,
      ...(request.latitude === undefined ? {} : { latitude: request.latitude }),
      ...(request.longitude === undefined ? {} : { longitude: request.longitude }),
      monthlySpecificYieldKwhPerKwp:
        solarResource?.monthlySpecificYieldKwhPerKwp ??
        regionalYield!.monthlySpecificYieldKwhPerKwp,
      systemLossPercent: request.systemLossPercent ?? 12,
      shadingLossPercent:
        request.shadingLossPercent ??
        (request.profile === "evening_home" ? 8 : 4),
      degradationPercentPerYear: request.degradationPercentPerYear ?? 0.5,
      intervalMinutes: 60,
      yieldSource: solarResource?.source ?? {
        status: "draft",
        sourceUrl: null,
        authority: `ฐานข้อมูลรังสีแสงอาทิตย์รายภูมิภาค (${regionalYield!.regionLabelTh})`,
        notes:
          "ค่าเริ่มต้นผลผลิต Solar รายภูมิภาคสำหรับคัดกรองเบื้องต้น ผู้ใช้ควรระบุตำแหน่งเพื่อใช้ข้อมูล PVGIS ก่อนตัดสินใจลงทุน",
      },
    },
    exportPolicy: {
      enabled: request.exportEnabled ?? true,
      exportRateThbPerKwh: request.exportRateThbPerKwh ?? 0.8,
      exportLimitKw: request.exportLimitKw ?? 10,
      status: "draft",
      sourceUrl: null,
      authority: "User input or KIDNGAI system assumption",
      notes:
        "อัตรารับซื้อเป็นค่าเริ่มต้นของระบบจนกว่าผู้ใช้จะยืนยันสิทธิและอัตราของโครงการ",
    },
    financialAssumptions: {
      projectLifeYears: request.projectLifeYears ?? 20,
      discountRatePercent: request.discountRatePercent ?? 6,
      electricityEscalationRatePercent:
        request.electricityEscalationRatePercent ?? 2,
      inflationRatePercent: 2,
      oAndMEscalationRatePercent: 2,
      degradationRatePercent: request.degradationPercentPerYear ?? 0.5,
      capexThb,
      oAndMCostPerYear: request.oAndMCostPerYear ?? capexThb * 0.01,
      inverterReplacementCostThb:
        request.inverterReplacementCostThb ?? systemSizeKwp * 5_500,
      inverterReplacementYear:
        request.inverterReplacementYear === 0
          ? null
          : (request.inverterReplacementYear ?? 10),
      subsidyAmountThb: 0,
      meterChangeCostThb: 0,
      otherInitialCostThb: 0,
    },
  };

  const analysis = runSolarAnalysis(input);
  const calculatedAt = new Date().toISOString();
  const ftVersionIds = Array.from(
    new Set(
      [tariffs.normalTariff, tariffs.touTariff].flatMap((tariff) =>
        tariff.ftPeriods
          .filter(
            (period) =>
              request.billDate >= period.effectiveFrom &&
              (period.effectiveTo === null ||
                request.billDate <= period.effectiveTo),
          )
          .map(
            (period) =>
              period.id ??
              `${period.effectiveFrom}-to-${period.effectiveTo ?? "open"}`,
          ),
      ),
    ),
  );

  return {
    analysis,
    trace: {
      authority,
      customerSegment,
      billDate: request.billDate,
      inputIntervalCount: request.loadIntervals.length,
      uploadedSolarIntervalCount: request.solarProfile?.length ?? 0,
      tariffVersionIds:
        analysis.billComparison.calculationTrace.tariffVersionIds,
      ftVersionIds,
      calculationEngineVersion,
      calculatedAt,
      timezone: "Asia/Bangkok" as const,
    },
    warnings: [
      ...(solarResource
        ? []
        : request.latitude !== undefined && request.longitude !== undefined
          ? [
              "PVGIS site data was unavailable, so the calculation used the screening yield profile instead.",
            ]
          : [
              "Solar yield is using the screening profile. Add latitude and longitude to use PVGIS site data.",
            ]),
    ],
  };
}

export function zodIssues(error: z.ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}

function resolveTariffScope(
  province: string,
  propertyType: z.infer<typeof propertyTypeSchema>,
) {
  const authority = inferThaiAuthorityFromProvince(province);
  const warnings: string[] = [];
  if (propertyType === "factory") {
    warnings.push(
      "Factory/large-building tariffs are not implemented yet; this screening estimate uses small business low-voltage rates.",
    );
  }

  return {
    authority,
    customerSegment:
      propertyType === "home"
        ? ("residential" as const)
        : ("small_business" as const),
    warnings,
  };
}

function compactComparison(
  comparison: ReturnType<typeof estimateSolarFromMonthlyBill>["beforeSolar"],
): EstimateApiResult["beforeSolar"] {
  return {
    cheaperMode: comparison.cheaperMode,
    normalGrandTotalThb: comparison.normalGrandTotalThb,
    touGrandTotalThb: comparison.touGrandTotalThb,
    touSavingsThb: comparison.touSavingsThb,
  };
}

function sumEnergy(intervals: Array<{ energyKwh: number }>) {
  return intervals.reduce((sum, interval) => sum + interval.energyKwh, 0);
}

function alignSubHourlyLoadIntervalsToHourly(
  intervals: LoadIntervalInput[],
): LoadIntervalInput[] {
  let hasSubHourly = false;
  for (let i = 0; i < intervals.length; i += 1) {
    const ms = Date.parse(intervals[i]!.timestamp);
    if (Number.isFinite(ms) && ms % 3_600_000 !== 0) {
      hasSubHourly = true;
      break;
    }
  }
  if (!hasSubHourly) {
    return intervals.map((interval) => ({ ...interval }));
  }

  const buckets = new Map<
    string,
    { timestamp: string; energyKwh: number; powerKw: number | undefined }
  >();

  for (let i = 0; i < intervals.length; i += 1) {
    const interval = intervals[i]!;
    const ms = Date.parse(interval.timestamp);
    if (!Number.isFinite(ms)) continue;
    const hourMs = Math.floor(ms / 3_600_000) * 3_600_000;
    const bucketKey = new Date(hourMs).toISOString();
    const existing = buckets.get(bucketKey);
    if (!existing) {
      buckets.set(bucketKey, {
        timestamp: bucketKey,
        energyKwh: interval.energyKwh,
        powerKw: interval.powerKw,
      });
    } else {
      existing.energyKwh += interval.energyKwh;
      if (interval.powerKw !== undefined) {
        existing.powerKw =
          existing.powerKw === undefined
            ? interval.powerKw
            : Math.max(existing.powerKw, interval.powerKw);
      }
    }
  }

  return Array.from(buckets.values())
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .map((bucket) => ({
      timestamp: bucket.timestamp,
      energyKwh: Math.round(bucket.energyKwh * 1e6) / 1e6,
      ...(bucket.powerKw === undefined
        ? {}
        : { powerKw: Math.round(bucket.powerKw * 1e6) / 1e6 }),
    }));
}

const defaultMonthlySpecificYieldKwhPerKwp = [
  112, 118, 126, 124, 118, 108, 104, 106, 110, 112, 108, 106,
];

function round(value: number, places: number) {
  const factor = 10 ** places;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}
