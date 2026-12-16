"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import type { Currency } from "@/lib/currency";
import { GAME_LANGUAGES } from "@/lib/game-languages";
import { resolveGameCategories, type GameCategoryKey } from "@/lib/game-categories";
import { GameCard, type PublicGame } from "./GameCard";

const FILTER_LANGUAGE_ORDER = ["es", "en", "fr", "de", "it", "pl"];

export function CatalogBrowser({
  games,
  ownedGameIds,
  locale,
  currency,
  eurToUsdRate,
  t,
  initialCategory,
  headingOverride,
}: {
  games: PublicGame[];
  ownedGameIds: string[];
  locale: Locale;
  currency: Currency;
  eurToUsdRate: number;
  t: Dictionary;
  initialCategory?: GameCategoryKey;
  headingOverride?: string;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>(initialCategory ?? "ALL");
  const [players, setPlayers] = useState<string>("ALL");
  const [language, setLanguage] = useState<string>("ALL");
  const [sort, setSort] = useState<string>("NEWEST");

  const ownedSet = useMemo(() => new Set(ownedGameIds), [ownedGameIds]);

  const orderedLanguages = useMemo(() => {
    const byCode = new Map(GAME_LANGUAGES.map((l) => [l.code as string, l]));
    return FILTER_LANGUAGE_ORDER.map((code) => byCode.get(code)).filter(
      (item): item is (typeof GAME_LANGUAGES)[number] => Boolean(item)
    );
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = games.filter((g) => {
      if (q) {
        const hay = `${g.titleEs} ${g.titleEn} ${g.taglineEs} ${g.taglineEn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (
        category !== "ALL" &&
        !resolveGameCategories(g).includes(category as keyof Dictionary["categories"])
      ) {
        return false;
      }
      if (language !== "ALL") {
        const gameLangs = (g.languages ?? []).map((c) => c.toLowerCase());
        if (!gameLangs.includes(language)) return false;
      }
      if (players === "SOLO" && g.minPlayers > 1) return false;
      if (players === "TWO" && !(g.minPlayers <= 2 && g.maxPlayers >= 2)) return false;
      if (players === "GROUP" && g.maxPlayers < 3) return false;
      return true;
    });

    if (sort === "PRICE_ASC") {
      return [...list].sort((a, b) => a.priceCents - b.priceCents);
    }
    if (sort === "PRICE_DESC") {
      return [...list].sort((a, b) => b.priceCents - a.priceCents);
    }
    return list;
  }, [games, search, category, players, language, sort]);

  const hasActiveFilters =
    search !== "" ||
    category !== "ALL" ||
    players !== "ALL" ||
    language !== "ALL";

  function clearFilters() {
    setSearch("");
    setCategory("ALL");
    setPlayers("ALL");
    setLanguage("ALL");
    setSort("NEWEST");
  }

  const heading =
    headingOverride && initialCategory && category === initialCategory
      ? headingOverride
      : t.catalog.title;

  return (
    <section id="catalog" className="mx-auto max-w-6xl px-4 py-10">
      <div className="relative mb-6 flex flex-col items-center justify-center gap-3 text-center">
        <h1 className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl">
          {heading}
        </h1>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-linen)] sm:absolute sm:right-0 sm:top-1/2 sm:-translate-y-1/2"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.catalog.clearFilters}
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="mb-8 grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-4 shadow-xs md:grid-cols-6">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.catalog.searchPlaceholder}
            className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] py-2 pr-3 pl-9 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-terracotta)] focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
        >
          <option value="ALL">{t.catalog.allCategories}</option>
          {(Object.keys(t.categories) as Array<keyof Dictionary["categories"]>).map(
            (key) => (
              <option key={key} value={key}>
                {t.categories[key]}
              </option>
            )
          )}
        </select>

        <select
          value={players}
          onChange={(e) => setPlayers(e.target.value)}
          className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
        >
          <option value="ALL">{t.catalog.playersAny}</option>
          <option value="SOLO">{t.catalog.playersSolo}</option>
          <option value="TWO">{t.catalog.playersTwo}</option>
          <option value="GROUP">{t.catalog.playersGroup}</option>
        </select>

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
        >
          <option value="ALL">{t.catalog.allLanguages}</option>
          {orderedLanguages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {locale === "en" ? lang.labelEn : lang.labelEs}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
        >
          <option value="NEWEST">{t.catalog.sortNewest}</option>
          <option value="PRICE_ASC">{t.catalog.sortPriceAsc}</option>
          <option value="PRICE_DESC">{t.catalog.sortPriceDesc}</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-warm)] bg-[var(--bg-card)]/60 py-14 text-center">
          <p className="font-display text-lg font-semibold text-[var(--ink)]">
            {t.catalog.noResults}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((game) => (
            <GameCard
              key={game.id}
              game={game}
              locale={locale}
              currency={currency}
              eurToUsdRate={eurToUsdRate}
              t={t}
              owned={ownedSet.has(game.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
