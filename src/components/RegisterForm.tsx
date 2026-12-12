"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { KeyRound, Mail, User } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function RegisterForm({
  t,
  initialEmail,
  claimToken,
}: {
  t: Dictionary;
  initialEmail: string;
  claimToken: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          claimToken: claimToken || undefined,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Registration failed");
      }

      await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      router.push("/library");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
          {t.auth.registerTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
          {t.auth.registerSubtitle}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {t.auth.name}
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] py-2.5 pr-3 pl-9 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {t.auth.email}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] py-2.5 pr-3 pl-9 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {t.auth.password}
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
            {t.auth.submitRegister}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--ink-muted)]">
          {t.auth.hasAccount}{" "}
          <Link
            href="/login"
            className="font-semibold text-[var(--accent-terracotta)] hover:underline"
          >
            {t.nav.login}
          </Link>
        </p>
      </div>
    </div>
  );
}
