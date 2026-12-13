"use client";

import Link from "next/link";
import { Check, Clock, Download, Scissors, ShoppingBag, Users } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import type { Currency } from "@/lib/currency";
import { resolveMediaUrl } from "@/lib/media";
import { resolveGameLanguages } from "@/lib/game-languages";
import { resolveGameCategories } from "@/lib/game-categories";
import { useCart } from "./CartProvider";
import { DualPriceBadge } from "./DualPriceBadge";

export interface PublicGame {
  id: string;
  slug: string;
  featured: boolean;
  priceCents: number;
  category: keyof Dictionary["categories"];
  categories?: Array<keyof Dictionary["categories"]>;
  minPlayers: number;
  maxPlayers: number;
  playTimeMin: number;
  playTimeMax: number;
  craftDifficulty: keyof Dictionary["difficulty"];
  pageCount: number;
  titleEs: string;
  titleEn: string;
  taglineEs: string;
  taglineEn: string;
  coverImageUrl: string;
  fileVersion: string;
  languages?: string[];
}

export function GameCard({
  game,
  locale,
  currency,
  eurToUsdRate,
  t,
  owned,
}: {
  game: PublicGame;
  locale: Locale;
  currency: Currency;
  eurToUsdRate: number;
  t: Dictionary;
  owned: boolean;
}) {
  const { addItem, hasItem } = useCart();
  const inCart = hasItem(game.id);
  const title = locale === "en" ? game.titleEn : game.titleEs;
  const tagline = locale === "en" ? game.taglineEn : game.taglineEs;

  const playersLabel =
    game.minPlayers === game.maxPlayers
      ? `${game.minPlayers}`
      : `${game.minPlayers}–${game.maxPlayers}`;
  const gameLanguages = resolveGameLanguages(game.languages, locale);
  const gameCategories = resolveGameCategories(game);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={`/games/${game.slug}`} className="relative block aspect-square overflow-hidden bg-[var(--bg-linen)]">
        <img
          src={resolveMediaUrl(game.coverImageUrl)}
          alt={title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-1.5">
          {gameCategories.map((cat) => (
            <span
              key={cat}
              className="rounded-full bg-[var(--bg-paper)]/95 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink)] shadow-xs backdrop-blur-xs"
            >
              {t.categories[cat]}
            </span>
          ))}
          {game.featured && (
            <span className="rounded-full bg-[var(--accent-brass)] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
              {t.catalog.featured}
            </span>
          )}
        </div>
        {owned && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[var(--accent-forest)] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
            <Check className="h-3 w-3" />
            {t.catalog.inLibrary}
          </span>
        )}
        {gameLanguages.length > 0 && (
          <div className="absolute right-3 bottom-3 flex items-center gap-1 rounded-full bg-[var(--bg-paper)]/90 px-2 py-1 shadow-xs backdrop-blur-xs">
            {gameLanguages.map((lang) => (
              <img
                key={lang.code}
                src={lang.flagSrc}
                alt={lang.label}
                title={lang.label}
                className="h-5 w-5 rounded-full object-cover"
              />
            ))}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/games/${game.slug}`}
            className="font-display text-lg font-bold leading-snug text-[var(--ink)] transition group-hover:text-[var(--accent-terracotta)]"
          >
            {title}
          </Link>
          <DualPriceBadge
            eurCents={game.priceCents}
            currency={currency}
            eurToUsdRate={eurToUsdRate}
            locale={locale}
            size="sm"
          />
        </div>

        <p className="mt-1.5 line-clamp-2 text-sm text-[var(--ink-muted)]">
          {tagline}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[var(--border-warm)]/70 pt-3 text-xs text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
            {playersLabel}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
            {game.playTimeMin}–{game.playTimeMax}m
          </span>
          <span className="inline-flex items-center gap-1">
            <Scissors className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
            {t.difficulty[game.craftDifficulty]}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2">
          {owned ? (
            <a
              href={`/api/games/${game.id}/download`}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-forest)] px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90"
            >
              <Download className="h-3.5 w-3.5" />
              {t.catalog.downloadNow}
            </a>
          ) : (
            <button
              type="button"
              onClick={() =>
                addItem({
                  id: game.id,
                  slug: game.slug,
                  titleEs: game.titleEs,
                  titleEn: game.titleEn,
                  priceCents: game.priceCents,
                  coverImageUrl: game.coverImageUrl,
                  fileVersion: game.fileVersion,
                })
              }
              disabled={inCart}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                inCart
                  ? "border border-[var(--border-warm)] bg-[var(--bg-linen)] text-[var(--ink-muted)]"
                  : "bg-[var(--accent-terracotta)] text-white hover:bg-[var(--accent-terracotta-dark)]"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {inCart ? t.catalog.addedToCart : t.catalog.addToCart}
            </button>
          )}
          <Link
            href={`/games/${game.slug}`}
            className="rounded-xl border border-[var(--border-warm)] px-3 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
          >
            {t.catalog.viewGame}
          </Link>
        </div>
      </div>
    </article>
  );
}
