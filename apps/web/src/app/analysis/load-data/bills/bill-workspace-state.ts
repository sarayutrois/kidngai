import type { MonthlyBillInput } from "@thai-energy-planner/shared-types";
import type { AnalysisAudience } from "@/lib/analysis-start";
import type {
  BillWorkspaceMode,
  StoredBillWorkspace,
} from "@/lib/local-analysis-snapshot";

export const sampleHomeBills: MonthlyBillInput[] = [
  {
    month: "2026-01",
    energyKwh: 465,
    totalCostThb: 2038,
    authority: "PEA",
    meterMode: "normal",
    customerSegment: "residential",
  },
  {
    month: "2026-02",
    energyKwh: 480,
    totalCostThb: 2100,
    authority: "PEA",
    meterMode: "normal",
    customerSegment: "residential",
  },
  {
    month: "2026-03",
    energyKwh: 500,
    totalCostThb: 2182,
    authority: "PEA",
    meterMode: "normal",
    customerSegment: "residential",
  },
  {
    month: "2026-04",
    energyKwh: 530,
    totalCostThb: 2345,
    authority: "PEA",
    meterMode: "normal",
    customerSegment: "residential",
  },
];

export function isBillWorkspaceMode(
  value: unknown,
): value is BillWorkspaceMode {
  return value === "empty" || value === "sample" || value === "user";
}

/** Legacy rows are intentionally not restored: they have no trustworthy source label. */
export function getStoredWorkspaceMode(
  input: Partial<StoredBillWorkspace> | null,
  audience: AnalysisAudience,
): BillWorkspaceMode {
  if (!input || input.audience !== audience || !isBillWorkspaceMode(input.mode))
    return "empty";
  if (!Array.isArray(input.rows) || input.rows.length === 0) return "empty";
  return input.mode;
}

export function isUserWorkspace(
  input: Partial<StoredBillWorkspace> | null,
): input is StoredBillWorkspace {
  return (
    input?.mode === "user" && Array.isArray(input.rows) && input.rows.length > 0
  );
}

export function completedBillInputs(bills: MonthlyBillInput[]) {
  return bills.filter(
    (bill) =>
      /^\d{4}-(0[1-9]|1[0-2])$/.test(bill.month) &&
      bill.energyKwh > 0 &&
      bill.totalCostThb > 0,
  );
}

export function customerSegmentForAudience(
  audience: AnalysisAudience,
): NonNullable<MonthlyBillInput["customerSegment"]> {
  if (audience === "shop") return "small_business";
  if (audience === "business") return "medium_business";
  return "residential";
}

export function nextBillMonth(
  month: string | undefined,
  existingMonths: Iterable<string> = [],
): string {
  const taken = new Set(existingMonths);
  const now = new Date();
  let candidate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  if (month) {
    const parts = month.split("-").map(Number);
    const year = parts[0];
    const monthNumber = parts[1];
    if (
      year !== undefined &&
      monthNumber !== undefined &&
      Number.isFinite(year) &&
      Number.isFinite(monthNumber) &&
      monthNumber >= 1 &&
      monthNumber <= 12
    ) {
      const date = new Date(Date.UTC(year, monthNumber, 1));
      for (let i = 0; i < 120; i += 1) {
        const formatted = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
        if (!taken.has(formatted)) {
          return formatted;
        }
        date.setUTCMonth(date.getUTCMonth() + 1);
      }
      return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    }
  }

  while (taken.has(candidate)) {
    const [y = now.getFullYear(), m = 1] = candidate.split("-").map(Number);
    const next = new Date(Date.UTC(y, m, 1));
    candidate = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
  }
  return candidate;
}
