"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { EVENT } from "@/lib/event";
import { clearAdminPassword } from "@/lib/admin-session";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const nav = [
  { href: "/admin/dashboard", label: "Orders" },
  { href: "/admin/check-in", label: "Check-in" },
  { href: "/admin/attendees", label: "Guests" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  function logout() {
    clearAdminPassword();
    toast.success("Signed out");
    router.push("/admin");
  }

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <header className="sticky top-0 z-30 border-b border-[var(--hb-line)] bg-[var(--hb-bg)]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="font-display text-2xl tracking-[0.08em]">
              {EVENT.brand.toUpperCase()}
            </p>
            <p className="truncate text-[11px] uppercase tracking-[0.2em] text-[var(--hb-highlight)]">
              Admin · {EVENT.dateLabel}
            </p>
          </div>
          <nav className="hidden items-center gap-1 sm:flex sm:gap-2">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-3 py-2 text-sm transition",
                  pathname === item.href
                    ? "bg-[var(--hb-accent)] text-[var(--hb-bg)]"
                    : "text-[var(--hb-muted)] hover:text-[var(--hb-ink)]"
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/"
              className="rounded-full px-3 py-2 text-sm text-[var(--hb-muted)] hover:text-[var(--hb-ink)]"
            >
              Site
            </Link>
            <button
              type="button"
              onClick={logout}
              className="rounded-full border border-white/10 px-3 py-2 text-sm text-[var(--hb-muted)] hover:text-[var(--hb-ink)]"
            >
              Log out
            </button>
          </nav>
          <button
            type="button"
            onClick={logout}
            className="rounded-full border border-white/10 px-3 py-2 text-sm text-[var(--hb-muted)] sm:hidden"
          >
            Log out
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--hb-line)] bg-[var(--hb-bg)]/95 backdrop-blur-xl sm:hidden">
        <div className="grid grid-cols-4 gap-1 px-2 py-2">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-xl px-2 py-3 text-center text-[10px] font-semibold uppercase tracking-[0.1em]",
                pathname === item.href
                  ? "bg-[var(--hb-accent)] text-[var(--hb-bg)]"
                  : "text-[var(--hb-muted)]"
              )}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/"
            className="rounded-xl px-2 py-3 text-center text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--hb-muted)]"
          >
            Site
          </Link>
        </div>
      </nav>
    </div>
  );
}
