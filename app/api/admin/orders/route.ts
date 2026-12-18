import { NextResponse } from "next/server";
import { z } from "zod";
import { getTier } from "@/lib/event";
import { createOrderCode, createOrderId, createTicketCode } from "@/lib/codes";
import { isAdminAuthenticated } from "@/lib/auth";
import { saveOrder } from "@/lib/store";
import type { Order } from "@/lib/types";

const createSchema = z.object({
  tierId: z.enum(["regular", "cocktail", "table4", "table5", "table8", "table10"]),
  quantity: z.number().int().min(1).max(20).default(1),
  guestName: z.string().trim().min(2).max(80),
  email: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => v || "")
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: "Invalid email",
    }),
  phone: z.string().trim().min(7).max(20),
  transferRef: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(280).optional(),
  source: z.enum(["walkup", "comp"]).default("walkup"),
  confirm: z.boolean().default(true),
  checkIn: z.boolean().default(false),
});

export async function POST(request: Request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid ticket details", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const tier = getTier(parsed.data.tierId);
    if (!tier) {
      return NextResponse.json({ error: "Unknown ticket type" }, { status: 400 });
    }

    const quantity = tier.kind === "table" ? 1 : parsed.data.quantity;
    const now = new Date().toISOString();
    const isComp = parsed.data.source === "comp";
    const shouldConfirm = parsed.data.confirm || isComp || parsed.data.checkIn;
    const shouldCheckIn = parsed.data.checkIn;

    const order: Order = {
      id: createOrderId(),
      code: createOrderCode(),
      tierId: tier.id,
      quantity,
      unitPrice: isComp ? 0 : tier.price,
      total: isComp ? 0 : tier.price * quantity,
      guestName: parsed.data.guestName,
      email: (parsed.data.email || "").toLowerCase() || "door@hustlebustle.local",
      phone: parsed.data.phone,
      transferRef:
        parsed.data.transferRef?.trim() ||
        (isComp ? "COMP" : "WALK-UP"),
      notes: parsed.data.notes || "",
      status: shouldCheckIn
        ? "checked_in"
        : shouldConfirm
          ? "confirmed"
          : "pending",
      source: parsed.data.source,
      ticketCode: createTicketCode(),
      createdAt: now,
      updatedAt: now,
      confirmedAt: shouldConfirm || shouldCheckIn ? now : undefined,
      checkedInAt: shouldCheckIn ? now : undefined,
      checkedInBy: shouldCheckIn ? "admin" : undefined,
    };

    await saveOrder(order);
    return NextResponse.json({ order }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create ticket" }, { status: 500 });
  }
}
