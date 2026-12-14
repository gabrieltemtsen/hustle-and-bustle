"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Copy, ExternalLink, X } from "lucide-react";
import { formatNaira, getTier } from "@/lib/event";
import type { AdminOrderRow } from "@/lib/admin-csv";
import { ticketQrDataUrl } from "@/lib/qr";
import { copyText } from "@/lib/utils";
import { toast } from "sonner";

export function AdminTicketModal({
  order,
  onClose,
}: {
  order: AdminOrderRow;
  onClose: () => void;
}) {
  const [qr, setQr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const tier = getTier(order.tierId);
  const lookupUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/lookup?code=${order.code}`
      : `/lookup?code=${order.code}`;

  useEffect(() => {
    let active = true;
    async function loadQr() {
      setLoading(true);
      try {
        if (!order.ticketCode) throw new Error("Ticket not ready");
        const dataUrl = await ticketQrDataUrl(order.ticketCode);
        if (active) setQr(dataUrl);
      } catch (err) {
        if (active) {
          setQr(null);
          toast.error(err instanceof Error ? err.message : "QR unavailable");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadQr();
    return () => {
      active = false;
    };
  }, [order.ticketCode]);

  async function copy(value: string, label: string) {
    const ok = await copyText(value);
    if (ok) toast.success(`${label} copied`);
    else toast.error("Could not copy");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close"
        onClick={onClose}
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--hb-line)] bg-[var(--hb-surface)] p-5 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--hb-accent)]">
              Guest ticket
            </p>
            <p className="mt-1 text-xl font-semibold">{order.guestName}</p>
            <p className="text-sm text-[var(--hb-muted)]">
              {tier?.name} · qty {order.quantity} · {formatNaira(order.total)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {order.receiptUrl ? (
          <a
            href={order.receiptUrl}
            target="_blank"
            rel="noreferrer"
            className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--hb-line)] bg-black/30 px-3 py-3 text-sm text-[var(--hb-accent)]"
          >
            <span className="truncate">
              View receipt{order.receiptFileName ? `: ${order.receiptFileName}` : ""}
            </span>
            <ExternalLink className="h-4 w-4 shrink-0" />
          </a>
        ) : null}

        <div className="rounded-2xl bg-white p-3">
          {loading ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-black/50">
              Loading QR…
            </div>
          ) : qr ? (
            <Image
              src={qr}
              alt="Ticket QR"
              width={320}
              height={320}
              className="mx-auto h-auto w-full max-w-[260px]"
              unoptimized
            />
          ) : (
            <div className="flex h-[240px] items-center justify-center text-sm text-black/60">
              Confirm the order first to unlock QR.
            </div>
          )}
        </div>

        <p className="mt-4 text-center font-display text-2xl tracking-[0.12em] text-[var(--hb-accent)]">
          {order.ticketCode}
        </p>

        <div className="mt-4 grid gap-2">
          <button
            type="button"
            onClick={() => void copy(order.ticketCode || "", "Ticket code")}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm"
          >
            <Copy className="h-4 w-4" />
            Copy ticket code
          </button>
          <button
            type="button"
            onClick={() => void copy(lookupUrl, "Ticket link")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--hb-accent)] px-4 py-3 text-sm font-semibold text-[var(--hb-bg)]"
          >
            <Copy className="h-4 w-4" />
            Copy guest link
          </button>
        </div>
      </div>
    </div>
  );
}
