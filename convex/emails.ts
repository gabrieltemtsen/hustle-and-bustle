"use node";

import { Resend } from "resend";
import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { EVENT_EMAIL, formatNaira, siteUrl, TIER_PRICES } from "./lib";

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

function fromAddress() {
  return (
    process.env.RESEND_FROM ||
    "Hustle & Bustle <onboarding@resend.dev>"
  );
}

export const sendOrderReceived = internalAction({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.runQuery(internal.ordersInternal.get, {
      orderId: args.orderId,
    });
    if (!order) return;

    const resend = getResend();
    if (!resend) {
      console.warn("RESEND_API_KEY missing — skipped order received email");
      return;
    }

    const tier = TIER_PRICES[order.tierId];
    const lookup = `${siteUrl()}/lookup?code=${order.code}`;

    await resend.emails.send({
      from: fromAddress(),
      to: order.email,
      subject: `Payment received — ${order.code} | ${EVENT_EMAIL.name}`,
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
          <h1 style="margin:0 0 12px">Hustle & Bustle x SOHO — ${EVENT_EMAIL.name}</h1>
          <p>Hi ${escapeHtml(order.guestName)},</p>
          <p>We got your order and payment details. Our team is verifying your transfer${
            order.hasReceipt ? " and receipt" : ""
          }.</p>
          <p><strong>Order:</strong> ${order.code}<br/>
          <strong>Ticket:</strong> ${escapeHtml(tier.name)} × ${order.quantity}<br/>
          <strong>Total:</strong> ${formatNaira(order.total)}</p>
          <p>Track your ticket here:<br/>
          <a href="${lookup}">${lookup}</a></p>
          <p>Once confirmed, your QR code unlocks on that page and we’ll email it too.</p>
          <p style="color:#666;font-size:12px">${EVENT_EMAIL.dateLine} · ${EVENT_EMAIL.venueLine}</p>
        </div>
      `,
    });

    await ctx.runMutation(internal.ordersInternal.markEmail, {
      orderId: args.orderId,
      field: "emailReceiptSentAt",
    });
  },
});

export const sendTicketConfirmed = internalAction({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.runQuery(internal.ordersInternal.get, {
      orderId: args.orderId,
    });
    if (!order) return;
    if (order.email.endsWith("@hustlebustle.local")) return;

    const resend = getResend();
    if (!resend) {
      console.warn("RESEND_API_KEY missing — skipped ticket email");
      return;
    }

    const tier = TIER_PRICES[order.tierId];
    const lookup = `${siteUrl()}/lookup?code=${order.code}`;

    await resend.emails.send({
      from: fromAddress(),
      to: order.email,
      subject: `You're in — ${order.ticketCode} | ${EVENT_EMAIL.name}`,
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
          <h1 style="margin:0 0 12px">Ticket confirmed</h1>
          <p>Hi ${escapeHtml(order.guestName)},</p>
          <p>Payment verified. Your ticket for <strong>${EVENT_EMAIL.name}</strong> is ready.</p>
          <p><strong>Ticket code:</strong> ${order.ticketCode}<br/>
          <strong>Order:</strong> ${order.code}<br/>
          <strong>Type:</strong> ${escapeHtml(tier.name)} × ${order.quantity}<br/>
          <strong>Total:</strong> ${formatNaira(order.total)}</p>
          <p>Open your QR ticket:<br/>
          <a href="${lookup}">${lookup}</a></p>
          <p>Show the QR (or this ticket code) at the door. ${EVENT_EMAIL.dateLine}, ${EVENT_EMAIL.venueLine}.</p>
        </div>
      `,
    });

    await ctx.runMutation(internal.ordersInternal.markEmail, {
      orderId: args.orderId,
      field: "emailTicketSentAt",
    });
  },
});

export const sendOrderRejected = internalAction({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.runQuery(internal.ordersInternal.get, {
      orderId: args.orderId,
    });
    if (!order) return;
    if (order.email.endsWith("@hustlebustle.local")) return;

    const resend = getResend();
    if (!resend) return;

    await resend.emails.send({
      from: fromAddress(),
      to: order.email,
      subject: `Order update — ${order.code} | ${EVENT_EMAIL.name}`,
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
          <h1 style="margin:0 0 12px">Order not approved</h1>
          <p>Hi ${escapeHtml(order.guestName)},</p>
          <p>We couldn’t verify payment for order <strong>${order.code}</strong>.</p>
          <p>If you already paid, reply to this email or chat on the site with your transfer receipt and reference.</p>
        </div>
      `,
    });
  },
});

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
