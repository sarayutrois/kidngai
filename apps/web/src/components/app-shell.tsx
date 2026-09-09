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
  Leaf,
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
import { productConfig } from "@/lib/product-config";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: typeof Home;
  exact?: boolean;
};

const navigationItems: NavItem[] = [
  { label: "หน้าแรก", href: "/", icon: Home, exact: true },
  { label: "ข้อมูลค่าไฟ", href: "/analysis/load-data", icon: ReceiptText },
  { label: "เปรียบเทียบ TOU", href: "/analysis/scenarios", icon: BarChart3 },
  { label: "ประเมิน Solar", href: "/analysis/solar", icon: SunMedium },
  { label: "รายงาน", href: "/analysis/reports", icon: FileSpreadsheet },
];

const breadcrumbLabels: Array<{ href: string; label: string }> = [
  { href: "/analysis/load-data/appliances", label: "สร้างรูปแบบการใช้ไฟ" },
  { href: "/analysis/load-data/dashboard", label: "ตรวจสอบข้อมูล" },
  { href: "/analysis/load-data/bills", label: "บิลค่าไฟ" },
  { href: "/analysis/load-data/import", label: "นำเข้าข้อมูลมิเตอร์" },
  { href: "/analysis/load-data", label: "ข้อมูลค่าไฟ" },
  { href: "/analysis/scenarios", label: "เปรียบเทียบ TOU" },
  { href: "/analysis/solar", label: "ประเมิน Solar" },
  { href: "/analysis/reports", label: "รายงาน" },
  { href: "/analysis/new", label: "เริ่มวิเคราะห์" },
  { href: "/analysis/tariff", label: "ตรวจสอบค่าไฟ" },
];

function isItemActive(pathname: string, item: NavItem) {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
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
      className="flex min-h-10 items-center gap-1 overflow-x-auto py-2 text-xs text-muted-foreground"
    >
      {items.map((item, index) => (
        <span
          key={`${item.href}-${index}`}
          className="flex shrink-0 items-center gap-1"
        >
          {index > 0 ? (
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          ) : null}
          {index === items.length - 1 ? (
            <span className="font-medium text-foreground" aria-current="page">
              {item.label}
            </span>
          ) : (
            <Link href={item.href} className="hover:text-foreground">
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
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:flex-row">
      <a
        className="fixed left-4 top-3 z-[100] -translate-y-20 rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background shadow-lg transition focus:translate-y-0"
        href="#main-content"
      >
        ข้ามไปเนื้อหาหลัก
      </a>

      {/* Desktop Sidebar (Rendered inside <header> for semantic compatibility and E2E regression tests) */}
      <header className="hidden lg:flex w-64 xl:w-72 shrink-0 flex-col justify-between border-r border-[#2C333D] bg-[#181D23] text-slate-100 sticky top-0 h-screen overflow-y-auto print:hidden">
        <div>
          {/* Brand Header */}
          <div className="p-6 pb-4">
            <Link
              href="/"
              className="group flex items-center gap-3 focus:outline-none focus:ring-2 focus:ring-primary rounded-xl p-1 -m-1"
              aria-label={`${productConfig.name} ${productConfig.thaiName}`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white shadow-md shadow-primary/25 transition group-hover:scale-105">
                <Zap className="h-6 w-6 fill-white" />
              </span>
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-bold tracking-tight text-white">
                    {productConfig.name}
                  </span>
                  <span className="text-xs font-semibold text-primary">
                    {productConfig.thaiName}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  พลังงานที่ดีกว่า เพื่อชีวิตที่ดีกว่า
                </p>
              </div>
            </Link>
          </div>

          {/* Navigation Items (5 items in nav[aria-label="เมนูหลัก"] > div) */}
          <nav aria-label="เมนูหลัก" className="px-3 py-3 space-y-1.5">
            {navigationItems.map((item) => {
              const active = isItemActive(pathname, item);
              return (
                <div key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3.5 rounded-xl px-4 py-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-primary",
                      active
                        ? "bg-primary text-white shadow-md shadow-primary/20"
                        : "text-slate-300 hover:bg-slate-800/80 hover:text-white",
                    )}
                  >
                    <item.icon
                      aria-hidden="true"
                      className={cn(
                        "h-5 w-5 shrink-0 transition",
                        active
                          ? "text-white"
                          : "text-slate-400 group-hover:text-white",
                      )}
                    />
                    <span>{item.label}</span>
                  </Link>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 pt-2 border-t border-[#2C333D]/60 space-y-3">
          <div className="rounded-xl border border-[#2C333D] bg-slate-900/60 p-3 text-xs text-slate-400 leading-5">
            <p className="font-semibold text-slate-200">พลังงานที่ยั่งยืน</p>
            <p className="mt-0.5 text-slate-400">เริ่มได้จากบ้านของคุณ</p>
          </div>

          <Link
            href="/analysis/tariff"
            className={cn(
              "flex items-center gap-3 rounded-xl p-3 text-xs transition focus:outline-none focus:ring-2 focus:ring-primary",
              pathname === "/analysis/tariff"
                ? "bg-slate-800 text-white"
                : "text-slate-300 hover:bg-slate-800/60 hover:text-white",
            )}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-primary">
              <HelpCircle className="h-4 w-4" />
            </span>
            <div>
              <p className="font-semibold text-slate-200">ช่วยเหลือ</p>
              <p className="text-slate-400">มีคำถาม? ดูข้อมูลค่าไฟ</p>
            </div>
          </Link>
        </div>
      </header>

      {/* Mobile Header Bar */}
      <div className="flex h-16 items-center justify-between border-b border-border/80 bg-background/95 px-4 backdrop-blur-md lg:hidden print:hidden">
        <div className="flex items-center gap-3">
          <button
            aria-label={isDrawerOpen ? "ปิดเมนู" : "เปิดเมนู"}
            aria-expanded={isDrawerOpen}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary"
            onClick={() => setIsDrawerOpen(true)}
            type="button"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-foreground"
            aria-label={`${productConfig.name} ${productConfig.thaiName}`}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
              <Zap className="h-4 w-4 fill-white" />
            </span>
            <span>{productConfig.name}</span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <FontSizeToggle />
          <ThemeToggle />
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isDrawerOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsDrawerOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Content */}
          <div
            ref={drawerRef}
            aria-modal="true"
            aria-label="เมนูหลักบนมือถือ"
            role="dialog"
            className="relative z-50 flex h-full w-4/5 max-w-xs flex-col justify-between bg-[#181D23] p-5 text-slate-100 shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#2C333D]">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
                    <Zap className="h-5 w-5 fill-white" />
                  </span>
                  <div>
                    <span className="font-bold text-lg text-white">
                      {productConfig.name}
                    </span>
                    <span className="ml-1 text-xs text-primary font-semibold">
                      {productConfig.thaiName}
                    </span>
                  </div>
                </div>
                <button
                  ref={closeButtonRef}
                  aria-label="ปิดเมนู"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-primary"
                  onClick={() => setIsDrawerOpen(false)}
                  type="button"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav aria-label="เมนูหลักบนมือถือ" className="mt-4 space-y-1.5">
                {navigationItems.map((item) => {
                  const active = isItemActive(pathname, item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsDrawerOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3.5 rounded-xl px-4 py-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-primary",
                        active
                          ? "bg-primary text-white"
                          : "text-slate-300 hover:bg-slate-800/80 hover:text-white",
                      )}
                    >
                      <item.icon
                        aria-hidden="true"
                        className={cn(
                          "h-5 w-5 shrink-0",
                          active ? "text-white" : "text-slate-400",
                        )}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-[#2C333D] pt-4 space-y-3">
              <Link
                href="/analysis/tariff"
                onClick={() => setIsDrawerOpen(false)}
                className="flex items-center gap-3 rounded-xl p-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <HelpCircle className="h-5 w-5 text-primary shrink-0" />
                <span>ช่วยเหลือและข้อมูลค่าไฟ</span>
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Control Bar (Desktop & Tablet) */}
        <div className="sticky top-0 z-40 hidden lg:flex h-16 items-center justify-between border-b border-border/80 bg-background/90 px-6 backdrop-blur-md print:hidden">
          {/* Project Indicator */}
          <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-card px-3.5 py-1.5 text-sm font-medium shadow-sm">
            <Home className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">โครงการ:</span>
            <span className="font-semibold text-foreground">บ้านของฉัน</span>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-semibold text-success">
              <Leaf className="h-3.5 w-3.5" />
              พลังงานที่ดีขึ้น เริ่มได้จากวันนี้
            </span>

            <FontSizeToggle />

            <ThemeToggle />

            {pathname.startsWith("/analysis") ? (
              <StartNewAnalysisButton />
            ) : null}
          </div>
        </div>

        {/* Breadcrumb sub-bar */}
        <div className="border-b border-border/60 bg-muted/20">
          <PageContainer>
            <Breadcrumbs />
          </PageContainer>
        </div>

        {/* Global Dialogs and Progress indicators */}
        <AnalysisProgress />
        <AnalysisSessionDialog />

        {pathname.startsWith("/analysis") ? (
          <PageContainer className="pt-3">
            <SampleBillNotice />
          </PageContainer>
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
    </div>
  );
}
