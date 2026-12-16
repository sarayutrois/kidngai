"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  ChevronRight,
  FileSpreadsheet,
  HelpCircle,
  Home,
  Menu,
  ReceiptText,
  SunMedium,
  X,
  Zap,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { FontSizeToggle } from "@/components/font-size-toggle";
import { AnalysisProgress } from "@/components/analysis-progress";
import {
  AnalysisSessionDialog,
  StartNewAnalysisButton,
} from "@/components/analysis-session-dialog";
import { SampleBillNotice } from "@/components/sample-bill-notice";
import {
  SmartHomeHeaderTrigger,
  SmartHomeLivePanel,
} from "@/components/smart-home-live-panel";
import { productConfig } from "@/lib/product-config";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  matchPrefix?: string;
  icon: typeof Home;
  exact?: boolean;
};

const navigationItems: NavItem[] = [
  { label: "หน้าแรก", href: "/", icon: Home, exact: true },
  { label: "ข้อมูลค่าไฟ", href: "/analysis/load-data", icon: ReceiptText },
  { label: "เปรียบเทียบ TOU", href: "/analysis/scenarios", icon: BarChart3 },
  {
    label: "ประเมิน Solar",
    href: "/analysis/solar/config",
    matchPrefix: "/analysis/solar",
    icon: SunMedium,
  },
  { label: "รายงาน", href: "/analysis/reports", icon: FileSpreadsheet },
];

const breadcrumbLabels: Array<{ href: string; label: string }> = [
  { href: "/analysis/load-data/appliances", label: "สร้างรูปแบบการใช้ไฟ" },
  { href: "/analysis/load-data/dashboard", label: "ตรวจสอบข้อมูล" },
  { href: "/analysis/load-data/bills", label: "บิลค่าไฟ" },
  { href: "/analysis/load-data/import", label: "นำเข้าข้อมูลมิเตอร์" },
  { href: "/analysis/load-data", label: "ข้อมูลค่าไฟ" },
  { href: "/analysis/scenarios", label: "เปรียบเทียบ TOU" },
  { href: "/analysis/solar/config", label: "ตั้งค่าสมมติฐาน" },
  { href: "/analysis/solar", label: "ประเมิน Solar" },
  { href: "/analysis/reports", label: "รายงาน" },
  { href: "/analysis/new", label: "เริ่มวิเคราะห์" },
  { href: "/analysis/tariff", label: "ตรวจสอบค่าไฟ" },
];

function isItemActive(pathname: string, item: NavItem) {
  if (item.exact) {
    return pathname === item.href;
  }
  const prefix = item.matchPrefix ?? item.href;
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function breadcrumbFor(pathname: string) {
  const matches = breadcrumbLabels
    .filter(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    )
    .sort((a, b) => a.href.length - b.href.length);

  return [{ href: "/", label: "หน้าแรก" }, ...matches];
}

export function PageContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("mx-auto w-full max-w-7xl px-4 md:px-6 lg:px-8", className)}
    >
      {children}
    </div>
  );
}

export function Breadcrumbs() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  const items = breadcrumbFor(pathname);

  return (
    <nav
      aria-label="เส้นทางการนำทาง"
      className="flex min-h-9 items-center gap-1 overflow-hidden py-1 text-xs text-muted-foreground"
    >
      {items.map((item, index) => (
        <span
          key={`${item.href}-${index}`}
          className={cn(
            "flex items-center gap-1",
            index === items.length - 1 ? "min-w-0" : "shrink-0",
          )}
        >
          {index > 0 ? (
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          ) : null}
          {index === items.length - 1 ? (
            <span
              className="truncate font-medium text-foreground"
              aria-current="page"
            >
              {item.label}
            </span>
          ) : (
            <Link
              href={item.href}
              className="whitespace-nowrap hover:text-foreground"
            >
              {item.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Close drawer on path change
  useEffect(() => {
    setIsDrawerOpen(false);
  }, [pathname]);

  // Handle ESC key to close mobile drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDrawerOpen) {
        setIsDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen]);

  // Prevent scroll when drawer is open
  useEffect(() => {
    if (isDrawerOpen) {
      document.body.style.overflow = "hidden";
      closeButtonRef.current?.focus();
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isDrawerOpen]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        className="fixed left-4 top-3 z-[100] -translate-y-20 rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background shadow-lg transition focus:translate-y-0"
        href="#main-content"
      >
        ข้ามไปเนื้อหาหลัก
      </a>

      {/* Unified Floating Glass Pill Navbar (single <header> across desktop & mobile) */}
      <div className="sticky top-0 z-50 px-3 pt-3 pb-1 sm:px-4 print:hidden">
        <header className="mx-auto flex h-14 w-full max-w-[1380px] items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card/85 px-3 shadow-[0_12px_36px_rgba(0,0,0,0.12)] backdrop-blur-2xl dark:border-white/15 dark:bg-[#161D20]/85 dark:shadow-[0_16px_42px_rgba(0,0,0,0.45)] md:px-5">
          {/* Left: Mobile drawer button + Brand Mark */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              aria-label={isDrawerOpen ? "ปิดเมนู" : "เปิดเมนู"}
              aria-expanded={isDrawerOpen}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/80 text-foreground hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring dark:border-white/15 dark:hover:bg-white/10 lg:hidden"
              onClick={() => setIsDrawerOpen(true)}
              type="button"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>
            <Link
              href="/"
              className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl p-1 -m-1 focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label={`${productConfig.name} ${productConfig.thaiName}`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-foreground/10 text-foreground ring-1 ring-border/70 transition group-hover:bg-primary group-hover:text-white dark:bg-white/10 dark:ring-white/15">
                <Zap className="h-4 w-4 fill-current" />
              </span>
              <span className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
                {productConfig.name}
              </span>
            </Link>
          </div>

          {/* Center: Clean Single-Line Navigation (5 items in nav[aria-label="เมนูหลัก"] > div) */}
          <nav
            aria-label="เมนูหลัก"
            className="hidden lg:flex shrink-0 items-center gap-0.5 xl:gap-1"
          >
            {navigationItems.map((item) => {
              const active = isItemActive(pathname, item);
              return (
                <div key={item.href} className="shrink-0">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[13px] transition focus:outline-none focus:ring-2 focus:ring-ring xl:px-3.5 xl:text-sm",
                      active
                        ? "bg-foreground/10 font-semibold text-foreground dark:bg-white/12 dark:text-white"
                        : "font-medium text-muted-foreground hover:bg-foreground/5 hover:text-foreground dark:text-white/70 dark:hover:bg-white/[0.06] dark:hover:text-white",
                    )}
                  >
                    <span>{item.label}</span>
                  </Link>
                </div>
              );
            })}
          </nav>

          {/* Right: Quiet Utilities + Primary Solar Orange CTA */}
          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href="/analysis/tariff"
              title="ช่วยเหลือและข้อมูลอัตราค่าไฟ"
              aria-label="อัตราค่าไฟและสูตรคำนวณ"
              className={cn(
                "hidden sm:inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-ring",
                pathname === "/analysis/tariff"
                  ? "bg-foreground/10 text-foreground dark:bg-white/12 dark:text-white"
                  : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white",
              )}
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xl:inline">อัตราค่าไฟ</span>
            </Link>
            {pathname.startsWith("/analysis") ? (
              <div className="hidden xl:block">
                <SmartHomeHeaderTrigger />
              </div>
            ) : null}
            <FontSizeToggle />
            <ThemeToggle />
            {pathname.startsWith("/analysis") ? (
              <div className="hidden sm:block">
                <StartNewAnalysisButton />
              </div>
            ) : (
              <Link
                href="/analysis/load-data/appliances"
                className="hidden sm:inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-[#F17837] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#FF8847] focus:outline-none focus:ring-2 focus:ring-ring"
              >
                เริ่มวิเคราะห์
              </Link>
            )}
          </div>
        </header>
      </div>

      {/* Mobile Navigation Drawer */}
      {isDrawerOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm transition-opacity"
            onClick={() => setIsDrawerOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={drawerRef}
            aria-modal="true"
            aria-label="เมนูหลักบนมือถือ"
            role="dialog"
            className="relative z-50 flex h-full w-4/5 max-w-xs flex-col justify-between border-r border-border bg-card p-5 text-foreground shadow-float dark:border-white/12 dark:bg-[#1C2326]"
          >
            <div>
              <div className="flex items-center justify-between border-b border-border pb-4 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F17837] text-white">
                    <Zap className="h-4 w-4 fill-current" />
                  </span>
                  <div>
                    <span className="text-base font-bold text-foreground">
                      {productConfig.name}
                    </span>
                    <span className="ml-1.5 text-xs font-medium text-primary">
                      {productConfig.thaiName}
                    </span>
                  </div>
                </div>
                <button
                  ref={closeButtonRef}
                  aria-label="ปิดเมนู"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  onClick={() => setIsDrawerOpen(false)}
                  type="button"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav aria-label="เมนูหลักบนมือถือ" className="mt-4 space-y-1">
                {navigationItems.map((item) => {
                  const active = isItemActive(pathname, item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsDrawerOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-ring",
                        active
                          ? "bg-primary/15 font-semibold text-primary"
                          : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <item.icon
                        aria-hidden="true"
                        className={cn(
                          "h-[18px] w-[18px] shrink-0",
                          active ? "text-primary" : "text-muted-foreground",
                        )}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-border pt-4 dark:border-white/10">
              <Link
                href="/analysis/tariff"
                onClick={() => setIsDrawerOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <HelpCircle className="h-4 w-4 shrink-0 text-primary" />
                <span>ช่วยเหลือและข้อมูลค่าไฟ</span>
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {pathname !== "/" ? (
          <div className="mx-auto flex w-full max-w-[1380px] flex-wrap items-center justify-between gap-2 px-4 pt-3 md:px-6 print:hidden">
            <Breadcrumbs />
            {pathname.startsWith("/analysis") ? (
              <div className="sm:hidden">
                <StartNewAnalysisButton />
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Global Dialogs and Progress indicators */}
        <AnalysisProgress />
        <AnalysisSessionDialog />

        {pathname.startsWith("/analysis") ? (
          <div className="mx-auto w-full max-w-[1380px] px-4 pt-3 md:px-6">
            <SampleBillNotice />
          </div>
        ) : null}

        {/* Main Content Canvas */}
        <div
          className="content-enter flex-1 pb-16"
          id="main-content"
          tabIndex={-1}
        >
          {children}
        </div>
      </div>

      {/* Interactive Glassmorphic Smart Home Energy HUD (available across all viewports) */}
      <SmartHomeLivePanel />
    </div>
  );
}
