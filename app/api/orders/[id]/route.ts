import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteOrder, updateOrder } from "@/lib/store";

const patchSchema = z.object({
  action: z.enum(["confirm", "reject", "check_in", "undo_check_in"]),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const now = new Date().toISOString();
  let patch: Parameters<typeof updateOrder>[1] = {};

  switch (parsed.data.action) {
    case "confirm":
      patch = { status: "confirmed", confirmedAt: now };
      break;
    case "reject":
      patch = { status: "rejected" };
      break;
    case "check_in":
      patch = { status: "checked_in", checkedInAt: now, checkedInBy: "admin" };
      break;
    case "undo_check_in":
      patch = {
        status: "confirmed",
        checkedInAt: undefined,
        checkedInBy: undefined,
      };
      break;
  }

  const order = await updateOrder(params.id, patch);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ok = await deleteOrder(params.id);
  if (!ok) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
