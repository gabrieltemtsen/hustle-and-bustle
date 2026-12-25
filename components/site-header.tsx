"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { EVENT, TICKET_SALES_OPEN } from "@/lib/event";
import { cn } from "@/lib/utils";

const links = [
  ...(TICKET_SALES_OPEN
    ? [{ href: "/#tickets", label: "Tickets" }, { href: "/#how", label: "How it works" }]
    : []),
  { href: "/lookup", label: "Find ticket" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--hb-line)] bg-[var(--hb-bg)]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="min-w-0">
          <p className="font-display text-2xl leading-none tracking-[0.08em] text-[var(--hb-ink)] sm:text-3xl">
            {EVENT.brand.toUpperCase()}
          </p>
          <p className="mt-0.5 text-[11px] uppercase tracking-[0.22em] text-[var(--hb-highlight)]">
            {EVENT.name} · {EVENT.dateLabel}
          </p>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-[var(--hb-muted)] transition hover:text-[var(--hb-ink)]"
            >
              {link.label}
            </Link>
          ))}
          {TICKET_SALES_OPEN && (
            <Link
              href="/#tickets"
              className="rounded-full bg-[var(--hb-accent)] px-4 py-2 text-sm font-semibold text-[var(--hb-bg)] transition hover:bg-white"
          >
            Get tickets
            </Link>
          )}
        </nav>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--hb-line)] text-[var(--hb-ink)] md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div
        className={cn(
          "border-t border-[var(--hb-line)] bg-[var(--hb-surface)] md:hidden",
          open ? "block" : "hidden"
        )}
      >
        <div className="flex flex-col gap-1 px-4 py-3">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-3 text-sm text-[var(--hb-ink)] hover:bg-white/5"
            >
              {link.label}
            </Link>
          ))}
          {TICKET_SALES_OPEN && (
            <Link
              href="/#tickets"
              onClick={() => setOpen(false)}
            className="mt-1 rounded-xl bg-[var(--hb-accent)] px-3 py-3 text-center text-sm font-semibold text-[var(--hb-bg)]"
          >
            Get tickets
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
