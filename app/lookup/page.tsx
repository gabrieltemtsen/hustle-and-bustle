"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { formatNaira, getTier } from "@/lib/event";
import { toast } from "sonner";

type PublicOrder = {
  code: string;
  tierId: string;
  quantity: number;
  total: number;
  guestName: string;
  status: "pending" | "confirmed" | "rejected" | "checked_in";
  ticketCode: string | null;
  checkedInAt?: string;
};

function LookupInner() {
  const searchParams = useSearchParams();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    const initial = searchParams.get("code");
    if (initial) {
      setCode(initial);
      void lookup(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function lookup(value?: string) {
    const query = (value ?? code).trim();
    if (!query) {
      toast.error("Enter your order or ticket code");
      return;
    }
    setLoading(true);
    setQr(null);
    try {
      const res = await fetch(`/api/orders?code=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Not found");
      setOrder(data.order);

      if (
        data.order.status === "confirmed" ||
        data.order.status === "checked_in"
      ) {
        const qrRes = await fetch(
          `/api/ticket-qr?code=${encodeURIComponent(data.order.code)}`
        );
        const qrData = await qrRes.json();
        if (qrRes.ok) setQr(qrData.dataUrl);
      }
    } catch (err) {
      setOrder(null);
      toast.error(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setLoading(false);
    }
  }

  const tier = order ? getTier(order.tierId) : null;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[70vh] max-w-xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--hb-accent)]">
          Ticket lookup
        </p>
        <h1 className="font-display mt-2 text-5xl tracking-[0.05em]">
          FIND YOUR TICKET
        </h1>
        <p className="mt-3 text-[var(--hb-muted)]">
          Enter the order code you received after submitting payment, or your
          ticket code if already confirmed.
        </p>

        <form
          className="mt-8 flex flex-col gap-3 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void lookup();
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="HB-XXXXXX or TKT-XXXXXXXX"
            className="flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-sm outline-none ring-[var(--hb-accent)] focus:ring-1"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[var(--hb-accent)] px-5 py-3.5 text-sm font-semibold text-[var(--hb-bg)] disabled:opacity-60"
          >
            {loading ? "Searching…" : "Look up"}
          </button>
        </form>

        {order ? (
          <div className="hb-panel mt-8 overflow-hidden">
            <div className="border-b border-white/10 px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-[var(--hb-muted)]">
                    {order.code}
                  </p>
                  <p className="mt-1 text-xl font-semibold">{order.guestName}</p>
                  <p className="text-sm text-[var(--hb-muted)]">
                    {tier?.name} · qty {order.quantity} · {formatNaira(order.total)}
                  </p>
                </div>
                <StatusPill status={order.status} />
              </div>
            </div>

            <div className="px-5 py-6 text-center">
              {order.status === "pending" ? (
                <p className="text-sm text-[var(--hb-muted)]">
                  Payment is still being verified. Keep this page — your QR will
                  appear once admin confirms.
                </p>
              ) : null}
              {order.status === "rejected" ? (
                <p className="text-sm text-[var(--hb-danger)]">
                  This order was not approved. Chat with support if you think
                  that&apos;s a mistake.
                </p>
              ) : null}
              {(order.status === "confirmed" ||
                order.status === "checked_in") &&
              qr ? (
                <div className="mx-auto max-w-[260px]">
                  <div className="rounded-2xl bg-white p-3">
                    <Image
                      src={qr}
                      alt="Ticket QR code"
                      width={320}
                      height={320}
                      className="h-auto w-full"
                      unoptimized
                    />
                  </div>
                  <p className="mt-4 font-display text-2xl tracking-[0.12em] text-[var(--hb-accent)]">
                    {order.ticketCode}
                  </p>
                  <p className="mt-2 text-xs text-[var(--hb-muted)]">
                    Show this QR at the door. Screenshot works offline.
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        <p className="mt-8 text-center text-sm text-[var(--hb-muted)]">
          Need tickets?{" "}
          <Link href="/#tickets" className="text-[var(--hb-accent)]">
            Buy here
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}

function StatusPill({ status }: { status: PublicOrder["status"] }) {
  const map = {
    pending: {
      label: "Pending",
      className: "bg-[var(--hb-warning)]/15 text-[var(--hb-warning)]",
    },
    confirmed: {
      label: "Ready",
      className: "bg-[var(--hb-accent)]/15 text-[var(--hb-accent)]",
    },
    checked_in: {
      label: "Checked in",
      className: "bg-white/10 text-white",
    },
    rejected: {
      label: "Rejected",
      className: "bg-[var(--hb-danger)]/15 text-[var(--hb-danger)]",
    },
  } as const;
  const item = map[status];
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] ${item.className}`}
    >
      {item.label}
    </span>
  );
}

export default function LookupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-[var(--hb-muted)]">
          Loading…
        </div>
      }
    >
      <LookupInner />
    </Suspense>
  );
}
