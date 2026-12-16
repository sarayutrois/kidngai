import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const variants = {
  default:
    "border-primary/30 bg-primary/10 text-primary dark:border-[#F17837]/40 dark:bg-[#F17837]/15 dark:text-[#FF9E66]",
  outline:
    "border-border bg-transparent text-muted-foreground dark:border-white/15 dark:bg-white/[0.04] dark:text-[#A9B2B5]",
  success:
    "border-success/25 bg-success/10 text-success dark:border-[#3FB5A5]/40 dark:bg-[#3FB5A5]/15 dark:text-[#7CE5D7]",
  warning:
    "border-warning/30 bg-warning/10 text-amber-700 dark:border-[#EE9B36]/40 dark:bg-[#EE9B36]/15 dark:text-[#F6C57E]",
  information:
    "border-information/25 bg-information/10 text-sky-700 dark:border-white/20 dark:bg-white/[0.08] dark:text-[#E5EAEB]",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  variant?: keyof typeof variants;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
