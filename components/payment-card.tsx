"use client";

import { Copy, Check } from "lucide-react";
import { useState } from "react";
import { PAYMENT } from "@/lib/event";
import { copyText } from "@/lib/utils";
import { toast } from "sonner";

const rows = [
  { label: "Account number", value: PAYMENT.accountNumber },
  { label: "Account name", value: PAYMENT.accountName },
  { label: "Bank", value: PAYMENT.bankName },
];

export function PaymentCard({ amountLabel }: { amountLabel?: string }) {
  const [copied, setCopied] = useState<string | null>(null);

  async function onCopy(value: string, label: string) {
    const ok = await copyText(value);
    if (!ok) {
      toast.error(`Couldn't copy ${label.toLowerCase()}. Select and copy it manually.`);
      return;
    }
    setCopied(label);
    toast.success(`${label} copied`);
    window.setTimeout(() => setCopied(null), 1600);
  }

  return (
    <div className="hb-panel p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--hb-highlight)]">
            Pay by transfer
          </p>
          <p className="mt-1 text-sm text-[var(--hb-muted)]">
            Transfer the exact amount, then submit your reference below.
          </p>
        </div>
        {amountLabel ? (
          <p className="shrink-0 rounded-full bg-[var(--hb-highlight)]/15 px-3 py-1 text-sm font-semibold text-[var(--hb-highlight)]">
            {amountLabel}
          </p>
        ) : null}
      </div>

      <ul className="space-y-3">
        {rows.map((row) => (
          <li
            key={row.label}
            className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-black/30 px-3 py-3"
          >
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--hb-muted)]">
                {row.label}
              </p>
              <p className="truncate font-semibold text-[var(--hb-ink)]">
                {row.value}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onCopy(row.value, row.label)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--hb-line)] text-[var(--hb-highlight)] transition hover:bg-[var(--hb-accent)]/10"
              aria-label={`Copy ${row.label}`}
            >
              {copied === row.label ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
