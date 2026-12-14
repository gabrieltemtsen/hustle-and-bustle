import { formatNaira, getTier } from "./event";
import type { Order } from "./types";

function csvEscape(value: string | number | undefined | null): string {
  const raw = value == null ? "" : String(value);
  if (/[",\n]/.test(raw)) return `"${raw.replace(/"/g, '""')}"`;
  return raw;
}

export function ordersToCsv(orders: Order[]): string {
  const headers = [
    "Order Code",
    "Ticket Code",
    "Guest",
    "Email",
    "Phone",
    "Tier",
    "Quantity",
    "Total",
    "Status",
    "Source",
    "Transfer Ref",
    "Notes",
    "Created At",
    "Confirmed At",
    "Checked In At",
  ];

  const rows = orders.map((order) => {
    const tier = getTier(order.tierId);
    return [
      order.code,
      order.ticketCode,
      order.guestName,
      order.email,
      order.phone,
      tier?.name || order.tierId,
      order.quantity,
      order.total,
      order.status,
      order.source,
      order.transferRef,
      order.notes || "",
      order.createdAt,
      order.confirmedAt || "",
      order.checkedInAt || "",
    ]
      .map(csvEscape)
      .join(",");
  });

  return [headers.join(","), ...rows].join("\n");
}

export function downloadOrdersCsv(orders: Order[], filename?: string) {
  const csv = ordersToCsv(orders);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download =
    filename ||
    `hustle-bustle-guests-${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function summarizeOrders(orders: Order[]) {
  const pending = orders.filter((o) => o.status === "pending").length;
  const confirmed = orders.filter((o) => o.status === "confirmed").length;
  const checkedIn = orders.filter((o) => o.status === "checked_in").length;
  const rejected = orders.filter((o) => o.status === "rejected").length;
  const paid = orders.filter(
    (o) =>
      (o.status === "confirmed" || o.status === "checked_in") &&
      o.source !== "comp"
  );
  const revenue = paid.reduce((sum, o) => sum + o.total, 0);
  const comps = orders.filter((o) => o.source === "comp").length;
  const guests = orders
    .filter((o) => o.status === "confirmed" || o.status === "checked_in")
    .reduce((sum, o) => {
      const tier = getTier(o.tierId);
      if (!tier) return sum + o.quantity;
      return sum + (tier.kind === "table" ? tier.capacity : o.quantity);
    }, 0);

  return {
    pending,
    confirmed,
    checkedIn,
    rejected,
    revenue,
    revenueLabel: formatNaira(revenue),
    comps,
    guests,
    total: orders.length,
  };
}
