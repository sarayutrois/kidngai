export type ThaiTimeOption = {
  value: string;
  label: string;
};

export function normalizeThaiTimeValue(raw: string | undefined): string | null {
  if (!raw) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function formatThaiTime(time: string): string {
  const normalized = normalizeThaiTimeValue(time);
  return normalized ? `${normalized} น.` : time;
}

export function buildThaiTimeOptions(
  currentValue?: string,
  stepMinutes: 15 | 30 = 30,
): ThaiTimeOption[] {
  const optionMap = new Map<string, string>();
  for (let total = 0; total < 24 * 60; total += stepMinutes) {
    const hh = String(Math.floor(total / 60)).padStart(2, "0");
    const mm = String(total % 60).padStart(2, "0");
    const value = `${hh}:${mm}`;
    optionMap.set(value, `${value} น.`);
  }

  const normalized = normalizeThaiTimeValue(currentValue);
  if (normalized && !optionMap.has(normalized)) {
    optionMap.set(normalized, `${normalized} น.`);
  }

  return Array.from(optionMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([value, label]) => ({ value, label }));
}
