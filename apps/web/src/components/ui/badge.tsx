import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const variants = {
  default:
    "border-orange-500/35 bg-orange-500/10 text-orange-700 dark:border-orange-400/40 dark:bg-orange-400/15 dark:text-orange-300",
  outline:
    "border-border bg-muted/40 text-muted-foreground dark:border-cyan-400/20 dark:bg-white/[0.04] dark:text-slate-300",
  success:
    "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-400/15 dark:text-emerald-300",
  warning:
    "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300",
  information:
    "border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:border-cyan-400/40 dark:bg-cyan-400/15 dark:text-cyan-300",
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
