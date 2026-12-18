"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation } from "convex/react";
import { EVENT } from "@/lib/event";
import {
  clearAdminPassword,
  getAdminPassword,
  setAdminPassword,
} from "@/lib/admin-session";
import { friendlyError } from "@/lib/errors";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";

export default function AdminLoginPage() {
  const router = useRouter();
  const verifyAdmin = useMutation(api.orders.verifyAdmin);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const existing = getAdminPassword();
    if (!existing) {
      setChecking(false);
      return;
    }
    void verifyAdmin({ adminPassword: existing })
      .then(() => router.replace("/admin/dashboard"))
      .catch(() => {
        clearAdminPassword();
        setChecking(false);
      });
  }, [router, verifyAdmin]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
      toast.error(
        "Admin isn't connected yet. Refresh the page or check deployment settings."
      );
      return;
    }
    if (!password.trim()) {
      toast.error("Enter the staff password.");
      return;
    }
    setLoading(true);
    try {
      await verifyAdmin({ adminPassword: password });
      setAdminPassword(password);
      toast.success("Welcome back");
      router.push("/admin/dashboard");
    } catch (err) {
      toast.error(
        friendlyError(err, "Couldn't sign in. Check the password and try again.")
      );
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center text-sm text-[var(--hb-muted)]">
        Checking session…
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <Link
        href="/"
        className="mb-8 text-sm text-[var(--hb-muted)] hover:text-[var(--hb-ink)]"
      >
        ← Back to site
      </Link>
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--hb-highlight)]">
        {EVENT.brand} admin
      </p>
      <h1 className="font-display mt-2 text-5xl tracking-[0.05em]">
        STAFF ACCESS
      </h1>
      <p className="mt-3 text-sm text-[var(--hb-muted)]">
        Confirm payments, review receipts, issue tickets, and run door check-in.
      </p>

      <form onSubmit={onSubmit} className="hb-panel mt-8 space-y-4 p-5">
        <label className="block">
          <span className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-[var(--hb-muted)]">
            Password
          </span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none ring-[var(--hb-accent)] focus:ring-1"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[var(--hb-accent)] px-5 py-3.5 text-sm font-semibold text-[var(--hb-bg)] disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Enter dashboard"}
        </button>
      </form>
    </main>
  );
}
