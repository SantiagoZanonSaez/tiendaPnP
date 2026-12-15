"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, ShoppingBag, Sparkles } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useCart, type CartItem } from "./CartProvider";
import { DownloadGameButton } from "./DownloadGameButton";

export function GamePurchaseActions({
  game,
  owned,
  isLoggedIn,
  t,
}: {
  game: CartItem;
  owned: boolean;
  isLoggedIn: boolean;
  t: Dictionary;
}) {
  const router = useRouter();
  const { addItem, hasItem, openCart } = useCart();
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const inCart = hasItem(game.id);

  async function handleClaimFree() {
    if (!isLoggedIn) {
      addItem(game);
      router.push("/checkout");
      return;
    }

    setClaiming(true);
    setClaimError(null);
    try {
      const res = await fetch("/api/library/claim-free", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId: game.id }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "Error claiming free game");
      }
      router.refresh();
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : "Error");
    } finally {
      setClaiming(false);
    }
  }

  if (owned) {
    return (
      <div className="space-y-3 rounded-2xl border border-[var(--accent-forest)]/30 bg-[var(--accent-forest)]/10 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-forest)]">
          <Check className="h-4 w-4" />
          <span>{t.game.alreadyOwned}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <DownloadGameButton
            gameId={game.id}
            label={t.catalog.downloadNow}
            loadingLabel={t.library.downloading}
            iconClassName="h-4 w-4"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent-forest)] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90"
          />
          <Link
            href="/library"
            className="inline-flex items-center justify-center rounded-xl border border-[var(--accent-forest)]/40 bg-white px-4 py-3 text-sm font-semibold text-[var(--accent-forest)] transition hover:bg-[var(--bg-linen)]"
          >
            {t.game.goToLibrary}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {game.priceCents === 0 ? (
        <button
          type="button"
          onClick={handleClaimFree}
          disabled={claiming}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-forest)] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          {claiming ? t.checkout.processing : t.game.claimFree}
        </button>
      ) : (
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => (inCart ? openCart() : addItem(game))}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent-terracotta)] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-terracotta-dark)]"
          >
            <ShoppingBag className="h-4 w-4" />
            {inCart ? t.catalog.addedToCart : t.catalog.addToCart}
          </button>
          <button
            type="button"
            onClick={() => {
              addItem(game);
              router.push("/checkout");
            }}
            className="rounded-xl border border-[var(--ink)] bg-[var(--ink)] px-5 py-3.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {t.game.buyNow}
          </button>
        </div>
      )}

      {claimError && (
        <p className="text-xs font-medium text-red-700">{claimError}</p>
      )}
      <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
        {t.game.instantDownloadNote}
      </p>
    </div>
  );
}
