import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  TICKET_SALES_OPEN,
  TIER_PRICES,
  assertAdmin,
  createOrderCode,
  createTicketCode,
  formatNaira,
} from "./lib";
import { tierId } from "./schema";

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

export const create = mutation({
  args: {
    tierId,
    quantity: v.number(),
    guestName: v.string(),
    email: v.string(),
    phone: v.string(),
    transferRef: v.string(),
    notes: v.optional(v.string()),
    receiptStorageId: v.optional(v.id("_storage")),
    receiptFileName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!TICKET_SALES_OPEN) {
      throw new Error(
        "Ticket sales are paused while the event is postponed. Check back for the new date."
      );
    }
    const tier = TIER_PRICES[args.tierId];
    if (!tier) throw new Error("That ticket type isn't available. Pick another option.");

    const quantity =
      tier.kind === "table"
        ? 1
        : Math.min(20, Math.max(1, Math.floor(args.quantity)));
    const guestName = args.guestName.trim();
    const email = args.email.trim().toLowerCase();
    const phone = args.phone.trim();
    const transferRef = args.transferRef.trim();

    if (guestName.length < 2) {
      throw new Error("Enter your full name (at least 2 characters).");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Enter a valid email address so we can send your ticket.");
    }
    if (phone.replace(/\D/g, "").length < 7) {
      throw new Error("Enter a valid phone or WhatsApp number.");
    }
    if (transferRef.length < 3) {
      throw new Error(
        "Enter your transfer reference or the name you paid with."
      );
    }

    const orderId = await ctx.db.insert("orders", {
      code: createOrderCode(),
      ticketCode: createTicketCode(),
      tierId: args.tierId,
      quantity,
      unitPrice: tier.price,
      total: tier.price * quantity,
      guestName,
      email,
      phone,
      transferRef,
      notes: args.notes?.trim() || "",
      status: "pending",
      source: "online",
      receiptStorageId: args.receiptStorageId,
      receiptFileName: args.receiptFileName,
    });

    const order = await ctx.db.get(orderId);
    if (!order) {
      throw new Error("We couldn't save your order. Please try again.");
    }

    await ctx.scheduler.runAfter(0, internal.emails.sendOrderReceived, {
      orderId,
    });

    return publicOrder(order, false);
  },
});

export const getByCode = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const normalized = args.code.trim().toUpperCase();
    if (!normalized) return null;

    const byCode = await ctx.db
      .query("orders")
      .withIndex("by_code", (q) => q.eq("code", normalized))
      .unique();
    if (byCode) return publicOrder(byCode, false);

    const byTicket = await ctx.db
      .query("orders")
      .withIndex("by_ticket_code", (q) => q.eq("ticketCode", normalized))
      .unique();
    if (byTicket) return publicOrder(byTicket, false);

    // case-insensitive fallback for mixed input
    const all = await ctx.db.query("orders").order("desc").take(200);
    const match = all.find(
      (o) =>
        o.code.toUpperCase() === normalized ||
        o.ticketCode.toUpperCase() === normalized
    );
    return match ? publicOrder(match, false) : null;
  },
});

export const listAdmin = query({
  args: { adminPassword: v.string() },
  handler: async (ctx, args) => {
    assertAdmin(args.adminPassword);
    const orders = await ctx.db.query("orders").order("desc").collect();
    return Promise.all(
      orders.map(async (order) => {
        const receiptUrl = order.receiptStorageId
          ? await ctx.storage.getUrl(order.receiptStorageId)
          : null;
        return {
          ...publicOrder(order, true),
          receiptUrl,
          notes: order.notes || "",
          transferRef: order.transferRef,
          source: order.source,
          emailReceiptSentAt: order.emailReceiptSentAt,
          emailTicketSentAt: order.emailTicketSentAt,
        };
      })
    );
  },
});

export const adminCreate = mutation({
  args: {
    adminPassword: v.string(),
    tierId,
    quantity: v.number(),
    guestName: v.string(),
    email: v.optional(v.string()),
    phone: v.string(),
    transferRef: v.optional(v.string()),
    notes: v.optional(v.string()),
    source: v.union(v.literal("walkup"), v.literal("comp")),
    checkIn: v.boolean(),
  },
  handler: async (ctx, args) => {
    assertAdmin(args.adminPassword);
    const tier = TIER_PRICES[args.tierId];
    if (!tier) {
      throw new Error("That ticket type isn't available. Pick another option.");
    }

    const guestName = args.guestName.trim();
    const phone = args.phone.trim();
    if (guestName.length < 2) {
      throw new Error("Enter the guest's full name.");
    }
    if (phone.replace(/\D/g, "").length < 7) {
      throw new Error("Enter a valid phone or WhatsApp number.");
    }

    const isComp = args.source === "comp";
    const quantity = tier.kind === "table" ? 1 : Math.max(1, args.quantity);
    const now = Date.now();
    const status = args.checkIn ? "checked_in" : "confirmed";

    const orderId = await ctx.db.insert("orders", {
      code: createOrderCode(),
      ticketCode: createTicketCode(),
      tierId: args.tierId,
      quantity,
      unitPrice: isComp ? 0 : tier.price,
      total: isComp ? 0 : tier.price * quantity,
      guestName,
      email: (args.email || "").trim().toLowerCase() || "door@hustlebustle.local",
      phone,
      transferRef:
        args.transferRef?.trim() || (isComp ? "COMP" : "WALK-UP"),
      notes: args.notes?.trim() || "",
      status,
      source: args.source,
      confirmedAt: now,
      checkedInAt: args.checkIn ? now : undefined,
      checkedInBy: args.checkIn ? "admin" : undefined,
    });

    const order = await ctx.db.get(orderId);
    if (!order) {
      throw new Error("Couldn't create that ticket. Please try again.");
    }

    if (order.email && !order.email.endsWith("@hustlebustle.local")) {
      await ctx.scheduler.runAfter(0, internal.emails.sendTicketConfirmed, {
        orderId,
      });
    }

    return publicOrder(order, true);
  },
});

export const updateStatus = mutation({
  args: {
    adminPassword: v.string(),
    orderId: v.id("orders"),
    action: v.union(
      v.literal("confirm"),
      v.literal("reject"),
      v.literal("check_in"),
      v.literal("undo_check_in")
    ),
  },
  handler: async (ctx, args) => {
    assertAdmin(args.adminPassword);
    const order = await ctx.db.get(args.orderId);
    if (!order) {
      throw new Error("We couldn't find that order. It may have been deleted.");
    }

    const now = Date.now();
    if (args.action === "confirm") {
      await ctx.db.patch(args.orderId, {
        status: "confirmed",
        confirmedAt: now,
      });
      await ctx.scheduler.runAfter(0, internal.emails.sendTicketConfirmed, {
        orderId: args.orderId,
      });
    } else if (args.action === "reject") {
      await ctx.db.patch(args.orderId, { status: "rejected" });
      await ctx.scheduler.runAfter(0, internal.emails.sendOrderRejected, {
        orderId: args.orderId,
      });
    } else if (args.action === "check_in") {
      await ctx.db.patch(args.orderId, {
        status: "checked_in",
        checkedInAt: now,
        checkedInBy: "admin",
      });
    } else {
      await ctx.db.patch(args.orderId, {
        status: "confirmed",
        checkedInAt: undefined,
        checkedInBy: undefined,
      });
    }

    const updated = await ctx.db.get(args.orderId);
    return updated ? publicOrder(updated, true) : null;
  },
});

export const remove = mutation({
  args: {
    adminPassword: v.string(),
    orderId: v.id("orders"),
  },
  handler: async (ctx, args) => {
    assertAdmin(args.adminPassword);
    const order = await ctx.db.get(args.orderId);
    if (!order) {
      throw new Error("We couldn't find that order. It may already be deleted.");
    }
    if (order.receiptStorageId) {
      await ctx.storage.delete(order.receiptStorageId);
    }
    await ctx.db.delete(args.orderId);
    return { ok: true };
  },
});

export const checkIn = mutation({
  args: {
    adminPassword: v.string(),
    code: v.string(),
  },
  handler: async (ctx, args) => {
    assertAdmin(args.adminPassword);
    const normalized = args.code.trim().toUpperCase();
    const orders = await ctx.db.query("orders").order("desc").take(500);
    const order = orders.find(
      (o) =>
        o.code.toUpperCase() === normalized ||
        o.ticketCode.toUpperCase() === normalized
    );

    if (!order) {
      return {
        result: "not_found" as const,
        message: "No ticket matches that code. Ask the guest to open /lookup.",
      };
    }

    const tier = TIER_PRICES[order.tierId];

    if (order.status === "pending") {
      return {
        result: "pending" as const,
        message: "Payment isn't confirmed yet — don't let them in.",
        order: publicOrder(order, true),
        tier,
      };
    }
    if (order.status === "rejected") {
      return {
        result: "rejected" as const,
        message: "This order was rejected. Send them to support.",
        order: publicOrder(order, true),
        tier,
      };
    }
    if (order.status === "checked_in") {
      return {
        result: "already_in" as const,
        message: "Already checked in — possible duplicate entry.",
        order: publicOrder(order, true),
        tier,
      };
    }

    const now = Date.now();
    await ctx.db.patch(order._id, {
      status: "checked_in",
      checkedInAt: now,
      checkedInBy: "door",
    });
    const updated = await ctx.db.get(order._id);

    return {
      result: "ok" as const,
      message: "Checked in",
      order: updated ? publicOrder(updated, true) : null,
      tier,
    };
  },
});

export const verifyAdmin = mutation({
  args: { adminPassword: v.string() },
  handler: async (_ctx, args) => {
    assertAdmin(args.adminPassword);
    return { ok: true };
  },
});

export const attendees = query({
  args: { adminPassword: v.string() },
  handler: async (ctx, args) => {
    assertAdmin(args.adminPassword);
    const orders = await ctx.db.query("orders").order("desc").collect();
    return orders
      .filter((o) => o.status === "confirmed" || o.status === "checked_in")
      .map((o) => ({
        id: o._id,
        code: o.code,
        ticketCode: o.ticketCode,
        guestName: o.guestName,
        email: o.email,
        phone: o.phone,
        tierId: o.tierId,
        tierName: TIER_PRICES[o.tierId].name,
        quantity: o.quantity,
        total: o.total,
        totalLabel: formatNaira(o.total),
        status: o.status,
        source: o.source,
        checkedInAt: o.checkedInAt,
        confirmedAt: o.confirmedAt,
        createdAt: o._creationTime,
      }));
  },
});

function publicOrder(
  order: {
    _id: any;
    _creationTime: number;
    code: string;
    ticketCode: string;
    tierId: "regular" | "cocktail" | "table4" | "table5" | "table8" | "table10";
    quantity: number;
    unitPrice: number;
    total: number;
    guestName: string;
    email: string;
    phone: string;
    transferRef: string;
    notes?: string;
    status: "pending" | "confirmed" | "rejected" | "checked_in";
    source: "online" | "walkup" | "comp";
    confirmedAt?: number;
    checkedInAt?: number;
    receiptStorageId?: any;
    receiptFileName?: string;
  },
  includeTicketAlways: boolean
) {
  const revealTicket =
    includeTicketAlways ||
    order.status === "confirmed" ||
    order.status === "checked_in";

  return {
    id: order._id,
    code: order.code,
    tierId: order.tierId,
    quantity: order.quantity,
    unitPrice: order.unitPrice,
    total: order.total,
    guestName: order.guestName,
    email: order.email,
    phone: order.phone,
    transferRef: includeTicketAlways ? order.transferRef : undefined,
    notes: includeTicketAlways ? order.notes || "" : undefined,
    status: order.status,
    source: order.source,
    ticketCode: revealTicket ? order.ticketCode : null,
    createdAt: order._creationTime,
    confirmedAt: order.confirmedAt,
    checkedInAt: order.checkedInAt,
    hasReceipt: Boolean(order.receiptStorageId),
    receiptFileName: order.receiptFileName,
  };
}
