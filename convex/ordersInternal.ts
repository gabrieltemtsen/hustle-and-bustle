import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";

export const get = internalQuery({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.orderId);
    if (!order) return null;
    return {
      ...order,
      hasReceipt: Boolean(order.receiptStorageId),
    };
  },
});

export const markEmail = internalMutation({
  args: {
    orderId: v.id("orders"),
    field: v.union(
      v.literal("emailReceiptSentAt"),
      v.literal("emailTicketSentAt")
    ),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.orderId, {
      [args.field]: Date.now(),
    });
  },
});
