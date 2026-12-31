import { NextResponse, type NextRequest } from "next/server";
import { getAccessMode } from "@/lib/access-mode";
import {
  isAuthEnabled,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Never gate bot REST API (/api/v1/* uses x-api-key auth), auth, settings check, or static routes
  if (
    pathname.startsWith("/api/v1/") ||
    pathname.startsWith("/api/auth/") ||
    pathname === "/api/settings/access-mode" ||
    pathname === "/login" ||
    pathname.startsWith("/_next/") ||
    pathname === "/icon.svg" ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // If APP_PASSWORD is not configured yet, allow access without crashing
  if (!isAuthEnabled()) {
    return NextResponse.next();
  }

  // Check live Public / Private toggle from Supabase
  const mode = await getAccessMode();
  if (mode === "public") {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const valid = await verifySessionToken(token);

  if (valid) {
    return NextResponse.next();
  }

  // Protect internal web API routes with 401 JSON
  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { status: "error", error: "Unauthorized" },
      { status: 401 }
    );
  }

  // Redirect unauthenticated browsers to /login
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  if (pathname !== "/") {
    loginUrl.searchParams.set("next", pathname);
  }
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|favicon.ico).*)"],
};
