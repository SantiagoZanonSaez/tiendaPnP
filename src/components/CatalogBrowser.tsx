"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { GameCard, type PublicGame } from "./GameCard";

export function CatalogBrowser({
  games,
  ownedGameIds,
  locale,
  t,
}: {
  games: PublicGame[];
  ownedGameIds: string[];
  locale: Locale;
  t: Dictionary;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("ALL");
  const [players, setPlayers] = useState<string>("ALL");
  const [difficulty, setDifficulty] = useState<string>("ALL");
  const [priceFilter, setPriceFilter] = useState<string>("ALL");
  const [sort, setSort] = useState<string>("NEWEST");

  const ownedSet = useMemo(() => new Set(ownedGameIds), [ownedGameIds]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = games.filter((g) => {
      if (q) {
        const hay = `${g.titleEs} ${g.titleEn} ${g.taglineEs} ${g.taglineEn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category !== "ALL" && g.category !== category) return false;
      if (difficulty !== "ALL" && g.craftDifficulty !== difficulty) return false;
      if (priceFilter === "FREE" && g.priceCents > 0) return false;
      if (priceFilter === "PAID" && g.priceCents === 0) return false;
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
  }, [games, search, category, players, difficulty, priceFilter, sort]);

  const hasActiveFilters =
    search !== "" ||
    category !== "ALL" ||
    players !== "ALL" ||
    difficulty !== "ALL" ||
    priceFilter !== "ALL";

  function clearFilters() {
    setSearch("");
    setCategory("ALL");
    setPlayers("ALL");
    setDifficulty("ALL");
    setPriceFilter("ALL");
    setSort("NEWEST");
  }

  return (
    <section id="catalog" className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl">
            {t.catalog.title}
          </h2>
          <!--<p className="mt-1 text-sm text-[var(--ink-muted)]">
            {t.catalog.subtitle}
          </p>-->
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-linen)]"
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
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
        >
          <option value="ALL">{t.catalog.allDifficulties}</option>
          <option value="EASY">{t.difficulty.EASY}</option>
          <option value="MEDIUM">{t.difficulty.MEDIUM}</option>
          <option value="HARD">{t.difficulty.HARD}</option>
        </select>

        <div className="flex gap-2">
          <select
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value)}
            className="w-1/2 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-2.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
          >
            <option value="ALL">{t.catalog.priceAll}</option>
            <option value="FREE">{t.catalog.priceFree}</option>
            <option value="PAID">{t.catalog.pricePaid}</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-1/2 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-2.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
          >
            <option value="NEWEST">{t.catalog.sortNewest}</option>
            <option value="PRICE_ASC">{t.catalog.sortPriceAsc}</option>
            <option value="PRICE_DESC">{t.catalog.sortPriceDesc}</option>
          </select>
        </div>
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
              t={t}
              owned={ownedSet.has(game.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
