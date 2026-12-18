"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { Check, Minus, Plus, Upload, Users, X } from "lucide-react";
import {
  EVENT,
  TICKET_TIERS,
  formatNaira,
  type TicketCategory,
  type TicketTier,
} from "@/lib/event";
import { PaymentCard } from "@/components/payment-card";
import { cn } from "@/lib/utils";
import { friendlyError } from "@/lib/errors";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

type Step = "pick" | "pay" | "done";

type FormState = {
  guestName: string;
  email: string;
  phone: string;
  transferRef: string;
  notes: string;
};

const emptyForm: FormState = {
  guestName: "",
  email: "",
  phone: "",
  transferRef: "",
  notes: "",
};

const MAX_RECEIPT_BYTES = 8 * 1024 * 1024;

export function TicketShop() {
  const router = useRouter();
  const createOrder = useMutation(api.orders.create);
  const generateUploadUrl = useMutation(api.orders.generateUploadUrl);

  const [selectedId, setSelectedId] = useState<TicketCategory>(
    TICKET_TIERS[0].id
  );
  const [quantity, setQuantity] = useState(1);
  const [step, setStep] = useState<Step>("pick");
  const [form, setForm] = useState<FormState>(emptyForm);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [orderCode, setOrderCode] = useState<string | null>(null);

  const selected = useMemo(
    () => TICKET_TIERS.find((t) => t.id === selectedId) as TicketTier,
    [selectedId]
  );

  const effectiveQty = selected.kind === "table" ? 1 : quantity;
  const total = selected.price * effectiveQty;

  function selectTier(tier: TicketTier) {
    setSelectedId(tier.id);
    if (tier.kind === "table") setQuantity(1);
  }

  function onReceiptChange(file: File | null) {
    if (!file) {
      setReceiptFile(null);
      return;
    }
    if (file.size > MAX_RECEIPT_BYTES) {
      toast.error("Receipt is too large — please use a file under 8MB.");
      return;
    }
    const okType =
      file.type.startsWith("image/") || file.type === "application/pdf";
    if (!okType) {
      toast.error("Please upload a screenshot (image) or PDF of your receipt.");
      return;
    }
    setReceiptFile(file);
  }

  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
      toast.error(
        "Ticketing isn't connected yet. Please refresh the page and try again."
      );
      return;
    }

    if (!form.guestName.trim()) {
      toast.error("Enter your full name.");
      return;
    }
    if (!form.email.trim()) {
      toast.error("Enter your email so we can send ticket updates.");
      return;
    }
    if (!form.phone.trim()) {
      toast.error("Enter your phone or WhatsApp number.");
      return;
    }
    if (!form.transferRef.trim()) {
      toast.error("Enter your transfer reference or the name you paid with.");
      return;
    }

    setSubmitting(true);
    try {
      let receiptStorageId: Id<"_storage"> | undefined;
      let receiptFileName: string | undefined;

      if (receiptFile) {
        const uploadUrl = await generateUploadUrl();
        const result = await fetch(uploadUrl, {
          method: "POST",
          headers: {
            "Content-Type": receiptFile.type || "application/octet-stream",
          },
          body: receiptFile,
        });
        if (!result.ok) {
          throw new Error(
            "Couldn't upload your receipt. Try a smaller image or PDF (under 8MB)."
          );
        }
        const json = (await result.json()) as { storageId: Id<"_storage"> };
        receiptStorageId = json.storageId;
        receiptFileName = receiptFile.name;
      }

      const order = await createOrder({
        tierId: selected.id,
        quantity: effectiveQty,
        guestName: form.guestName,
        email: form.email,
        phone: form.phone,
        transferRef: form.transferRef,
        notes: form.notes || undefined,
        receiptStorageId,
        receiptFileName,
      });

      setOrderCode(order.code);
      setStep("done");
      toast.success("Order submitted — check your email for confirmation.");
    } catch (err) {
      toast.error(
        friendlyError(
          err,
          "We couldn't submit your order. Please try again."
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (step === "done" && orderCode) {
    return (
      <div className="hb-panel mx-auto max-w-xl p-6 text-center sm:p-8">
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--hb-highlight)]">
          Order received
        </p>
        <h3 className="font-display mt-3 text-4xl tracking-[0.06em]">
          WE&apos;RE VERIFYING YOUR PAYMENT
        </h3>
        <p className="mt-3 text-[var(--hb-muted)]">
          We emailed a receipt confirmation. Save your order code — QR unlocks
          after admin verifies.
        </p>
        <p className="mt-6 rounded-2xl border border-[var(--hb-line)] bg-black/40 px-4 py-5 font-display text-3xl tracking-[0.14em] text-[var(--hb-highlight)]">
          {orderCode}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => router.push(`/lookup?code=${orderCode}`)}
            className="rounded-xl bg-[var(--hb-accent)] px-5 py-3 text-sm font-semibold text-[var(--hb-bg)]"
          >
            Track ticket
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("pick");
              setForm(emptyForm);
              setReceiptFile(null);
              setOrderCode(null);
            }}
            className="rounded-xl border border-[var(--hb-line)] px-5 py-3 text-sm text-[var(--hb-ink)]"
          >
            Buy another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[var(--hb-highlight)]">
              Tickets & tables
            </p>
            <h2 className="font-display mt-1 text-4xl tracking-[0.05em] sm:text-5xl">
              PICK YOUR SPOT
            </h2>
          </div>
          <p className="hidden text-right text-xs text-[var(--hb-muted)] sm:block">
            {EVENT.dateLabel}
            <br />
            {EVENT.themeLabel}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {TICKET_TIERS.map((tier) => {
            const active = tier.id === selectedId;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => selectTier(tier)}
                className={cn(
                  "rounded-2xl border p-4 text-left transition",
                  active
                    ? "border-[var(--hb-accent)] bg-[var(--hb-accent)]/10 hb-glow"
                    : "border-white/10 bg-[var(--hb-surface)] hover:border-[var(--hb-accent)]/40"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--hb-muted)]">
                      {tier.kind === "table" ? "Table" : "Ticket"}
                    </p>
                    <p className="mt-1 font-semibold text-[var(--hb-ink)]">
                      {tier.name}
                    </p>
                  </div>
                  {active ? (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--hb-accent)] text-[var(--hb-bg)]">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 font-display text-3xl tracking-[0.04em] text-[var(--hb-highlight)]">
                  {formatNaira(tier.price)}
                </p>
                <p className="mt-2 text-sm text-[var(--hb-muted)]">
                  {tier.description}
                </p>
                <ul className="mt-3 space-y-1">
                  {tier.perks.slice(0, 3).map((perk) => (
                    <li
                      key={perk}
                      className="flex items-center gap-2 text-xs text-[var(--hb-ink)]/85"
                    >
                      <span className="h-1 w-1 rounded-full bg-[var(--hb-accent)]" />
                      {perk}
                    </li>
                  ))}
                </ul>
                {tier.kind === "table" ? (
                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-[var(--hb-highlight)]">
                    <Users className="h-3.5 w-3.5" />
                    Seats {tier.capacity}
                  </p>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="hb-panel sticky top-24 h-fit p-4 sm:p-5">
        {step === "pick" ? (
          <div className="space-y-5">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--hb-muted)]">
                Selected
              </p>
              <p className="mt-1 text-xl font-semibold">{selected.name}</p>
              <p className="text-sm text-[var(--hb-muted)]">
                {selected.perks.join(" · ")}
              </p>
            </div>

            {selected.kind === "ticket" ? (
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-3">
                <span className="text-sm text-[var(--hb-muted)]">Quantity</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--hb-line)]"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center text-lg font-semibold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--hb-line)]"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <p className="rounded-xl border border-white/10 bg-black/25 px-3 py-3 text-sm text-[var(--hb-muted)]">
                Tables are sold as a single package for {selected.capacity}{" "}
                guests.
              </p>
            )}

            <div className="flex items-end justify-between border-t border-white/10 pt-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[var(--hb-muted)]">
                  Total
                </p>
                <p className="font-display text-4xl tracking-[0.04em] text-[var(--hb-highlight)]">
                  {formatNaira(total)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep("pay")}
                className="rounded-xl bg-[var(--hb-accent)] px-5 py-3 text-sm font-semibold text-[var(--hb-bg)] transition hover:bg-white"
              >
                Continue
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submitOrder} className="space-y-4">
            <button
              type="button"
              onClick={() => setStep("pick")}
              className="text-sm text-[var(--hb-muted)] hover:text-[var(--hb-ink)]"
            >
              ← Change selection
            </button>

            <PaymentCard amountLabel={formatNaira(total)} />

            <div className="grid gap-3">
              <Field
                label="Full name"
                value={form.guestName}
                onChange={(v) => setForm((f) => ({ ...f, guestName: v }))}
                required
                autoComplete="name"
              />
              <Field
                label="Email"
                type="email"
                value={form.email}
                onChange={(v) => setForm((f) => ({ ...f, email: v }))}
                required
                autoComplete="email"
              />
              <Field
                label="Phone / WhatsApp"
                value={form.phone}
                onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
                required
                autoComplete="tel"
              />
              <Field
                label="Transfer reference"
                value={form.transferRef}
                onChange={(v) => setForm((f) => ({ ...f, transferRef: v }))}
                required
                placeholder="e.g. Moniepoint ref or name used"
              />

              <div>
                <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[var(--hb-muted)]">
                  Payment receipt (recommended)
                </span>
                {receiptFile ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--hb-line)] bg-black/30 px-3 py-3 text-sm">
                    <span className="truncate">{receiptFile.name}</span>
                    <button
                      type="button"
                      onClick={() => setReceiptFile(null)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10"
                      aria-label="Remove receipt"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-black/20 px-4 py-6 text-center transition hover:border-[var(--hb-highlight)]/50">
                    <Upload className="h-5 w-5 text-[var(--hb-highlight)]" />
                    <span className="text-sm text-[var(--hb-ink)]">
                      Upload screenshot or PDF
                    </span>
                    <span className="text-xs text-[var(--hb-muted)]">
                      Max 8MB · helps us verify faster
                    </span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) =>
                        onReceiptChange(e.target.files?.[0] || null)
                      }
                    />
                  </label>
                )}
              </div>

              <label className="block">
                <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[var(--hb-muted)]">
                  Notes (optional)
                </span>
                <textarea
                  value={form.notes}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, notes: e.target.value }))
                  }
                  rows={2}
                  className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none ring-[var(--hb-accent)] placeholder:text-white/30 focus:ring-1"
                  placeholder="Guest list, dietary notes…"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[var(--hb-accent)] px-5 py-3.5 text-sm font-semibold text-[var(--hb-bg)] transition hover:bg-white disabled:opacity-60"
            >
              {submitting ? "Submitting…" : "Submit for verification"}
            </button>
            <p className="text-center text-xs text-[var(--hb-muted)]">
              You&apos;ll get email updates, then a QR ticket after confirmation.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  autoComplete,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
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
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none ring-[var(--hb-accent)] placeholder:text-white/30 focus:ring-1"
      />
    </label>
  );
}
