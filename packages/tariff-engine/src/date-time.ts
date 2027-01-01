const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
const bangkokPartsCache = new Map<string, BangkokDateTimeParts>();
const timeToMinuteCache = new Map<string, number>();

export type BangkokDateTimeParts = {
  date: string;
  time: string;
  dayOfWeek: number;
  minuteOfDay: number;
};

export function getBangkokParts(timestamp: string): BangkokDateTimeParts {
  const cached = bangkokPartsCache.get(timestamp);
  if (cached) {
    return cached;
  }

  const ms = Date.parse(timestamp);
  if (Number.isNaN(ms)) {
    throw new Error(`Invalid timestamp: ${timestamp}`);
  }

  // Asia/Bangkok is fixed UTC+7 with no DST
  const d = new Date(ms + BANGKOK_OFFSET_MS);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const hour = d.getUTCHours();
  const minute = d.getUTCMinutes();
  const second = d.getUTCSeconds();

  const mm = month < 10 ? `0${month}` : `${month}`;
  const dd = day < 10 ? `0${day}` : `${day}`;
  const hh = hour < 10 ? `0${hour}` : `${hour}`;
  const mi = minute < 10 ? `0${minute}` : `${minute}`;
  const ss = second < 10 ? `0${second}` : `${second}`;

  const result: BangkokDateTimeParts = {
    date: `${year}-${mm}-${dd}`,
    time: `${hh}:${mi}:${ss}`,
    dayOfWeek: d.getUTCDay(),
    minuteOfDay: hour * 60 + minute,
  };
  if (bangkokPartsCache.size > 50_000) {
    bangkokPartsCache.clear();
  }
  bangkokPartsCache.set(timestamp, result);
  return result;
}

export function getDateKey(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  return getBangkokParts(value).date;
}

export function parseTimeToMinuteOfDay(time: string): number {
  const cached = timeToMinuteCache.get(time);
  if (cached !== undefined) {
    return cached;
  }

  const match = /^([01]\d|2[0-4]):([0-5]\d)$/.exec(time);
  if (!match) {
    throw new Error(`Invalid time value: ${time}`);
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour === 24 && minute !== 0) {
    throw new Error(`Invalid 24-hour time value: ${time}`);
  }

  const result = hour * 60 + minute;
  timeToMinuteCache.set(time, result);
  return result;
}

export function isDateInRange(
  targetDate: string,
  effectiveFrom: string,
  effectiveTo: string | null,
): boolean {
  const target = getDateKey(targetDate);
  const start = getDateKey(effectiveFrom);
  const end = effectiveTo ? getDateKey(effectiveTo) : null;

  return target >= start && (end === null || target <= end);
}

export function isMinuteInRange(
  minuteOfDay: number,
  startTime: string,
  endTime: string,
): boolean {
  const start = parseTimeToMinuteOfDay(startTime);
  const end = parseTimeToMinuteOfDay(endTime);

  if (start === end) {
    return true;
  }

  if (start < end) {
    return minuteOfDay >= start && minuteOfDay < end;
  }

  return minuteOfDay >= start || minuteOfDay < end;
}
