"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { EVENT } from "@/lib/event";
import { toast } from "sonner";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const res = await fetch("/api/admin/session");
        const data = await res.json();
        if (active && data.authenticated) {
          router.replace("/admin/dashboard");
          return;
        }
      } catch {
        // stay on login
      } finally {
        if (active) setChecking(false);
      }
    }
    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      toast.success("Welcome back");
      router.push("/admin/dashboard");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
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
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--hb-accent)]">
        {EVENT.brand} admin
      </p>
      <h1 className="font-display mt-2 text-5xl tracking-[0.05em]">
        STAFF ACCESS
      </h1>
      <p className="mt-3 text-sm text-[var(--hb-muted)]">
        Confirm payments, issue walk-up tickets, and run door check-in.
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
