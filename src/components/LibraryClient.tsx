"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  ExternalLink,
  PlusCircle,
  Receipt,
  ShoppingBag,
  Sparkles,
  Ticket,
} from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { normalizeCurrency, type Currency } from "@/lib/currency";
import { formatBytes, formatCurrencyAmount } from "@/lib/format";
import { resolveMediaUrl } from "@/lib/media";
import {
  buildGameImageAlt,
  resolveGameCategories,
} from "@/lib/game-categories";
import { useCart } from "./CartProvider";
import { DownloadGameButton } from "./DownloadGameButton";
import { DualPriceBadge } from "./DualPriceBadge";

export interface LibraryGameItem {
  id: string;
  acquiredVia: string;
  createdAt: string;
  game: {
    id: string;
    slug: string;
    titleEs: string;
    titleEn: string;
    taglineEs: string;
    taglineEn: string;
    coverImageUrl: string;
    fileVersion: string;
    fileName: string | null;
    fileSizeBytes: number | null;
    category: keyof Dictionary["categories"];
    categories?: Array<keyof Dictionary["categories"]>;
  };
}

export interface LibraryOrderItem {
  id: string;
  orderNumber: string;
  status: string;
  provider: string;
  currency: string;
  totalCents: number;
  guestAccessToken: string;
  createdAt: string;
  items: {
    id: string;
    gameTitleSnapshot: string;
  }[];
}

export interface AvailableToAddGame {
  id: string;
  slug: string;
  titleEs: string;
  titleEn: string;
  taglineEs: string;
  taglineEn: string;
  priceCents: number;
  coverImageUrl: string;
  fileVersion: string;
  category: keyof Dictionary["categories"];
  categories?: Array<keyof Dictionary["categories"]>;
}

export function LibraryClient({
  locale,
  currency,
  eurToUsdRate,
  t,
  initialTab = "games",
  entries,
  orders,
  availableGames,
  newlyClaimedCount,
}: {
  locale: Locale;
  currency: Currency;
  eurToUsdRate: number;
  t: Dictionary;
  initialTab?: "games" | "orders" | "add";
  entries: LibraryGameItem[];
  orders: LibraryOrderItem[];
  availableGames: AvailableToAddGame[];
  newlyClaimedCount: number;
}) {
  const router = useRouter();
  const { addItem, hasItem } = useCart();
  const [tab, setTab] = useState<"games" | "orders" | "add">(initialTab);
  const [redeemCode, setRedeemCode] = useState("");
  const [redeemMsg, setRedeemMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    if (!redeemCode.trim()) return;
    setRedeemLoading(true);
    setRedeemMsg(null);
    try {
      const res = await fetch("/api/library/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: redeemCode.trim() }),
      });
      const data = (await res.json()) as {
        error?: string;
        games?: { titleEs: string; titleEn: string }[];
      };
      if (!res.ok) {
        throw new Error(data.error || "Error");
      }
      setRedeemCode("");
      const addedCount = data.games?.length ?? 1;
      setRedeemMsg({
        ok: true,
        text:
          addedCount > 1
            ? locale === "en"
              ? `${addedCount} games added to your library!`
              : `¡${addedCount} juegos añadidos a tu biblioteca!`
            : t.library.redeemSuccess,
      });
      router.refresh();
    } catch (err) {
      setRedeemMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setRedeemLoading(false);
    }
  }

  async function handleClaimFree(gameId: string) {
    setClaimingId(gameId);
    try {
      const res = await fetch("/api/library/claim-free", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setClaimingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--ink)]">
            {t.library.title}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
            {t.library.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setTab("add")}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[var(--accent-terracotta)] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[var(--accent-terracotta-dark)]"
        >
          <PlusCircle className="h-4 w-4" />
          {t.library.tabAddMore}
        </button>
      </div>

      {newlyClaimedCount > 0 && (
        <div className="mt-5 rounded-xl border border-[var(--accent-forest)]/30 bg-[var(--accent-forest)]/10 px-4 py-3 text-sm font-medium text-[var(--accent-forest)]">
          {t.library.claimPendingNotice}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[var(--border-warm)] pb-3">
        <button
          type="button"
          onClick={() => setTab("games")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "games"
              ? "bg-[var(--ink)] text-white"
              : "bg-[var(--bg-card)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          {t.library.tabGames} ({entries.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "orders"
              ? "bg-[var(--ink)] text-white"
              : "bg-[var(--bg-card)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
          }`}
        >
          <Receipt className="h-4 w-4" />
          {t.library.tabOrders} ({orders.length})
        </button>
      </div>

      {/* Tab 1: My Games */}
      {tab === "games" && (
        <div className="mt-6">
          {entries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-warm)] bg-[var(--bg-card)] p-12 text-center">
              <h2 className="font-display text-xl font-bold text-[var(--ink)]">
                {t.library.emptyTitle}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-muted)]">
                {t.library.emptyBody}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setTab("add")}
                  className="rounded-xl bg-[var(--accent-terracotta)] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  {t.library.tabAddMore}
                </button>
                <Link
                  href="/"
                  className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)]"
                >
                  {t.library.exploreStore}
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {entries.map((entry) => {
                const title =
                  locale === "en" ? entry.game.titleEn : entry.game.titleEs;
                const tagline =
                  locale === "en" ? entry.game.taglineEn : entry.game.taglineEs;
                const imageAlt = buildGameImageAlt(
                  title,
                  resolveGameCategories(entry.game),
                  t
                );

                return (
                  <article
                    key={entry.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] shadow-xs"
                  >
                    <Link
                      href={`/games/${entry.game.slug}`}
                      className="aspect-square overflow-hidden bg-[var(--bg-linen)]"
                    >
                      <img
                        src={resolveMediaUrl(entry.game.coverImageUrl)}
                        alt={imageAlt}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col p-4">
                      <Link
                        href={`/games/${entry.game.slug}`}
                        className="font-display text-lg font-bold text-[var(--ink)] hover:text-[var(--accent-terracotta)]"
                      >
                        {title}
                      </Link>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-muted)]">
                        {tagline}
                      </p>
                      <p className="mt-3 font-mono text-[11px] text-[var(--ink-muted)]">
                        {entry.game.fileName || "PnP Bundle"} ·{" "}
                        {formatBytes(entry.game.fileSizeBytes)}
                      </p>

                      <div className="mt-4 flex gap-2 pt-2">
                        <DownloadGameButton
                          gameId={entry.game.id}
                          label={t.library.download}
                          loadingLabel={t.library.downloading}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-forest)] px-3 py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
                        />
                        <Link
                          href={`/games/${entry.game.slug}`}
                          className="rounded-xl border border-[var(--border-warm)] px-3 py-2.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                        >
                          {t.catalog.viewGame}
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Order History */}
      {tab === "orders" && (
        <div className="mt-6">
          {orders.length === 0 ? (
            <p className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--ink-muted)]">
              {t.library.noOrders}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/60 text-xs uppercase text-[var(--ink-muted)]">
                  <tr>
                    <th className="px-4 py-3">{t.order.orderNumber}</th>
                    <th className="px-4 py-3">{t.library.orderDate}</th>
                    <th className="px-4 py-3">{t.library.orderItems}</th>
                    <th className="px-4 py-3">{t.library.orderStatus}</th>
                    <th className="px-4 py-3">{t.library.orderTotal}</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-warm)]">
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[var(--ink)]">
                        {order.orderNumber}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                        {new Date(order.createdAt).toLocaleDateString(
                          locale === "en" ? "en-US" : "es-ES"
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--ink)]">
                        {order.items.map((i) => i.gameTitleSnapshot).join(", ")}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-[var(--bg-linen)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
                          {order.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        {formatCurrencyAmount(
                          order.totalCents,
                          normalizeCurrency(order.currency),
                          locale
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/order/${order.guestAccessToken}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-terracotta)] hover:underline"
                        >
                          <span>{t.library.viewOrder}</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Add More Games (Redeem Code + Quick Catalog Add) */}
      {tab === "add" && (
        <div className="mt-6 space-y-8">
          {/* Redeem code box */}
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-xs">
            <div className="flex items-start gap-3">
              <Ticket className="mt-0.5 h-5 w-5 text-[var(--accent-terracotta)]" />
              <div className="flex-1">
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                  {t.library.redeemTitle}
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  {t.library.redeemSubtitle}
                </p>

                <form
                  onSubmit={handleRedeem}
                  className="mt-4 flex flex-col gap-2.5 sm:flex-row"
                >
                  <input
                    type="text"
                    value={redeemCode}
                    onChange={(e) => setRedeemCode(e.target.value)}
                    placeholder={t.library.redeemPlaceholder}
                    className="flex-1 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3.5 py-2.5 font-mono text-sm uppercase text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={redeemLoading}
                    className="rounded-xl bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-terracotta)] disabled:opacity-60"
                  >
                    {t.library.redeemButton}
                  </button>
                </form>

                {redeemMsg && (
                  <p
                    className={`mt-3 text-sm font-medium ${
                      redeemMsg.ok ? "text-[var(--accent-forest)]" : "text-red-700"
                    }`}
                  >
                    {redeemMsg.text}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Games not yet in library */}
          <div>
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[var(--ink)]">
                  {t.library.addMoreTitle}
                </h2>
                <p className="text-sm text-[var(--ink-muted)]">
                  {t.library.addMoreSubtitle}
                </p>
              </div>
              <Link
                href="/"
                className="text-sm font-semibold text-[var(--accent-terracotta)] hover:underline"
              >
                {t.library.exploreStore} →
              </Link>
            </div>

            {availableGames.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--ink-muted)]">
                {locale === "es"
                  ? "¡Ya tienes todos los juegos publicados en tu biblioteca!"
                  : "You already own every published game in your library!"}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {availableGames.map((g) => {
                  const title = locale === "en" ? g.titleEn : g.titleEs;
                  const tagline = locale === "en" ? g.taglineEn : g.taglineEs;
                  const imageAlt = buildGameImageAlt(
                    title,
                    resolveGameCategories(g),
                    t
                  );
                  const inCart = hasItem(g.id);

                  return (
                    <div
                      key={g.id}
                      className="flex flex-col justify-between rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-4 shadow-xs"
                    >
                      <div className="flex gap-3">
                        <img
                          src={resolveMediaUrl(g.coverImageUrl)}
                          alt={imageAlt}
                          className="h-16 w-16 shrink-0 rounded-lg border border-[var(--border-warm)] object-cover"
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/games/${g.slug}`}
                            className="block truncate font-display font-bold text-[var(--ink)] hover:text-[var(--accent-terracotta)]"
                          >
                            {title}
                          </Link>
                          <p className="mt-0.5 line-clamp-2 text-xs text-[var(--ink-muted)]">
                            {tagline}
                          </p>
                          <div className="mt-1.5 inline-block">
                            <DualPriceBadge
                              eurCents={g.priceCents}
                              currency={currency}
                              eurToUsdRate={eurToUsdRate}
                              locale={locale}
                              size="sm"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-4">
                        {g.priceCents === 0 ? (
                          <button
                            type="button"
                            disabled={claimingId === g.id}
                            onClick={() => handleClaimFree(g.id)}
                            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-forest)] px-3 py-2 text-x font-semibold text-white hover:opacity-90 disabled:opacity-60"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            {t.game.claimFree}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={inCart}
                            onClick={() => addItem(g)}
                            className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-x font-semibold transition ${
                              inCart
                                ? "border border-[var(--border-warm)] bg-[var(--bg-linen)] text-[var(--ink-muted)]"
                                : "bg-[var(--accent-terracotta)] text-white hover:bg-[var(--accent-terracotta-dark)]"
                            }`}
                          >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            {inCart ? t.catalog.addedToCart : t.catalog.addToCart}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
