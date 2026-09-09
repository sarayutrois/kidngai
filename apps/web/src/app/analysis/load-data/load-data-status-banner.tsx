"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Sparkles,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { readStoredBillWorkspace } from "@/lib/local-bill-workspace";
import { readLocalLoadProfileSnapshot } from "@/lib/local-load-profile";

export function LoadDataStatusBanner() {
  const [billCount, setBillCount] = useState<number | null>(null);
  const [hasProfile, setHasProfile] = useState<boolean>(false);
  const [isSample, setIsSample] = useState<boolean>(false);
  const [peakKw, setPeakKw] = useState<number | null>(null);

  useEffect(() => {
    try {
      const storedBills = readStoredBillWorkspace();
      const count =
        storedBills && storedBills.rows
          ? storedBills.rows.filter(
              (r) =>
                r.month &&
                Number(r.energyKwh) > 0 &&
                Number(r.totalCostThb) > 0,
            ).length
          : 0;
      setBillCount(count);

      const profile = readLocalLoadProfileSnapshot();
      if (profile) {
        setHasProfile(true);
        setIsSample(Boolean(profile.isSample));
        setPeakKw(profile.peakKw ?? null);
      } else {
        setHasProfile(false);
      }
    } catch {
      setBillCount(0);
      setHasProfile(false);
    }
  }, []);

  if (billCount === null) {
    return null; // Don't render until client hydration
  }

  const hasAnyData = (billCount !== null && billCount > 0) || hasProfile;

  if (!hasAnyData) {
    return (
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 md:p-5 shadow-panel">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold text-foreground">
                พร้อมเริ่มต้นคำนวณค่าไฟ
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                เลือกวิธีระบุข้อมูลด้านล่าง: แนะนำให้เริ่มจาก{" "}
                <strong className="text-foreground font-medium">
                  กรอกข้อมูลจากบิล
                </strong>{" "}
                หรือสร้างจากเครื่องใช้ไฟฟ้าหากไม่มีบิล
              </p>
            </div>
          </div>
          <Link
            href="/analysis/load-data/bills"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
          >
            เริ่มกรอกบิลค่าไฟ <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-4 md:p-5 shadow-panel">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              สถานะข้อมูลในอุปกรณ์ของคุณ
            </span>
            {isSample ? (
              <Badge
                variant="outline"
                className="text-amber-600 border-amber-300"
              >
                ข้อมูลตัวอย่าง
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="text-emerald-600 border-emerald-300"
              >
                บันทึกในอุปกรณ์แล้ว
              </Badge>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-foreground">
            {billCount > 0 ? (
              <span className="flex items-center gap-1.5 font-medium">
                <FileText className="h-4 w-4 text-primary" />
                มีข้อมูลบิล {billCount} เดือน
              </span>
            ) : (
              <span className="text-muted-foreground text-xs">
                ยังไม่มีข้อมูลบิล
              </span>
            )}
            {hasProfile ? (
              <span className="flex items-center gap-1.5 font-medium">
                <Zap className="h-4 w-4 text-amber-500" />
                มี Load Profile {peakKw ? `(Peak ${peakKw.toFixed(1)} kW)` : ""}
              </span>
            ) : (
              <span className="text-muted-foreground text-xs">
                ยังไม่มี Load Profile ละเอียด
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/analysis/scenarios"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            ไปเปรียบเทียบ TOU <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/analysis/solar"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-medium hover:bg-muted"
          >
            ไปประเมิน Solar <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/analysis/load-data/dashboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-medium hover:bg-muted"
          >
            ดูภาพรวมข้อมูล
          </Link>
        </div>
      </div>
    </div>
  );
}
