"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "convex/react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { formatNaira, getTier } from "@/lib/event";
import { ticketQrDataUrl } from "@/lib/qr";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";

function LookupInner() {
  const searchParams = useSearchParams();
  const [code, setCode] = useState(searchParams.get("code") || "");
  const [lookupCode, setLookupCode] = useState(
    (searchParams.get("code") || "").trim().toUpperCase()
  );
  const [qr, setQr] = useState<string | null>(null);

  const order = useQuery(
    api.orders.getByCode,
    lookupCode ? { code: lookupCode } : "skip"
  );

  useEffect(() => {
    let active = true;
    async function buildQr() {
      if (!order?.ticketCode) {
        setQr(null);
        return;
      }
      try {
        const dataUrl = await ticketQrDataUrl(order.ticketCode);
        if (active) setQr(dataUrl);
      } catch {
        if (active) setQr(null);
      }
    }
    void buildQr();
    return () => {
      active = false;
    };
  }, [order?.ticketCode]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const next = code.trim().toUpperCase();
    if (!next) {
      toast.error("Enter your order code (HB-…) or ticket code (TKT-…).");
      return;
    }
    if (next.length < 4) {
      toast.error("That code looks too short. Paste the full code from your email.");
      return;
    }
    if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
      toast.error(
        "Ticket lookup isn't connected yet. Refresh the page and try again."
      );
      return;
    }
    setLookupCode(next);
  }

  const tier = order ? getTier(order.tierId) : null;
  const loading = Boolean(lookupCode) && order === undefined;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[70vh] max-w-xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--hb-highlight)]">
          Ticket lookup
        </p>
        <h1 className="font-display mt-2 text-5xl tracking-[0.05em]">
          FIND YOUR TICKET
        </h1>
        <p className="mt-3 text-[var(--hb-muted)]">
          Enter the order code from your confirmation email, or your ticket code
          once confirmed.
        </p>

        <form className="mt-8 flex flex-col gap-3 sm:flex-row" onSubmit={onSearch}>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="HB-XXXXXX or TKT-XXXXXXXX"
            className="flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-sm outline-none ring-[var(--hb-accent)] focus:ring-1"
          />
          <button
            type="submit"
            className="rounded-xl bg-[var(--hb-accent)] px-5 py-3.5 text-sm font-semibold text-[var(--hb-bg)]"
          >
            Look up
          </button>
        </form>

        {loading ? (
          <p className="mt-8 text-sm text-[var(--hb-muted)]">Searching…</p>
        ) : null}

        {lookupCode && order === null ? (
          <div className="hb-panel mt-8 space-y-2 p-6 text-center text-sm">
            <p className="font-semibold text-[var(--hb-ink)]">
              No ticket found for {lookupCode}
            </p>
            <p className="text-[var(--hb-muted)]">
              Check the code from your email, or wait a moment if you just
              submitted — then try again.
            </p>
          </div>
        ) : null}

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
                  Payment is still being verified
                  {order.hasReceipt ? " (receipt received)" : ""}. Your QR will
                  appear here once admin confirms — we&apos;ll email you too.
                </p>
              ) : null}
              {order.status === "rejected" ? (
                <p className="text-sm text-[var(--hb-danger)]">
                  This order was not approved. Chat with support if you think
                  that&apos;s a mistake.
                </p>
              ) : null}
              {(order.status === "confirmed" || order.status === "checked_in") &&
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
                  <p className="mt-4 font-display text-2xl tracking-[0.12em] text-[var(--hb-highlight)]">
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
          <Link href="/#tickets" className="text-[var(--hb-highlight)]">
            Buy here
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}

function StatusPill({
  status,
}: {
  status: "pending" | "confirmed" | "rejected" | "checked_in";
}) {
  const map = {
    pending: {
      label: "Pending",
      className: "bg-[var(--hb-warning)]/15 text-[var(--hb-warning)]",
    },
    confirmed: {
      label: "Ready",
      className: "bg-[var(--hb-highlight)]/15 text-[var(--hb-highlight)]",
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
