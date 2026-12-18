import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const orderStatus = v.union(
  v.literal("pending"),
  v.literal("confirmed"),
  v.literal("rejected"),
  v.literal("checked_in")
);

export const orderSource = v.union(
  v.literal("online"),
  v.literal("walkup"),
  v.literal("comp")
);

export const tierId = v.union(
  v.literal("regular"),
  v.literal("cocktail"),
  v.literal("table4"),
  v.literal("table5"),
  v.literal("table8"),
  v.literal("table10")
);

export default defineSchema({
  orders: defineTable({
    code: v.string(),
    ticketCode: v.string(),
    tierId,
    quantity: v.number(),
    unitPrice: v.number(),
    total: v.number(),
    guestName: v.string(),
    email: v.string(),
    phone: v.string(),
    transferRef: v.string(),
    notes: v.optional(v.string()),
    status: orderStatus,
    source: orderSource,
    receiptStorageId: v.optional(v.id("_storage")),
    receiptFileName: v.optional(v.string()),
    confirmedAt: v.optional(v.number()),
    checkedInAt: v.optional(v.number()),
    checkedInBy: v.optional(v.string()),
    emailReceiptSentAt: v.optional(v.number()),
    emailTicketSentAt: v.optional(v.number()),
  })
    .index("by_code", ["code"])
    .index("by_ticket_code", ["ticketCode"])
    .index("by_status", ["status"])
    .index("by_email", ["email"]),
});
