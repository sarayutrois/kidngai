"use client";

import Link from "next/link";
import { ArrowRight, Clock, FileText, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  {
    number: "1",
    numColor: "bg-[#F97316] text-white",
    title: "ตรวจค่าไฟปัจจุบัน",
    description: "ดูว่าค่าไฟของคุณมาจากอะไร",
    icon: FileText,
    iconColor: "text-amber-600 bg-amber-500/10",
    href: "/analysis/load-data",
  },
  {
    number: "2",
    numColor: "bg-[#0284C7] text-white",
    title: "เปรียบเทียบ TOU",
    description: "ดูว่าการเปลี่ยนช่วงเวลาใช้ไฟช่วยประหยัดได้หรือไม่",
    icon: Clock,
    iconColor: "text-sky-600 bg-sky-500/10",
    href: "/analysis/scenarios",
  },
  {
    number: "3",
    numColor: "bg-[#16A34A] text-white",
    title: "ประเมิน Solar",
    description: "ดูขนาดระบบและระยะคืนทุนเบื้องต้น",
    icon: Sun,
    iconColor: "text-emerald-600 bg-emerald-500/10",
    href: "/analysis/solar",
  },
];

export function WorkflowSteps({ className }: { className?: string }) {
  return (
    <div
      aria-label="ขั้นตอนการทำงาน 3 ขั้น"
      className={cn(
        "grid gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr] items-center",
        className,
      )}
    >
      {steps.map((step, index) => (
        <div key={step.number} className="contents">
          <Link
            href={step.href}
            className="group flex items-start gap-4 rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-bold shadow-sm",
                step.numColor,
              )}
            >
              {step.number}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className={cn("p-1 rounded-lg", step.iconColor)}>
                  <step.icon className="h-4 w-4" />
                </span>
                <h3 className="font-bold text-foreground text-base tracking-tight group-hover:text-primary transition">
                  {step.title}
                </h3>
              </div>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {step.description}
              </p>
            </div>
          </Link>

          {index < steps.length - 1 ? (
            <div className="hidden md:flex justify-center text-primary/60">
              <ArrowRight className="h-6 w-6" />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
