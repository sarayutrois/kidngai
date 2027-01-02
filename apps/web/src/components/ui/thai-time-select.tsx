"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  buildThaiTimeOptions,
  formatThaiTime,
  normalizeThaiTimeValue,
  type ThaiTimeOption,
} from "./thai-time-options";

export { buildThaiTimeOptions, formatThaiTime, type ThaiTimeOption };

export function ThaiTimeSelect({
  value,
  onChange,
  disabled = false,
  ariaLabel,
  stepMinutes = 30,
  variant = "default",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
  stepMinutes?: 15 | 30;
  variant?: "default" | "dark";
  className?: string;
}) {
  const normalizedValue = normalizeThaiTimeValue(value) ?? "00:00";
  const options = useMemo(
    () => buildThaiTimeOptions(normalizedValue, stepMinutes),
    [normalizedValue, stepMinutes],
  );

  return (
    <select
      aria-label={ariaLabel}
      disabled={disabled}
      value={normalizedValue}
      onChange={(event) => onChange(event.target.value)}
      className={cn(
        variant === "dark"
          ? "h-8 w-full min-w-0 rounded-lg border border-white/15 bg-white/10 px-2 text-xs font-medium tabular-nums text-white focus:border-[#F17837] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          : "h-10 w-full min-w-0 rounded-md border border-input bg-background px-2 text-xs font-medium tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    >
      {options.map((opt) => (
        <option
          key={opt.value}
          value={opt.value}
          className={
            variant === "dark"
              ? "bg-stone-900 text-white"
              : "bg-background text-foreground"
          }
        >
          {opt.label}
        </option>
      ))}
    </select>
  );
}
