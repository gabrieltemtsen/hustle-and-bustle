import { cookies } from "next/headers";
import { createHash, timingSafeEqual } from "crypto";

export const ADMIN_COOKIE = "hb_admin_session";

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "hustlebustle2026";
}

function getSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || `hb-session-${getAdminPassword()}`;
}

export function hashPassword(password: string): string {
  return createHash("sha256").update(`${password}:${getSessionSecret()}`).digest("hex");
}

export function verifyAdminPassword(password: string): boolean {
  const expected = hashPassword(getAdminPassword());
  const actual = hashPassword(password);
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
  } catch {
    return false;
  }
}

export function createAdminToken(): string {
  return createHash("sha256")
    .update(`${getAdminPassword()}:${getSessionSecret()}:ok`)
    .digest("hex");
}

export function isValidAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  const expected = createAdminToken();
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
  } catch {
    return false;
  }
}

export function isAdminAuthenticated(): boolean {
  const cookieStore = cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  return isValidAdminToken(token);
}
