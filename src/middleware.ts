import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth/config";
import { homeForRole, type Role } from "@/lib/auth/permissions";

const { auth } = NextAuth(authConfig);
const isDev = process.env.NODE_ENV !== "production";

function buildCsp(nonce: string): string {
  const scriptSrc = isDev
    ? `'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'`
    : `'self' 'nonce-${nonce}' 'strict-dynamic'`;
  const connectSrc = isDev ? "'self' ws: wss:" : "'self'";
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src ${connectSrc}`,
    "media-src 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "frame-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    isDev ? "" : "upgrade-insecure-requests",
  ]
    .filter(Boolean)
    .join("; ");
}

const PROTECTED_PREFIXES = ["/account", "/vendor", "/admin", "/sell"];
const AUTH_PAGES = ["/login", "/register"];

export default auth((req) => {
  const { nextUrl } = req;
  const path = nextUrl.pathname;
  const session = req.auth;
  const isLoggedIn = !!session?.user;
  const role = session?.user?.role as Role | undefined;

  let response: NextResponse | null = null;

  const isProtected = PROTECTED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
  const isAuthPage = AUTH_PAGES.includes(path);

  if (isAuthPage && isLoggedIn && role) {
    response = NextResponse.redirect(new URL(homeForRole(role), nextUrl));
  } else if (isProtected && !isLoggedIn) {
    const url = new URL("/login", nextUrl);
    url.searchParams.set("callbackUrl", path);
    response = NextResponse.redirect(url);
  } else if (isLoggedIn && role) {
    // Admin area is role-gated here (role is in the JWT). The vendor area only
    // requires login here; vendor ownership/active-status is enforced in the
    // Node-runtime vendor layout (requireActiveVendor), which reads the DB so
    // freshly-approved vendors get access without re-login.
    if (path === "/admin" || path.startsWith("/admin/")) {
      if (role !== "admin") response = NextResponse.redirect(new URL(homeForRole(role), nextUrl));
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const out = response ?? NextResponse.next({ request: { headers: requestHeaders } });
  out.headers.set("Content-Security-Policy", csp);
  return out;
});

export const config = {
  // Pages only (exclude /api so Auth.js owns its cookies — avoids CSRF dup).
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|yaml|woff|woff2)$).*)",
  ],
};
