"use client";

import { FormEvent, useMemo, useState } from "react";
import { useMutation } from "convex/react";
import { TICKET_TIERS, formatNaira, type TicketCategory } from "@/lib/event";
import type { AdminOrderRow } from "@/lib/admin-csv";
import { getAdminPassword } from "@/lib/admin-session";
import { friendlyError } from "@/lib/errors";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (order: AdminOrderRow) => void;
};

export function AdminCreateTicket({ open, onClose, onCreated }: Props) {
  const adminCreate = useMutation(api.orders.adminCreate);
  const [tierId, setTierId] = useState<TicketCategory>(TICKET_TIERS[0].id);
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
    const adminPassword = getAdminPassword();
    if (!adminPassword) {
      toast.error("Your staff session expired. Sign in again.");
      return;
    }
    if (!guestName.trim()) {
      toast.error("Enter the guest's full name.");
      return;
    }
    if (!phone.trim()) {
      toast.error("Enter the guest's phone or WhatsApp number.");
      return;
    }
    setSubmitting(true);
    try {
      const order = await adminCreate({
        adminPassword,
        tierId,
        quantity: qty,
        guestName,
        phone,
        email: email || undefined,
        transferRef: transferRef || undefined,
        notes: notes || undefined,
        source,
        checkIn,
      });
      onCreated(order as AdminOrderRow);
      toast.success(
        checkIn
          ? "Ticket issued and checked in"
          : "Ticket issued — guest can use QR / lookup"
      );
      setGuestName("");
      setPhone("");
      setEmail("");
      setTransferRef("");
      setNotes("");
      setCheckIn(false);
      onClose();
    } catch (err) {
      toast.error(friendlyError(err, "Couldn't issue that ticket. Try again."));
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
        <p className="text-xs uppercase tracking-[0.18em] text-[var(--hb-highlight)]">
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
          <Field label="Email (optional)" type="email" value={email} onChange={setEmail} />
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
            <span className="font-display text-2xl text-[var(--hb-highlight)]">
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
