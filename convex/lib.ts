const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const TIER_PRICES: Record<
  "regular" | "cocktail" | "table5" | "table10",
  { price: number; kind: "ticket" | "table"; capacity: number; name: string }
> = {
  regular: { price: 5000, kind: "ticket", capacity: 1, name: "Regular" },
  cocktail: {
    price: 10000,
    kind: "ticket",
    capacity: 1,
    name: "Ticket + Cocktail",
  },
  table5: { price: 100000, kind: "table", capacity: 5, name: "Table for 5" },
  table10: {
    price: 200000,
    kind: "table",
    capacity: 10,
    name: "Table for 10",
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
    throw new Error("Unauthorized");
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
