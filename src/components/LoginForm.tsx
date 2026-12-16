"use client";

import Link from "next/link";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { ArrowLeft, KeyRound, Mail, Sparkles } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function LoginForm({
  t,
  callbackUrl,
  googleEnabled,
  magicLinkEnabled,
}: {
  t: Dictionary;
  callbackUrl: string;
  googleEnabled: boolean;
  magicLinkEnabled: boolean;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [magicSent, setMagicSent] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCredentials(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (!res || res.error) {
      setLoading(false);
      setError("Correo o contraseña incorrectos.");
      return;
    }

    const safeTarget =
      callbackUrl &&
      callbackUrl.startsWith("/") &&
      !callbackUrl.startsWith("//") &&
      !callbackUrl.startsWith("/login")
        ? callbackUrl
        : "/";
    window.location.assign(safeTarget);
  }

  async function handleMagicLink() {
    if (!email.trim()) {
      setError("Ingresa tu correo electrónico primero.");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await signIn("resend", {
      email,
      callbackUrl: callbackUrl || "/library",
      redirect: false,
    });
    setLoading(false);

    if (res?.error) {
      setError("No se pudo enviar el enlace mágico.");
      return;
    }
    setMagicSent(true);
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!forgotEmail.trim()) return;

    setLoading(true);
    setError(null);
    setForgotSent(false);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Error");
      }
      setForgotSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  if (forgotMode) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-8">
          <button
            type="button"
            onClick={() => {
              setForgotMode(false);
              setForgotSent(false);
              setError(null);
            }}
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--accent-terracotta)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.auth.backToLogin}
          </button>

          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            {t.auth.forgotTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
            {t.auth.forgotSubtitle}
          </p>

          <form onSubmit={handleForgotPassword} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {t.auth.email}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] py-2.5 pr-3 pl-9 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            {forgotSent && (
              <p className="rounded-lg bg-[var(--accent-forest)]/10 px-3 py-2 text-xs font-medium text-[var(--accent-forest)]">
                {t.auth.forgotSent}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[var(--accent-terracotta)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-terracotta-dark)] disabled:opacity-60"
            >
              {t.auth.forgotSubmit}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
          {t.auth.loginTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
          {t.auth.loginSubtitle}
        </p>

        {googleEnabled && (
          <div className="mt-5">
            <button
              type="button"
              onClick={() => signIn("google", { callbackUrl: callbackUrl || "/library" })}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-warm)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
            >
              {t.auth.submitGoogle}
            </button>
            <div className="my-5 flex items-center gap-3 text-xs text-[var(--ink-muted)]">
              <div className="h-px flex-1 bg-[var(--border-warm)]" />
              <span>{t.auth.or}</span>
              <div className="h-px flex-1 bg-[var(--border-warm)]" />
            </div>
          </div>
        )}

        <form onSubmit={handleCredentials} className="mt-5 space-y-4">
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
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {t.auth.password}
              </label>
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(email);
                  setForgotSent(false);
                  setError(null);
                  setForgotMode(true);
                }}
                className="text-xs font-semibold text-[var(--accent-terracotta)] hover:underline"
              >
                {t.auth.forgotPassword}
              </button>
            </div>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="password"
                required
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

          {magicSent && (
            <p className="rounded-lg bg-[var(--accent-forest)]/10 px-3 py-2 text-xs font-medium text-[var(--accent-forest)]">
              {t.auth.magicSent}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[var(--accent-terracotta)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-terracotta-dark)] disabled:opacity-60"
          >
            {t.auth.submitLogin}
          </button>

          {magicLinkEnabled && (
            <button
              type="button"
              disabled={loading}
              onClick={handleMagicLink}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
              {t.auth.submitMagic}
            </button>
          )}
        </form>

        <p className="mt-6 text-center text-sm text-[var(--ink-muted)]">
          {t.auth.noAccount}{" "}
          <Link
            href="/register"
            className="font-semibold text-[var(--accent-terracotta)] hover:underline"
          >
            {t.nav.register}
          </Link>
        </p>
      </div>
    </div>
  );
}
