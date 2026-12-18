import { NextResponse } from "next/server";
import { z } from "zod";
import { getTier } from "@/lib/event";
import { createOrderCode, createOrderId, createTicketCode } from "@/lib/codes";
import { getOrderByCode, listOrders, saveOrder } from "@/lib/store";
import { isAdminAuthenticated } from "@/lib/auth";
import type { Order } from "@/lib/types";

const createSchema = z.object({
  tierId: z.enum(["regular", "cocktail", "table4", "table5", "table8", "table10"]),
  quantity: z.number().int().min(1).max(20),
  guestName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  phone: z.string().trim().min(7).max(20),
  transferRef: z.string().trim().min(3).max(80),
  notes: z.string().trim().max(280).optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const order = await getOrderByCode(code);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json({ order: publicOrder(order) });
  }

  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await listOrders();
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order details", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const tier = getTier(parsed.data.tierId);
    if (!tier) {
      return NextResponse.json({ error: "Unknown ticket type" }, { status: 400 });
    }

    const quantity = tier.kind === "table" ? 1 : parsed.data.quantity;
    const now = new Date().toISOString();
    const order: Order = {
      id: createOrderId(),
      code: createOrderCode(),
      tierId: tier.id,
      quantity,
      unitPrice: tier.price,
      total: tier.price * quantity,
      guestName: parsed.data.guestName,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      transferRef: parsed.data.transferRef,
      notes: parsed.data.notes || "",
      status: "pending",
      source: "online",
      ticketCode: createTicketCode(),
      createdAt: now,
      updatedAt: now,
    };

    await saveOrder(order);

    return NextResponse.json({ order: publicOrder(order) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create order" }, { status: 500 });
  }
}

function publicOrder(order: Order) {
  return {
    id: order.id,
    code: order.code,
    tierId: order.tierId,
    quantity: order.quantity,
    unitPrice: order.unitPrice,
    total: order.total,
    guestName: order.guestName,
    email: order.email,
    phone: order.phone,
    transferRef: order.transferRef,
    status: order.status,
    ticketCode: order.status === "pending" || order.status === "rejected" ? null : order.ticketCode,
    createdAt: order.createdAt,
    confirmedAt: order.confirmedAt,
    checkedInAt: order.checkedInAt,
  };
}
