"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Clock, Scissors, ShoppingBag, Users } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import type { Currency } from "@/lib/currency";
import { resolveMediaUrl } from "@/lib/media";
import { resolveGameLanguages } from "@/lib/game-languages";
import {
  buildGameImageAlt,
  resolveGameCategories,
} from "@/lib/game-categories";
import { useCart } from "./CartProvider";
import { DownloadGameButton } from "./DownloadGameButton";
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
  contentImages?: string[];
  fileVersion: string;
  languages?: string[];
}

const HOVER_PREVIEW_DELAY_MS = 1500;
const HOVER_SLIDE_INTERVAL_MS = 1800;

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

  const coverLinkRef = useRef<HTMLAnchorElement | null>(null);
  const coverImgRef = useRef<HTMLImageElement | null>(null);
  const [isCoverVisible, setIsCoverVisible] = useState(false);
  const [loadedCoverSrc, setLoadedCoverSrc] = useState<string | null>(null);
  const [failedCoverSrc, setFailedCoverSrc] = useState<string | null>(null);

  const coverSrc = resolveMediaUrl(game.coverImageUrl);
  const isCoverLoaded = loadedCoverSrc === coverSrc;
  const isCoverFailed = failedCoverSrc === coverSrc;
  const showCoverSpinner = !isCoverLoaded && !isCoverFailed;

  const contentImages = useMemo(() => {
    return Array.from(
      new Set((game.contentImages ?? []).filter(Boolean).map(resolveMediaUrl))
    ).filter((url) => url !== coverSrc);
  }, [game.contentImages, coverSrc]);

  const [isHoveringCover, setIsHoveringCover] = useState(false);
  const [isHoverPreviewActive, setIsHoverPreviewActive] = useState(false);
  const [activeContentIndex, setActiveContentIndex] = useState(0);
  const [loadedPreviewUrls, setLoadedPreviewUrls] = useState<Record<string, true>>({});
  const [failedPreviewUrls, setFailedPreviewUrls] = useState<Record<string, true>>({});
  const [lastVisiblePreviewUrl, setLastVisiblePreviewUrl] = useState<string | null>(null);

  const currentPreviewUrl =
    isHoverPreviewActive && contentImages.length > 0
      ? contentImages[activeContentIndex % contentImages.length]
      : null;
  const isCurrentPreviewLoaded = currentPreviewUrl
    ? Boolean(loadedPreviewUrls[currentPreviewUrl])
    : false;
  const isCurrentPreviewFailed = currentPreviewUrl
    ? Boolean(failedPreviewUrls[currentPreviewUrl])
    : false;

  useEffect(() => {
    const el = coverLinkRef.current;
    if (!el || isCoverVisible) return;

    if (typeof IntersectionObserver === "undefined") {
      const timer = setTimeout(() => setIsCoverVisible(true), 0);
      return () => clearTimeout(timer);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsCoverVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isCoverVisible]);

  useEffect(() => {
    if (!isCoverVisible || isCoverLoaded || isCoverFailed) return;
    const img = coverImgRef.current;
    if (!img || !img.complete) return;

    const frame = requestAnimationFrame(() => {
      if (img.naturalWidth > 0) {
        setLoadedCoverSrc(coverSrc);
      } else {
        setFailedCoverSrc(coverSrc);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [isCoverVisible, isCoverLoaded, isCoverFailed, coverSrc]);

  useEffect(() => {
    if (!isHoveringCover || isHoverPreviewActive || contentImages.length === 0) {
      return;
    }
    const timer = setTimeout(() => {
      setIsHoverPreviewActive(true);
    }, HOVER_PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isHoveringCover, isHoverPreviewActive, contentImages.length]);

  useEffect(() => {
    if (
      !isHoverPreviewActive ||
      !currentPreviewUrl ||
      !isCurrentPreviewLoaded ||
      contentImages.length <= 1
    ) {
      return;
    }
    const timer = setTimeout(() => {
      setLastVisiblePreviewUrl(currentPreviewUrl);
      setActiveContentIndex((prev) => (prev + 1) % contentImages.length);
    }, HOVER_SLIDE_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [
    isHoverPreviewActive,
    currentPreviewUrl,
    isCurrentPreviewLoaded,
    contentImages.length,
  ]);

  const playersLabel =
    game.minPlayers === game.maxPlayers
      ? `${game.minPlayers}`
      : `${game.minPlayers}–${game.maxPlayers}`;
  const gameLanguages = resolveGameLanguages(game.languages, locale);
  const gameCategories = resolveGameCategories(game);
  const imageAlt = buildGameImageAlt(title, gameCategories, t);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link
        ref={coverLinkRef}
        href={`/games/${game.slug}`}
        onMouseEnter={() => {
          if (contentImages.length > 0) {
            setIsHoveringCover(true);
          }
        }}
        onMouseLeave={() => {
          setIsHoveringCover(false);
          setIsHoverPreviewActive(false);
          setActiveContentIndex(0);
          setLastVisiblePreviewUrl(null);
        }}
        className="relative block aspect-square overflow-hidden bg-[var(--bg-linen)]"
      >
        {showCoverSpinner && (
          <div
            role="status"
            aria-label={locale === "en" ? "Loading image" : "Cargando imagen"}
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--bg-linen)]"
          >
            <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-[var(--border-warm)] border-t-[var(--accent-terracotta)]" />
          </div>
        )}
        {isCoverVisible && (
          <img
            ref={coverImgRef}
            src={coverSrc}
            alt={imageAlt}
            decoding="async"
            onLoad={() => setLoadedCoverSrc(coverSrc)}
            onError={() => setFailedCoverSrc(coverSrc)}
            className={`h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] ${
              isCoverLoaded ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
        {isHoverPreviewActive &&
          lastVisiblePreviewUrl &&
          lastVisiblePreviewUrl !== currentPreviewUrl && (
            <img
              src={lastVisiblePreviewUrl}
              alt={imageAlt}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          )}
        {isHoverPreviewActive && currentPreviewUrl && (
          <img
            key={currentPreviewUrl}
            src={currentPreviewUrl}
            alt={imageAlt}
            decoding="async"
            onLoad={() => {
              setLoadedPreviewUrls((prev) => ({
                ...prev,
                [currentPreviewUrl]: true,
              }));
              setLastVisiblePreviewUrl(currentPreviewUrl);
            }}
            onError={() => {
              const nextFailed = {
                ...failedPreviewUrls,
                [currentPreviewUrl]: true as const,
              };
              setFailedPreviewUrls(nextFailed);
              if (
                contentImages.length > 1 &&
                contentImages.some((url) => !nextFailed[url])
              ) {
                setActiveContentIndex((prev) => (prev + 1) % contentImages.length);
              }
            }}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] ${
              isCurrentPreviewLoaded ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
        {isHoverPreviewActive &&
          currentPreviewUrl &&
          !isCurrentPreviewLoaded &&
          !isCurrentPreviewFailed && (
            <div
              role="status"
              aria-label={locale === "en" ? "Loading preview" : "Cargando vista previa"}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/50 border-t-[var(--accent-terracotta)] shadow-sm" />
            </div>
          )}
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
          <span className="absolute bottom-3 left-3 rounded-full bg-[var(--accent-forest)] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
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
        <Link
          href={`/games/${game.slug}`}
          className="block font-display text-lg font-bold leading-snug text-[var(--ink)] transition group-hover:text-[var(--accent-terracotta)]"
        >
          {title}
        </Link>

        <p className="mt-1.5 line-clamp-2 text-sm text-[var(--ink-muted)]">
          {tagline}
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-[var(--border-warm)]/70 pt-3 text-xs text-[var(--ink-muted)]">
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

        <div className="mt-auto flex items-center gap-2.5 pt-4">
          {owned ? (
            <DownloadGameButton
              gameId={game.id}
              label={t.catalog.downloadNow}
              loadingLabel={t.library.downloading}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-forest)] px-3 py-2 text-x font-semibold text-white transition hover:opacity-90"
            />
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
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-s font-semibold transition ${
                inCart
                  ? "border border-[var(--border-warm)] bg-[var(--bg-linen)] text-[var(--ink-muted)]"
                  : "bg-[var(--accent-terracotta)] text-white hover:bg-[var(--accent-terracotta-dark)]"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {inCart ? t.catalog.addedToCart : t.catalog.addToCart}
            </button>
          )}
          <DualPriceBadge
            eurCents={game.priceCents}
            currency={currency}
            eurToUsdRate={eurToUsdRate}
            locale={locale}
            size="sm"
          />
        </div>
      </div>
    </article>
  );
}
