"use client";

import { useFontSize, type FontSize } from "@/components/font-size-provider";
import { cn } from "@/lib/utils";

const sizes: Array<{
  key: FontSize;
  label: string;
  display: string;
  sizeClass: string;
}> = [
  {
    key: "normal",
    label: "ขนาดตัวอักษรปกติ (16px)",
    display: "ก",
    sizeClass: "text-xs font-normal",
  },
  {
    key: "medium",
    label: "ขนาดตัวอักษรปานกลาง (18px)",
    display: "ก",
    sizeClass: "text-sm font-semibold",
  },
  {
    key: "large",
    label: "ขนาดตัวอักษรใหญ่ (20px)",
    display: "ก",
    sizeClass: "text-base font-bold",
  },
];

export function FontSizeToggle({ className }: { className?: string }) {
  const { fontSize, setFontSize } = useFontSize();

  return (
    <div
      aria-label="ตัวเลือกขนาดตัวอักษร"
      className={cn("flex items-center gap-1.5", className)}
      role="radiogroup"
    >
      <span className="hidden text-[11px] font-medium text-muted-foreground xl:inline">
        ขนาดอักษร
      </span>
      <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
        {sizes.map((s) => {
          const isActive = fontSize === s.key;
          return (
            <button
              aria-label={s.label}
              aria-checked={isActive}
              role="radio"
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-md transition focus:outline-none focus:ring-2 focus:ring-ring",
                s.sizeClass,
                isActive
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
              key={s.key}
              onClick={() => setFontSize(s.key)}
              type="button"
            >
              {s.display}
            </button>
          );
        })}
      </div>
    </div>
  );
}
