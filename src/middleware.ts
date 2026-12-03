import { NextRequest, NextResponse } from "next/server";
import { isProtectedCandidatePath } from "./lib/routing";

const SESSION_COOKIE_NAME = "examprofile_session";

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasCookie = Boolean(req.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (isProtectedCandidatePath(pathname) && !hasCookie) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  const res = NextResponse.next();
  if (isProtectedCandidatePath(pathname) || pathname.startsWith("/admin")) {
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.headers.set("Pragma", "no-cache");
  }
  return res;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/notifications/:path*",
    "/jobs/:path*",
    "/eligibility/:path*",
    "/calendar/:path*",
    "/syllabus/:path*",
    "/intelligence/:path*",
    "/applications/:path*",
    "/documents/:path*",
    "/my-jobs/:path*",
    "/workspace/:path*",
    "/settings/:path*",
    "/admin/:path*",
  ],
};
