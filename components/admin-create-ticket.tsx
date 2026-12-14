"use client";

import { FormEvent, useMemo, useState } from "react";
import { TICKET_TIERS, formatNaira, type TicketCategory } from "@/lib/event";
import type { Order } from "@/lib/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (order: Order) => void;
};

export function AdminCreateTicket({ open, onClose, onCreated }: Props) {
  const [tierId, setTierId] = useState<TicketCategory>("regular");
  const [quantity, setQuantity] = useState(1);
  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [transferRef, setTransferRef] = useState("");
  const [notes, setNotes] = useState("");
  const [source, setSource] = useState<"walkup" | "comp">("walkup");
  const [checkIn, setCheckIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const tier = useMemo(
    () => TICKET_TIERS.find((t) => t.id === tierId)!,
    [tierId]
  );
  const qty = tier.kind === "table" ? 1 : quantity;
  const total = source === "comp" ? 0 : tier.price * qty;

  if (!open) return null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tierId,
          quantity: qty,
          guestName,
          phone,
          email,
          transferRef,
          notes,
          source,
          confirm: true,
          checkIn,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create ticket");
      onCreated(data.order as Order);
      toast.success(checkIn ? "Ticket created & checked in" : "Ticket created");
      setGuestName("");
      setPhone("");
      setEmail("");
      setTransferRef("");
      setNotes("");
      setCheckIn(false);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Create failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close"
        onClick={onClose}
      />
      <form
        onSubmit={onSubmit}
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--hb-line)] bg-[var(--hb-surface)] p-5 shadow-2xl"
      >
        <p className="text-xs uppercase tracking-[0.18em] text-[var(--hb-accent)]">
          Issue ticket
        </p>
        <h2 className="font-display mt-1 text-3xl tracking-[0.05em]">
          WALK-UP / COMP
        </h2>
        <p className="mt-1 text-sm text-[var(--hb-muted)]">
          Create a confirmed ticket for door sales or complimentary guests.
        </p>

        <div className="mt-5 grid gap-3">
          <div className="grid grid-cols-2 gap-2">
            {(["walkup", "comp"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setSource(value)}
                className={cn(
                  "rounded-xl px-3 py-2.5 text-sm font-semibold capitalize",
                  source === value
                    ? "bg-[var(--hb-accent)] text-[var(--hb-bg)]"
                    : "border border-white/10 text-[var(--hb-muted)]"
                )}
              >
                {value === "walkup" ? "Paid walk-up" : "Complimentary"}
              </button>
            ))}
          </div>

          <label className="block">
            <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[var(--hb-muted)]">
              Ticket type
            </span>
            <select
              value={tierId}
              onChange={(e) => setTierId(e.target.value as TicketCategory)}
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none ring-[var(--hb-accent)] focus:ring-1"
            >
              {TICKET_TIERS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — {formatNaira(t.price)}
                </option>
              ))}
            </select>
          </label>

          {tier.kind === "ticket" ? (
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[var(--hb-muted)]">
                Quantity
              </span>
              <input
                type="number"
                min={1}
                max={20}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value) || 1)}
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none ring-[var(--hb-accent)] focus:ring-1"
              />
            </label>
          ) : null}

          <Field label="Guest name" value={guestName} onChange={setGuestName} required />
          <Field label="Phone / WhatsApp" value={phone} onChange={setPhone} required />
          <Field
            label="Email (optional)"
            type="email"
            value={email}
            onChange={setEmail}
          />
          {source === "walkup" ? (
            <Field
              label="Payment note / ref"
              value={transferRef}
              onChange={setTransferRef}
              placeholder="Cash, POS, transfer ref…"
            />
          ) : null}
          <label className="block">
            <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[var(--hb-muted)]">
              Notes
            </span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none ring-[var(--hb-accent)] focus:ring-1"
            />
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm">
            <input
              type="checkbox"
              checked={checkIn}
              onChange={(e) => setCheckIn(e.target.checked)}
              className="h-4 w-4 accent-[var(--hb-accent)]"
            />
            Check in immediately
          </label>

          <div className="flex items-center justify-between rounded-xl border border-[var(--hb-line)] bg-black/25 px-3 py-3">
            <span className="text-sm text-[var(--hb-muted)]">Total</span>
            <span className="font-display text-2xl text-[var(--hb-accent)]">
              {formatNaira(total)}
            </span>
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-white/15 px-4 py-3 text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 rounded-xl bg-[var(--hb-accent)] px-4 py-3 text-sm font-semibold text-[var(--hb-bg)] disabled:opacity-60"
          >
            {submitting ? "Creating…" : "Issue ticket"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[var(--hb-muted)]">
        {label}
      </span>
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none ring-[var(--hb-accent)] focus:ring-1"
      />
    </label>
  );
}
