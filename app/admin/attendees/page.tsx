"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { Download } from "lucide-react";
import { AdminShell } from "@/components/admin-shell";
import { EVENT } from "@/lib/event";
import { downloadOrdersCsv, type AdminOrderRow } from "@/lib/admin-csv";
import { getAdminPassword } from "@/lib/admin-session";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function AttendeesPage() {
  const router = useRouter();
  const [password, setPassword] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const pw = getAdminPassword();
    if (!pw) {
      router.replace("/admin");
      return;
    }
    setPassword(pw);
  }, [router]);

  const attendees = useQuery(
    api.orders.attendees,
    password ? { adminPassword: password } : "skip"
  );

  const visible = useMemo(() => {
    const list = attendees || [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (a) =>
        a.guestName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.phone.toLowerCase().includes(q) ||
        a.code.toLowerCase().includes(q) ||
        a.ticketCode.toLowerCase().includes(q)
    );
  }, [attendees, query]);

  function exportCsv() {
    const rows: AdminOrderRow[] = (attendees || []).map((a) => ({
      id: a.id,
      code: a.code,
      ticketCode: a.ticketCode,
      guestName: a.guestName,
      email: a.email,
      phone: a.phone,
      tierId: a.tierId,
      quantity: a.quantity,
      total: a.total,
      status: a.status,
      source: a.source,
      createdAt: a.createdAt,
      confirmedAt: a.confirmedAt,
      checkedInAt: a.checkedInAt,
    }));
    downloadOrdersCsv(rows, `hustle-bustle-attendees-${Date.now()}.csv`);
    toast.success("Attendee CSV downloaded");
  }

  if (!password) {
    return (
      <main className="flex min-h-screen items-center justify-center text-sm text-[var(--hb-muted)]">
        Loading…
      </main>
    );
  }

  return (
    <AdminShell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl tracking-[0.05em] sm:text-5xl">
            ATTENDEES
          </h1>
          <p className="mt-1 text-sm text-[var(--hb-muted)]">
            Confirmed + checked-in guests for {EVENT.name}.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--hb-line)] px-4 py-2.5 text-sm"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search guests…"
        className="mb-4 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none ring-[var(--hb-accent)] focus:ring-1"
      />

      {attendees === undefined ? (
        <p className="text-[var(--hb-muted)]">Loading guests…</p>
      ) : visible.length === 0 ? (
        <div className="hb-panel p-8 text-center text-[var(--hb-muted)]">
          No confirmed attendees yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--hb-line)]">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-black/40 text-[11px] uppercase tracking-[0.14em] text-[var(--hb-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Guest</th>
                <th className="px-4 py-3 font-medium">Ticket</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((guest) => (
                <tr key={guest.id} className="border-t border-white/5">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{guest.guestName}</p>
                    <p className="text-xs text-[var(--hb-muted)]">
                      {guest.tierName} · ×{guest.quantity} · {guest.totalLabel}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <div>{guest.code}</div>
                    <div className="text-[var(--hb-highlight)]">{guest.ticketCode}</div>
                  </td>
                  <td className="px-4 py-3 text-[var(--hb-muted)]">
                    <div>{guest.email}</div>
                    <div>{guest.phone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]",
                        guest.status === "checked_in"
                          ? "bg-white/10 text-white"
                          : "bg-[var(--hb-highlight)]/15 text-[var(--hb-highlight)]"
                      )}
                    >
                      {guest.status.replace("_", " ")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
