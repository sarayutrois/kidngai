"use client";

import Link from "next/link";
import { MotionConfig, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  {
    number: "01",
    title: "ตรวจค่าไฟปัจจุบัน",
    description: "ระบุรายการเครื่องใช้ไฟฟ้าหรือบิลย้อนหลังเพื่อดูโครงสร้างโหลดจริง",
    href: "/analysis/load-data",
  },
  {
    number: "02",
    title: "เปรียบเทียบ TOU",
    description: "เช็กความคุ้มค่าของการเปลี่ยนมิเตอร์และการย้ายโหลดไปช่วง Off-Peak",
    href: "/analysis/scenarios",
  },
  {
    number: "03",
    title: "ประเมิน Solar",
    description: "คำนวณขนาดระบบ On-grid ที่พอดีกับหลังคาและระยะเวลาคืนทุน",
    href: "/analysis/solar",
  },
];

export function WorkflowSteps({ className }: { className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <div
        aria-label="ขั้นตอนการทำงาน 3 ขั้น"
        className={cn("grid gap-6 md:grid-cols-3 md:gap-8", className)}
      >
        {steps.map((step, index) => (
          <motion.div
            key={step.number}
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{
              type: "spring",
              stiffness: 290,
              damping: 22,
              delay: index * 0.09,
            }}
            whileHover={{ y: -4, scale: 1.01 }}
          >
            <Link
              href={step.href}
              className="group flex h-full flex-col justify-between rounded-[24px] border border-border/80 bg-card/75 p-6 shadow-md backdrop-blur-xl transition-colors hover:border-primary/60 focus:outline-none focus:ring-2 focus:ring-ring dark:border-white/[0.1] dark:bg-[#172028]/75 dark:hover:border-[#F17837]/60"
            >
              <div>
                <span className="inline-flex items-center rounded-lg border border-border bg-muted px-2.5 py-0.5 font-mono text-xs font-medium tracking-widest text-muted-foreground transition-colors group-hover:border-[#F17837]/40 group-hover:text-primary dark:border-white/10 dark:bg-[#10171D]">
                  {step.number}
                </span>
                <h3 className="mt-4 flex items-center justify-between text-lg font-semibold tracking-tight text-card-foreground">
                  <span>{step.title}</span>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </MotionConfig>
  );
}
