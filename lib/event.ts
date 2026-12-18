export const EVENT = {
  brand: "Hustle & Bustle",
  presenter: "Hustle & Bustle x SOHO",
  name: "Playground After Dark",
  edition: "0.3",
  themeLabel: "No sleep · No limits · No curfew",
  dateLabel: "Tuesday 29 December 2026",
  dateISO: "2026-12-29",
  timeLabel: "10:00 PM till late",
  doorsLabel: "Starts 10 PM till late",
  venueLabel: "SOHO Cocktail Bar · Opposite Three Angles Fwavei, Jos",
  tagline: "No sleep. No limits. No curfew.",
  description:
    "Hustle & Bustle x SOHO presents Playground After Dark on Tuesday 29 December. 10 PM till late at SOHO Cocktail Bar, opposite Three Angles Fwavei, Jos. Tickets and tables are open.",
  reservationContacts: [
    { name: "Lamtee", phone: "0810 495 1006" },
    { name: "Kilo", phone: "0806 779 6434" },
  ],
} as const;

export const PAYMENT = {
  accountNumber: "4801372882",
  accountName: "Gilip Solutions",
  bankName: "Moniepoint MFB",
} as const;

export type TicketCategory = "regular" | "cocktail" | "table4" | "table5" | "table8" | "table10";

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
  // Temporarily commented out while focus is on table reservations.
  // {
  //   id: "regular",
  //   name: "Regular",
  //   shortName: "Regular",
  //   price: 5000,
  //   currency: "NGN",
  //   kind: "ticket",
  //   capacity: 1,
  //   description: "Standard entry to Playground After Dark.",
  //   perks: ["Door entry", "Main floor access", "Bar access"],
  // },
  {
    id: "cocktail",
    name: "Per Person",
    shortName: "Per Person",
    price: 10000,
    currency: "NGN",
    kind: "ticket",
    capacity: 1,
    description: "Entry for one person at Playground After Dark.",
    perks: ["Door entry", "1 cocktail included", "Priority queue"],
    highlight: true,
  },
  {
    id: "table4",
    name: "Table for 4",
    shortName: "Table ×4",
    price: 30000,
    currency: "NGN",
    kind: "table",
    capacity: 4,
    description: "A table reserved for four before your arrival.",
    perks: ["Table reservation before your arrival"],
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
    id: "table8",
    name: "Table for 8",
    shortName: "Table ×8",
    price: 200000,
    currency: "NGN",
    kind: "table",
    capacity: 8,
    description: "A table reserved for eight.",
    perks: ["Table reservation for 8"],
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
