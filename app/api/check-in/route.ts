import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { getOrderByCode, updateOrder } from "@/lib/store";
import { getTier } from "@/lib/event";

const schema = z.object({
  code: z.string().trim().min(4),
});

export async function POST(request: Request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Code required" }, { status: 400 });
  }

  const order = await getOrderByCode(parsed.data.code);
  if (!order) {
    return NextResponse.json({ error: "Ticket not found", result: "not_found" }, { status: 404 });
  }

  const tier = getTier(order.tierId);

  if (order.status === "pending") {
    return NextResponse.json({
      result: "pending",
      message: "Payment not confirmed yet",
      order,
      tier,
    });
  }

  if (order.status === "rejected") {
    return NextResponse.json({
      result: "rejected",
      message: "This order was rejected",
      order,
      tier,
    });
  }

  if (order.status === "checked_in") {
    return NextResponse.json({
      result: "already_in",
      message: "Already checked in",
      order,
      tier,
    });
  }

  const updated = await updateOrder(order.id, {
    status: "checked_in",
    checkedInAt: new Date().toISOString(),
    checkedInBy: "door",
  });

  return NextResponse.json({
    result: "ok",
    message: "Checked in",
    order: updated,
    tier,
  });
}
