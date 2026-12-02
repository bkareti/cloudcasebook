import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, verifySessionToken } from "@/lib/auth";

/**
 * Next.js 16 proxy (formerly middleware). Gates admin pages and admin APIs on a valid
 * signed session cookie. Every server action and handler re-checks the session as well,
 * because the proxy alone doesn't protect Server Actions.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  let authorised = false;
  try {
    authorised = verifySessionToken(request.cookies.get(ADMIN_COOKIE)?.value);
  } catch {
    authorised = false; // misconfigured secret: fail closed
  }
  if (authorised) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
