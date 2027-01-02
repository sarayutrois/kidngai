import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const variants = {
  default:
    "bg-gradient-to-r from-[#FF8C42] via-[#F17837] to-[#EA580C] text-white shadow-[0_6px_18px_rgba(241,120,55,0.28)] hover:brightness-105",
  outline:
    "border border-border bg-card text-foreground hover:border-cyan-500/45 hover:bg-cyan-500/5 dark:border-cyan-400/20 dark:bg-[#121D2A]/85 dark:hover:border-cyan-400/45 dark:hover:bg-[#172638]",
  ghost:
    "text-muted-foreground hover:bg-muted/70 hover:text-foreground dark:hover:bg-white/[0.08]",
};

const sizes = {
  sm: "h-9 px-3 text-sm",
  default: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-base",
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: keyof typeof variants;
    size?: keyof typeof sizes;
  }
>(function Button(
  {
    className,
    variant = "default",
    size = "default",
    type = "button",
    ...props
  },
  ref,
) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition duration-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      ref={ref}
      type={type}
      {...props}
    />
  );
});
