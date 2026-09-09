import type { Metadata } from "next";
import { Inter, Prompt } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { FontSizeProvider } from "@/components/font-size-provider";
import { AppShell } from "@/components/app-shell";
import { WebVitalsReporter } from "@/components/web-vitals-reporter";
import { productConfig } from "@/lib/product-config";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const prompt = Prompt({
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["thai"],
  variable: "--font-prompt",
});

export const metadata: Metadata = {
  title: `${productConfig.name} (${productConfig.thaiName})`,
  description: productConfig.tagline,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="th"
      className={`${inter.variable} ${prompt.variable}`}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          disableTransitionOnChange
        >
          <FontSizeProvider>
            <WebVitalsReporter />
            <AppShell>{children}</AppShell>
          </FontSizeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
