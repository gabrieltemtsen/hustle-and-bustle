import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { isAdminAuthenticated } from "@/lib/auth";
import { getOrderByCode } from "@/lib/store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.json({ error: "Missing code" }, { status: 400 });
  }

  const order = await getOrderByCode(code);
  if (!order) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isAdmin = isAdminAuthenticated();
  if (
    !isAdmin &&
    order.status !== "confirmed" &&
    order.status !== "checked_in"
  ) {
    return NextResponse.json({ error: "Ticket not ready" }, { status: 403 });
  }

  if (
    isAdmin &&
    order.status !== "confirmed" &&
    order.status !== "checked_in"
  ) {
    return NextResponse.json(
      { error: "Confirm this order before showing QR" },
      { status: 403 }
    );
  }

  const payload = order.ticketCode;
  const dataUrl = await QRCode.toDataURL(payload, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 320,
    color: {
      dark: "#0a0a0a",
      light: "#ffffff",
    },
  });

  return NextResponse.json({ dataUrl, ticketCode: order.ticketCode });
}
