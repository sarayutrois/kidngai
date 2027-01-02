import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border/90 bg-card/95 text-card-foreground shadow-[0_8px_28px_rgba(15,23,42,0.05)] transition-colors dark:border-cyan-400/18 dark:bg-gradient-to-b dark:from-[#121C29] dark:to-[#0C141F] dark:shadow-[0_16px_40px_rgba(0,0,0,0.42)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04]",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("p-5 pb-3 md:p-6 md:pb-3", className)} {...props} />
  );
}

export function CardTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn("text-lg font-semibold tracking-tight", className)}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("p-5 pt-0 md:p-6 md:pt-0", className)} {...props} />
  );
}
