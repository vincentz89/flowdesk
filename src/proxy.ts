import { NextResponse } from "next/server";
import { auth, isAuthorizedAdminEmail } from "@/lib/auth/auth";

export const proxy = auth((req) => {
  const isDashboardRoute = req.nextUrl.pathname.startsWith("/dashboard");
  if (!isDashboardRoute) {
    return NextResponse.next();
  }

  const email = req.auth?.user?.email;
  if (!isAuthorizedAdminEmail(email)) {
    const signInUrl = new URL("/api/auth/signin", req.nextUrl.origin);
    signInUrl.searchParams.set("callbackUrl", req.nextUrl.pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*"],
};