import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ADMIN_COOKIE = "hb_admin_session";

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "hustlebustle2026";
}

function getSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || `hb-session-${getAdminPassword()}`;
}

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function createAdminToken(): Promise<string> {
  return sha256Hex(`${getAdminPassword()}:${getSessionSecret()}:ok`);
}

async function isValidAdminToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const expected = await createAdminToken();
  if (expected.length !== token.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i += 1) {
    mismatch |= expected.charCodeAt(i) ^ token.charCodeAt(i);
  }
  return mismatch === 0;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected =
    pathname.startsWith("/admin/dashboard") ||
    pathname.startsWith("/admin/check-in");

  if (!isProtected) return NextResponse.next();

  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (await isValidAdminToken(token)) return NextResponse.next();

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/admin";
  loginUrl.search = "";
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/dashboard/:path*", "/admin/check-in/:path*"],
};
