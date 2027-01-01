import { NextResponse } from "next/server";
import {
  runSolarAnalyzeApiCalculation,
  solarAnalyzeRequestSchema,
  type SolarResourceOverride,
  zodIssues,
} from "@/lib/calculation-api";
import { guardApiRequest } from "@/lib/api-security";

export async function POST(request: Request) {
  const blocked = guardApiRequest(request, {
    bucket: "solar-analyze",
    limit: 10,
    windowMs: 60_000,
  });
  if (blocked) return blocked;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const parsed = solarAnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid solar analysis request.",
        issues: zodIssues(parsed.error),
      },
      { status: 400 },
    );
  }

  try {
    const solarResource = await getPvgisSolarResource(parsed.data);
    return NextResponse.json({
      ok: true,
      ...runSolarAnalyzeApiCalculation(parsed.data, solarResource),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "Solar analysis failed.",
      },
      { status: 422 },
    );
  }
}

const PVGIS_CACHE_MAX_ENTRIES = 200;
const PVGIS_HIT_TTL_MS = 24 * 60 * 60 * 1000;
const PVGIS_MISS_TTL_MS = 10 * 60 * 1000;

const pvgisCache = new Map<
  string,
  { expiresAt: number; value: SolarResourceOverride | undefined }
>();

function setPvgisCache(
  key: string,
  value: SolarResourceOverride | undefined,
  ttlMs: number,
) {
  if (pvgisCache.size >= PVGIS_CACHE_MAX_ENTRIES && !pvgisCache.has(key)) {
    const oldestKey = pvgisCache.keys().next().value;
    if (oldestKey !== undefined) pvgisCache.delete(oldestKey);
  }
  pvgisCache.set(key, { expiresAt: Date.now() + ttlMs, value });
}

async function getPvgisSolarResource(input: {
  latitude?: number | undefined;
  longitude?: number | undefined;
  roofAzimuth?: number | undefined;
  roofTilt?: number | undefined;
}): Promise<SolarResourceOverride | undefined> {
  if (input.latitude === undefined || input.longitude === undefined)
    return undefined;
  const tilt = input.roofTilt ?? 12;
  const aspect = (((input.roofAzimuth ?? 180) - 180 + 540) % 360) - 180;
  const cacheKey = `${input.latitude.toFixed(2)},${input.longitude.toFixed(2)}:${Math.round(tilt)}:${Math.round(aspect)}`;
  const cached = pvgisCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const params = new URLSearchParams({
    lat: String(input.latitude),
    lon: String(input.longitude),
    peakpower: "1",
    loss: "0",
    angle: String(tilt),
    aspect: String(aspect),
    outputformat: "json",
  });
  const response = await fetch(
    `https://re.jrc.ec.europa.eu/api/v5_3/PVcalc?${params.toString()}`,
    {
      next: { revalidate: 60 * 60 * 24 },
      signal: AbortSignal.timeout(5_500),
    },
  ).catch(() => null);
  if (!response?.ok) {
    setPvgisCache(cacheKey, undefined, PVGIS_MISS_TTL_MS);
    return undefined;
  }
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("json")) {
    setPvgisCache(cacheKey, undefined, PVGIS_MISS_TTL_MS);
    return undefined;
  }
  const data = (await response.json().catch(() => null)) as {
    outputs?: { monthly?: { fixed?: Array<{ month?: number; E_m?: number }> } };
  } | null;
  if (!data) {
    setPvgisCache(cacheKey, undefined, PVGIS_MISS_TTL_MS);
    return undefined;
  }
  const monthly = data.outputs?.monthly?.fixed ?? [];
  const yields = Array.from({ length: 12 }, (_, index) => {
    const value = monthly.find((row) => row.month === index + 1)?.E_m;
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  });
  if (yields.some((value) => value === null)) {
    setPvgisCache(cacheKey, undefined, PVGIS_MISS_TTL_MS);
    return undefined;
  }
  const result: SolarResourceOverride = {
    monthlySpecificYieldKwhPerKwp: yields as number[],
    source: {
      status: "published",
      sourceUrl: "https://re.jrc.ec.europa.eu/pvg_tools/en/",
      authority: "PVGIS (European Commission)",
      notes: `PVcalc monthly yield at ${input.latitude.toFixed(4)}, ${input.longitude.toFixed(4)} with the selected roof tilt and azimuth.`,
      verifiedAt: new Date().toISOString().slice(0, 10),
    },
  };
  setPvgisCache(cacheKey, result, PVGIS_HIT_TTL_MS);
  return result;
}
