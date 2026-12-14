"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { formatNaira, getTier } from "@/lib/event";
import type { Order } from "@/lib/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type CheckResult = {
  result: "ok" | "already_in" | "pending" | "rejected" | "not_found";
  message: string;
  order?: Order;
  tier?: { name: string; kind: string; capacity: number };
};

export default function CheckInPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<CheckResult | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({
    code: "",
    at: 0,
  });

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/orders");
      if (res.status === 401) {
        router.replace("/admin");
        return;
      }
      const data = await res.json();
      if (res.ok) setOrders(data.orders || []);
    } catch {
      // ignore background refresh errors
    }
  }, [router]);

  useEffect(() => {
    inputRef.current?.focus();
    void loadOrders();
    const id = window.setInterval(() => void loadOrders(), 20000);
    return () => {
      window.clearInterval(id);
      void stopScanner();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadOrders]);

  const recentIn = useMemo(
    () =>
      orders
        .filter((o) => o.status === "checked_in")
        .sort(
          (a, b) =>
            new Date(b.checkedInAt || b.updatedAt).getTime() -
            new Date(a.checkedInAt || a.updatedAt).getTime()
        )
        .slice(0, 12),
    [orders]
  );

  const readyCount = useMemo(
    () => orders.filter((o) => o.status === "confirmed").length,
    [orders]
  );

  async function ensureAuth() {
    const res = await fetch("/api/orders");
    if (res.status === 401) {
      router.replace("/admin");
      return false;
    }
    return true;
  }

  async function runCheckIn(raw: string) {
    const value = raw.trim().toUpperCase();
    if (!value) return;
    if (busy) return;
    const now = Date.now();
    if (
      lastScannedRef.current.code === value &&
      now - lastScannedRef.current.at < 2500
    ) {
      return;
    }
    lastScannedRef.current = { code: value, at: now };

    if (!(await ensureAuth())) return;

    setBusy(true);
    try {
      const res = await fetch("/api/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: value }),
      });
      const data = (await res.json()) as CheckResult & { error?: string };
      if (res.status === 401) {
        router.replace("/admin");
        return;
      }
      if (res.status === 404) {
        setLast({ result: "not_found", message: data.error || "Ticket not found" });
        toast.error("Ticket not found");
        return;
      }
      setLast(data);
      if (data.result === "ok") toast.success("Checked in");
      else if (data.result === "already_in") toast.message("Already checked in");
      else toast.error(data.message || "Cannot check in");
      setCode("");
      inputRef.current?.focus();
      void loadOrders();
    } catch {
      toast.error("Check-in failed");
    } finally {
      setBusy(false);
    }
  }

  async function startScanner() {
    if (scanning) return;
    if (!(await ensureAuth())) return;

    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("hb-qr-reader");
      html5QrRef.current = scanner;
      setScanning(true);
      await scanner.start(
        { facingMode: "environment" },
        { fps: 8, qrbox: { width: 240, height: 240 } },
        (decoded) => {
          void runCheckIn(decoded);
        },
        () => undefined
      );
    } catch {
      setScanning(false);
      toast.error("Camera unavailable — type the code instead");
    }
  }

  async function stopScanner() {
    const scanner = html5QrRef.current;
    if (!scanner) return;
    try {
      await scanner.stop();
      scanner.clear();
    } catch {
      // ignore
    }
    html5QrRef.current = null;
    setScanning(false);
  }

  return (
    <AdminShell>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl tracking-[0.05em] sm:text-5xl">
            DOOR CHECK-IN
          </h1>
          <p className="mt-1 text-sm text-[var(--hb-muted)]">
            Scan QR or type the ticket code. {readyCount} tickets still waiting
            at the door.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <form
            className="hb-panel space-y-3 p-4 sm:p-5"
            onSubmit={(e) => {
              e.preventDefault();
              void runCheckIn(code);
            }}
          >
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[var(--hb-muted)]">
                Ticket / order code
              </span>
              <input
                ref={inputRef}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="TKT-XXXXXXXX"
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-4 text-lg tracking-[0.08em] outline-none ring-[var(--hb-accent)] focus:ring-1"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[var(--hb-accent)] px-5 py-4 text-sm font-semibold text-[var(--hb-bg)] disabled:opacity-60"
            >
              {busy ? "Checking…" : "Check in"}
            </button>
          </form>

          <div className="hb-panel p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">Camera scanner</p>
              {scanning ? (
                <button
                  type="button"
                  onClick={() => void stopScanner()}
                  className="rounded-full border border-white/15 px-3 py-1.5 text-xs"
                >
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void startScanner()}
                  className="rounded-full bg-[var(--hb-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--hb-bg)]"
                >
                  Start camera
                </button>
              )}
            </div>
            <div
              id="hb-qr-reader"
              ref={scannerRef}
              className={cn(
                "overflow-hidden rounded-xl bg-black/40",
                scanning ? "min-h-[260px]" : "hidden"
              )}
            />
            {!scanning ? (
              <p className="text-sm text-[var(--hb-muted)]">
                Use the rear camera on a phone at the door. Manual entry always
                works if lighting is bad.
              </p>
            ) : null}
          </div>

          <div className="hb-panel p-4 sm:p-5">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--hb-muted)]">
              Recent check-ins
            </p>
            {recentIn.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--hb-muted)]">
                Nobody checked in yet.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {recentIn.map((order) => {
                  const tier = getTier(order.tierId);
                  return (
                    <li
                      key={order.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-white/5 bg-black/25 px-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{order.guestName}</p>
                        <p className="truncate text-xs text-[var(--hb-muted)]">
                          {tier?.name} · {order.ticketCode}
                        </p>
                      </div>
                      <p className="shrink-0 text-xs text-[var(--hb-accent)]">
                        {order.checkedInAt
                          ? new Date(order.checkedInAt).toLocaleTimeString()
                          : ""}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="hb-panel sticky top-24 h-fit p-5">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--hb-muted)]">
            Last result
          </p>
          {!last ? (
            <p className="mt-4 text-[var(--hb-muted)]">
              Waiting for a scan or code…
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              <p
                className={cn(
                  "font-display text-4xl tracking-[0.06em]",
                  last.result === "ok"
                    ? "text-[var(--hb-accent)]"
                    : last.result === "already_in"
                      ? "text-[var(--hb-warning)]"
                      : "text-[var(--hb-danger)]"
                )}
              >
                {last.result === "ok"
                  ? "WELCOME IN"
                  : last.result === "already_in"
                    ? "ALREADY IN"
                    : last.result === "pending"
                      ? "NOT CONFIRMED"
                      : last.result === "rejected"
                        ? "REJECTED"
                        : "NOT FOUND"}
              </p>
              <p className="text-sm text-[var(--hb-muted)]">{last.message}</p>
              {last.order ? (
                <div className="rounded-xl border border-white/10 bg-black/30 p-4">
                  <p className="text-xl font-semibold">{last.order.guestName}</p>
                  <p className="mt-1 text-sm text-[var(--hb-muted)]">
                    {last.tier?.name || getTier(last.order.tierId)?.name} · qty{" "}
                    {last.order.quantity} · {formatNaira(last.order.total)}
                  </p>
                  <p className="mt-2 font-mono text-sm">{last.order.ticketCode}</p>
                  <p className="mt-1 text-xs text-[var(--hb-muted)]">
                    {last.order.phone}
                  </p>
                  {last.order.checkedInAt ? (
                    <p className="mt-2 text-xs text-[var(--hb-muted)]">
                      Checked in{" "}
                      {new Date(last.order.checkedInAt).toLocaleString()}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
