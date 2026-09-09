import { NextRequest, NextResponse } from "next/server";
import { disabledAnalysisModule, productFeatures } from "@/lib/product-config";

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const disabledModule = disabledAnalysisModule(pathname);
  if (disabledModule) {
    const unavailableUrl = new URL("/analysis/unavailable", request.url);
    unavailableUrl.searchParams.set("module", disabledModule);
    return NextResponse.redirect(unavailableUrl);
  }

  if (
    !productFeatures.cloudWorkspaces &&
    /^\/analysis\/projects(?:\/|$)/.test(pathname)
  ) {
    const unavailableUrl = new URL("/analysis/unavailable", request.url);
    unavailableUrl.searchParams.set("module", "cloudWorkspaces");
    return NextResponse.redirect(unavailableUrl);
  }

  if (
    (!productFeatures.battery && pathname.startsWith("/api/battery/")) ||
    (!productFeatures.ev && pathname.startsWith("/api/ev/"))
  ) {
    return NextResponse.json(
      {
        error: "feature_unavailable",
        message: "ฟีเจอร์นี้กำลังปรับปรุงและยังไม่เปิดให้ใช้งาน",
      },
      { status: 404 },
    );
  }
  const token = process.env.ADMIN_ACCESS_TOKEN?.trim();
  if (!pathname.startsWith("/admin")) return NextResponse.next();

  if (!token) {
    return new NextResponse("Admin route is not configured.", {
      status: 404,
    });
  }

  const providedToken =
    request.headers.get("x-admin-token") ??
    request.cookies.get("admin_access_token")?.value;

  if (providedToken !== token) {
    return new NextResponse("Admin authentication required.", {
      status: 401,
      headers: {
        "WWW-Authenticate": "Bearer",
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/analysis/battery/:path*",
    "/analysis/ev/:path*",
    "/analysis/ecosystem/:path*",
    "/analysis/projects/:path*",
    "/api/battery/:path*",
    "/api/ev/:path*",
  ],
};
