"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { Download, ExternalLink, Plus, QrCode, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/admin-shell";
import { AdminCreateTicket } from "@/components/admin-create-ticket";
import { AdminTicketModal } from "@/components/admin-ticket-modal";
import {
  downloadOrdersCsv,
  summarizeOrders,
  type AdminOrderRow,
} from "@/lib/admin-csv";
import { formatNaira, getTier, TICKET_TIERS } from "@/lib/event";
import { getAdminPassword } from "@/lib/admin-session";
import { friendlyError } from "@/lib/errors";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import { cn, copyText } from "@/lib/utils";

type Filter = "all" | "pending" | "confirmed" | "checked_in" | "rejected";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [password, setPassword] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("pending");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [ticketOrder, setTicketOrder] = useState<AdminOrderRow | null>(null);

  const updateStatus = useMutation(api.orders.updateStatus);
  const removeOrder = useMutation(api.orders.remove);

  useEffect(() => {
    const pw = getAdminPassword();
    if (!pw) {
      router.replace("/admin");
      return;
    }
    setPassword(pw);
  }, [router]);

  const orders = useQuery(
    api.orders.listAdmin,
    password ? { adminPassword: password } : "skip"
  ) as AdminOrderRow[] | undefined;

  useEffect(() => {
    if (orders === undefined && password) return;
  }, [orders, password]);

  const stats = useMemo(
    () => summarizeOrders(orders || []),
    [orders]
  );

  const tierStats = useMemo(() => {
    const list = orders || [];
    return TICKET_TIERS.map((tier) => {
      const matched = list.filter(
        (o) =>
          o.tierId === tier.id &&
          (o.status === "confirmed" || o.status === "checked_in")
      );
      const qty = matched.reduce((sum, o) => sum + o.quantity, 0);
      const revenue = matched
        .filter((o) => o.source !== "comp")
        .reduce((sum, o) => sum + o.total, 0);
      return { tier, qty, revenue };
    });
  }, [orders]);

  const visible = useMemo(() => {
    const list = orders || [];
    const q = query.trim().toLowerCase();
    return list.filter((o) => {
      if (filter !== "all" && o.status !== filter) return false;
      if (!q) return true;
      return (
        o.code.toLowerCase().includes(q) ||
        (o.ticketCode || "").toLowerCase().includes(q) ||
        o.guestName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        (o.transferRef || "").toLowerCase().includes(q) ||
        (o.notes || "").toLowerCase().includes(q)
      );
    });
  }, [orders, filter, query]);

  async function act(
    id: string,
    action: "confirm" | "reject" | "check_in" | "undo_check_in"
  ) {
    if (!password) return;
    setBusyId(id);
    try {
      await updateStatus({
        adminPassword: password,
        orderId: id as Id<"orders">,
        action,
      });
      toast.success(
        action === "confirm"
          ? "Ticket confirmed — guest email queued"
          : action === "reject"
            ? "Order rejected — guest notified if email is on file"
            : action === "check_in"
              ? "Guest checked in"
              : "Check-in undone — ticket is ready again"
      );
    } catch (err) {
      toast.error(friendlyError(err, "Couldn't update that order. Try again."));
      if (/wrong password|session expired|unauthorized/i.test(String(err))) {
        router.replace("/admin");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function remove(order: AdminOrderRow) {
    if (!password) return;
    const ok = window.confirm(
      `Delete order for ${order.guestName} (${order.code})? This cannot be undone.`
    );
    if (!ok) return;
    setBusyId(order.id);
    try {
      await removeOrder({
        adminPassword: password,
        orderId: order.id as Id<"orders">,
      });
      toast.success(`Deleted ${order.code}`);
    } catch (err) {
      toast.error(friendlyError(err, "Couldn't delete that order. Try again."));
    } finally {
      setBusyId(null);
    }
  }

  async function copyLookup(order: AdminOrderRow) {
    const url = `${window.location.origin}/lookup?code=${order.code}`;
    const ok = await copyText(url);
    if (ok) toast.success("Guest ticket link copied");
    else toast.error("Couldn't copy — copy the order code manually.");
  }

  if (!password) {
    return (
      <main className="flex min-h-screen items-center justify-center text-sm text-[var(--hb-muted)]">
        Loading admin…
      </main>
    );
  }

  return (
    <AdminShell>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-4xl tracking-[0.05em] sm:text-5xl">
            ORDERS
          </h1>
          <p className="mt-1 text-sm text-[var(--hb-muted)]">
            Review receipts, confirm transfers, email tickets automatically.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--hb-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--hb-bg)]"
          >
            <Plus className="h-4 w-4" />
            Issue ticket
          </button>
          <button
            type="button"
            onClick={() => {
              downloadOrdersCsv(orders || []);
              toast.success("CSV downloaded");
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--hb-line)] px-4 py-2.5 text-sm"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Pending" value={String(stats.pending)} />
        <Stat label="Ready" value={String(stats.confirmed)} />
        <Stat label="Checked in" value={String(stats.checkedIn)} />
        <Stat label="Guests in" value={String(stats.guests)} />
        <Stat label="Sales" value={stats.revenueLabel} />
      </div>

      <div className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {tierStats.map(({ tier, qty, revenue }) => (
          <div
            key={tier.id}
            className="rounded-xl border border-white/10 bg-black/20 px-3 py-3"
          >
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--hb-muted)]">
              {tier.name}
            </p>
            <p className="mt-1 text-sm">
              <span className="font-semibold text-[var(--hb-ink)]">{qty}</span>
              <span className="text-[var(--hb-muted)]"> sold · </span>
              <span className="text-[var(--hb-highlight)]">
                {formatNaira(revenue)}
              </span>
            </p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, phone, code, transfer ref…"
          className="flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none ring-[var(--hb-accent)] focus:ring-1"
        />
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["pending", "Pending"],
              ["confirmed", "Ready"],
              ["checked_in", "In"],
              ["rejected", "Rejected"],
              ["all", "All"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={cn(
                "rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em]",
                filter === value
                  ? "bg-[var(--hb-accent)] text-[var(--hb-bg)]"
                  : "border border-white/10 text-[var(--hb-muted)]"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {orders === undefined ? (
        <p className="text-[var(--hb-muted)]">Loading orders…</p>
      ) : visible.length === 0 ? (
        <div className="hb-panel p-8 text-center text-[var(--hb-muted)]">
          No orders in this view yet.
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((order) => {
            const tier = getTier(order.tierId);
            const busy = busyId === order.id;
            const canShowQr =
              order.status === "confirmed" || order.status === "checked_in";
            return (
              <li key={order.id} className="hb-panel p-4 sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{order.guestName}</p>
                      <StatusBadge status={order.status} />
                      <SourceBadge source={order.source} />
                      {order.hasReceipt ? (
                        <span className="rounded-full bg-[var(--hb-highlight)]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--hb-highlight)]">
                          Receipt
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm text-[var(--hb-muted)]">
                      {tier?.name} · qty {order.quantity} ·{" "}
                      <span className="text-[var(--hb-highlight)]">
                        {formatNaira(order.total)}
                      </span>
                    </p>
                    <p className="text-sm text-[var(--hb-muted)]">
                      {order.email} · {order.phone}
                    </p>
                    <p className="text-sm">
                      Order{" "}
                      <span className="font-mono text-[var(--hb-ink)]">
                        {order.code}
                      </span>
                      {" · "}
                      Ticket{" "}
                      <span className="font-mono text-[var(--hb-ink)]">
                        {order.ticketCode}
                      </span>
                    </p>
                    <p className="text-sm text-[var(--hb-muted)]">
                      Transfer ref:{" "}
                      <span className="text-[var(--hb-ink)]">
                        {order.transferRef}
                      </span>
                    </p>
                    {order.notes ? (
                      <p className="text-sm text-[var(--hb-muted)]">
                        Notes: {order.notes}
                      </p>
                    ) : null}
                    {order.receiptUrl ? (
                      <a
                        href={order.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-[var(--hb-highlight)]"
                      >
                        Open receipt
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : null}
                    <p className="text-xs text-[var(--hb-muted)]">
                      {new Date(order.createdAt).toLocaleString()}
                      {order.checkedInAt
                        ? ` · In ${new Date(order.checkedInAt).toLocaleTimeString()}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 lg:max-w-sm lg:justify-end">
                    {order.status === "pending" ? (
                      <>
                        <ActionButton
                          disabled={busy}
                          onClick={() => void act(order.id, "confirm")}
                          primary
                        >
                          Confirm
                        </ActionButton>
                        <ActionButton
                          disabled={busy}
                          onClick={() => void act(order.id, "reject")}
                        >
                          Reject
                        </ActionButton>
                      </>
                    ) : null}
                    {order.status === "confirmed" ? (
                      <ActionButton
                        disabled={busy}
                        onClick={() => void act(order.id, "check_in")}
                        primary
                      >
                        Check in
                      </ActionButton>
                    ) : null}
                    {order.status === "checked_in" ? (
                      <ActionButton
                        disabled={busy}
                        onClick={() => void act(order.id, "undo_check_in")}
                      >
                        Undo check-in
                      </ActionButton>
                    ) : null}
                    {order.status === "rejected" ? (
                      <ActionButton
                        disabled={busy}
                        onClick={() => void act(order.id, "confirm")}
                        primary
                      >
                        Re-confirm
                      </ActionButton>
                    ) : null}
                    {canShowQr ? (
                      <ActionButton onClick={() => setTicketOrder(order)}>
                        <span className="inline-flex items-center gap-1.5">
                          <QrCode className="h-3.5 w-3.5" />
                          QR
                        </span>
                      </ActionButton>
                    ) : null}
                    <ActionButton onClick={() => void copyLookup(order)}>
                      Copy link
                    </ActionButton>
                    <ActionButton
                      disabled={busy}
                      onClick={() => void remove(order)}
                    >
                      <span className="inline-flex items-center gap-1.5 text-[var(--hb-danger)]">
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </span>
                    </ActionButton>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AdminCreateTicket
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(order) => {
          setTicketOrder(order);
          setFilter("all");
        }}
      />

      {ticketOrder ? (
        <AdminTicketModal
          order={ticketOrder}
          onClose={() => setTicketOrder(null)}
        />
      ) : null}
    </AdminShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="hb-panel p-4">
      <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--hb-muted)]">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl tracking-[0.04em] text-[var(--hb-highlight)]">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: AdminOrderRow["status"] }) {
  const styles: Record<AdminOrderRow["status"], string> = {
    pending: "bg-[var(--hb-warning)]/15 text-[var(--hb-warning)]",
    confirmed: "bg-[var(--hb-highlight)]/15 text-[var(--hb-highlight)]",
    checked_in: "bg-white/10 text-white",
    rejected: "bg-[var(--hb-danger)]/15 text-[var(--hb-danger)]",
  };
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
        styles[status]
      )}
    >
      {status.replace("_", " ")}
    </span>
  );
}

function SourceBadge({ source }: { source: AdminOrderRow["source"] }) {
  return (
    <span className="rounded-full border border-white/10 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.14em] text-[var(--hb-muted)]">
      {source}
    </span>
  );
}

function ActionButton({
  children,
  onClick,
  disabled,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50",
        primary
          ? "bg-[var(--hb-accent)] text-[var(--hb-bg)]"
          : "border border-white/15 text-[var(--hb-ink)]"
      )}
    >
      {children}
    </button>
  );
}
