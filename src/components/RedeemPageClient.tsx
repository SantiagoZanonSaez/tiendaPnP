"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Ticket } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { resolveMediaUrl } from "@/lib/media";

interface RedeemedGameItem {
  id: string;
  slug: string;
  titleEs: string;
  titleEn: string;
  coverImageUrl: string;
}

export function RedeemPageClient({
  locale,
  t,
}: {
  locale: Locale;
  t: Dictionary;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addedGames, setAddedGames] = useState<RedeemedGameItem[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    setAddedGames([]);

    try {
      const res = await fetch("/api/library/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });

      const raw = await res.text();
      const data = raw
        ? (JSON.parse(raw) as {
            error?: string;
            games?: RedeemedGameItem[];
          })
        : {};

      if (!res.ok) {
        throw new Error(data.error || `Error (${res.status})`);
      }

      const unlocked = data.games ?? [];
      setAddedGames(unlocked);
      setCode("");
      setSuccessMsg(
        unlocked.length > 1
          ? locale === "en"
            ? `${unlocked.length} games added to your library!`
            : `¡${unlocked.length} juegos añadidos a tu biblioteca!`
          : t.library.redeemSuccess
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-sm"
      >
        <label
          htmlFor="redeem-code-input"
          className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]"
        >
          {t.redeemPage.codeLabel}
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Ticket className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--accent-terracotta)]" />
            <input
              id="redeem-code-input"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t.redeemPage.placeholder}
              disabled={loading}
              className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] py-3 pr-4 pl-10 font-mono text-sm uppercase text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-terracotta)] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[var(--accent-terracotta-dark)] disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {loading ? t.redeemPage.validating : t.redeemPage.submit}
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="mt-4 rounded-xl border border-[var(--accent-forest)]/30 bg-[var(--accent-forest)]/10 p-4">
            <p className="text-sm font-semibold text-[var(--accent-forest)]">
              {successMsg}
            </p>

            {addedGames.length > 0 && (
              <div className="mt-3 space-y-2">
                <p className="text-xs font-semibold text-[var(--ink)]">
                  {t.redeemPage.addedGamesTitle}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {addedGames.map((g) => (
                    <Link
                      key={g.id}
                      href={`/games/${g.slug}`}
                      className="flex items-center gap-3 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-2.5 transition hover:border-[var(--accent-terracotta)]"
                    >
                      <img
                        src={resolveMediaUrl(g.coverImageUrl)}
                        alt={locale === "en" ? g.titleEn : g.titleEs}
                        className="h-11 w-11 rounded-lg border border-[var(--border-warm)] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold text-[var(--ink)]">
                          {locale === "en" ? g.titleEn : g.titleEs}
                        </p>
                        <p className="text-xs text-[var(--accent-terracotta)]">
                          {t.redeemPage.viewGame} →
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4">
              <Link
                href="/library"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-forest)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95"
              >
                {t.redeemPage.goToLibrary}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
