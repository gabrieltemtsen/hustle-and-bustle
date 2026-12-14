import { NextResponse } from "next/server";

// Admin auth is handled client-side via Convex + sessionStorage.
// Keep middleware as a no-op so Edge crypto/cookie auth does not block pages.
export function middleware() {
  return NextResponse.next();
}

export const config = {
  matcher: [],
};
