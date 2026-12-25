import Link from "next/link";
import { EVENT } from "@/lib/event";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--hb-line)] bg-black/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-display text-xl tracking-[0.08em]">
            {EVENT.brand.toUpperCase()}
          </p>
          <p className="mt-1 text-sm text-[var(--hb-muted)]">
            {[EVENT.name, EVENT.dateLabel, EVENT.timeLabel].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-1 text-sm text-[var(--hb-muted)]">{EVENT.venueLabel}</p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-[var(--hb-muted)]">
          <Link href="/lookup" className="hover:text-[var(--hb-highlight)]">
            Find ticket
          </Link>
        </div>
      </div>
    </footer>
  );
}
