"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, KeyRound } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function ResetPasswordForm({
  t,
  token,
}: {
  t: Dictionary;
  token: string;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError(t.auth.passwordMismatch);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const raw = await res.text();
      const data = raw ? (JSON.parse(raw) as { error?: string }) : {};
      if (!res.ok) {
        throw new Error(data.error || t.auth.resetInvalidToken);
      }
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.resetInvalidToken);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
          {t.auth.resetTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
          {t.auth.resetSubtitle}
        </p>

        {!token ? (
          <div className="mt-5 space-y-4">
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {t.auth.resetInvalidToken}
            </p>
            <Link
              href="/login"
              className="inline-block text-xs font-semibold text-[var(--accent-terracotta)] hover:underline"
            >
              {t.auth.backToLogin}
            </Link>
          </div>
        ) : done ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-2 rounded-xl border border-[var(--accent-forest)]/30 bg-[var(--accent-forest)]/10 p-4 text-sm font-medium text-[var(--accent-forest)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t.auth.resetSuccess}</span>
            </div>
            <Link
              href="/login"
              className="flex w-full items-center justify-center rounded-xl bg-[var(--accent-terracotta)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-terracotta-dark)]"
            >
              {t.nav.login}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {t.auth.newPassword}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] py-2.5 pr-3 pl-9 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {t.auth.confirmPassword}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] py-2.5 pr-3 pl-9 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[var(--accent-terracotta)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-terracotta-dark)] disabled:opacity-60"
            >
              {t.auth.resetSubmit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
