const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// Mirrors lib/event.ts EVENT_STATUS. While the event is postponed, the public
// checkout is closed on the server as well as in the UI.
export const TICKET_SALES_OPEN = false;

// Mirrors lib/event.ts. Keep in sync when the event details change.
export const EVENT_EMAIL = {
  name: "Playground After Dark",
  dateLine: "Tuesday 29 December · 10 PM till late",
  venueLine: "SOHO Cocktail Bar, opposite Three Angles Fwavei, Jos",
} as const;

export const TIER_PRICES: Record<
  "regular" | "cocktail" | "table4" | "table5" | "table8" | "table10",
  { price: number; kind: "ticket" | "table"; capacity: number; name: string }
> = {
  regular: { price: 5000, kind: "ticket", capacity: 1, name: "Regular" },
  cocktail: {
    price: 10000,
    kind: "ticket",
    capacity: 1,
    name: "Per Person",
  },
  table4: { price: 30000, kind: "table", capacity: 4, name: "Table for 4" },
  table5: { price: 100000, kind: "table", capacity: 5, name: "Table for 5" },
  table8: { price: 200000, kind: "table", capacity: 8, name: "Table for 8" },
  table10: {
    price: 200000,
    kind: "table",
    capacity: 8,
    name: "Table for 8",
  },
};

function randomCode(length: number) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i]! % ALPHABET.length]!;
  }
  return out;
}

export function createOrderCode() {
  return `HB-${randomCode(6)}`;
}

export function createTicketCode() {
  return `TKT-${randomCode(8)}`;
}

export function assertAdmin(password: string) {
  const expected = process.env.ADMIN_PASSWORD || "hustlebustle2026";
  if (!password || password !== expected) {
    throw new Error("Wrong password or your session expired. Sign in again.");
  }
}

export function siteUrl() {
  return (
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000"
  );
}

export function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}
