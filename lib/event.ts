export const EVENT = {
  brand: "Hustle & Bustle",
  name: "The Surge",
  edition: "0.2",
  themeLabel: "Theme yet to be confirmed",
  dateLabel: "29 December 2026",
  dateISO: "2026-12-29",
  timeLabel: "4:00 PM",
  doorsLabel: "Doors open 4 PM",
  venueLabel: "Venue TBA",
  cityLabel: "Jos, Nigeria",
  tagline: "The night is loading. Tickets are live.",
  description:
    "Hustle & Bustle returns for The Surge — tickets and tables for 29 December. Theme drop coming soon.",
} as const;

export const PAYMENT = {
  accountNumber: "4801372882",
  accountName: "GILIP SOLUTIONS",
  bankName: "Moniepoint MFB",
} as const;

export type TicketCategory = "regular" | "cocktail" | "table5" | "table10";

export type TicketTier = {
  id: TicketCategory;
  name: string;
  shortName: string;
  price: number;
  currency: "NGN";
  kind: "ticket" | "table";
  capacity: number;
  description: string;
  perks: string[];
  highlight?: boolean;
};

export const TICKET_TIERS: TicketTier[] = [
  {
    id: "regular",
    name: "Regular",
    shortName: "Regular",
    price: 5000,
    currency: "NGN",
    kind: "ticket",
    capacity: 1,
    description: "Standard entry to The Surge.",
    perks: ["Door entry", "Main floor access", "Bar access"],
  },
  {
    id: "cocktail",
    name: "Ticket + Cocktail",
    shortName: "Cocktail",
    price: 10000,
    currency: "NGN",
    kind: "ticket",
    capacity: 1,
    description: "Entry plus one cocktail on arrival.",
    perks: ["Door entry", "1 cocktail included", "Priority queue"],
    highlight: true,
  },
  {
    id: "table5",
    name: "Table for 5",
    shortName: "Table ×5",
    price: 100000,
    currency: "NGN",
    kind: "table",
    capacity: 5,
    description: "VIP table for five with bottle + BBQ package.",
    perks: ["VIP table", "1 Gin", "2 Mixers", "1 Shisha", "BBQ"],
  },
  {
    id: "table10",
    name: "Table for 10",
    shortName: "Table ×10",
    price: 200000,
    currency: "NGN",
    kind: "table",
    capacity: 10,
    description: "Premium VIP table for ten with full host package.",
    perks: [
      "Premium VIP table",
      "Premium bottle service",
      "Dedicated waiter",
      "Best view",
    ],
  },
];

export function getTier(id: string): TicketTier | undefined {
  return TICKET_TIERS.find((t) => t.id === id);
}

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}
