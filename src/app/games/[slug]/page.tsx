import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Clock,
  FileText,
  Globe,
  Layers,
  PenTool,
  Puzzle,
  Scissors,
  Users,
} from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/server";
import { getCurrency, getEurToUsdRate } from "@/lib/currency-server";
import { resolveGameLanguages } from "@/lib/game-languages";
import {
  buildGameImageAlt,
  resolveGameCategories,
} from "@/lib/game-categories";
import { resolveMediaUrl } from "@/lib/media";
import { selectRelatedGames } from "@/lib/related-games";
import {
  getPublicGameWhere,
  isGamePubliclyVisible,
} from "@/lib/game-visibility";
import {
  getPublicMediaUrl,
  isImageKey,
  isR2Configured,
  listR2Objects,
} from "@/lib/r2";
import { DualPriceBadge } from "@/components/DualPriceBadge";
import { GameGallery } from "@/components/GameGallery";
import { GamePurchaseActions } from "@/components/GamePurchaseActions";
import { YouTubeVideoGallery } from "@/components/YouTubeVideoGallery";

export const dynamic = "force-dynamic";

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ locale, t }, currency, eurToUsdRate, session] = await Promise.all([
    getDictionary(),
    getCurrency(),
    getEurToUsdRate(),
    auth(),
  ]);

  const game = await prisma.game.findUnique({
    where: { slug },
    include: {
      publisher: { select: { name: true } },
      baseGame: {
        select: {
          slug: true,
          titleEs: true,
          titleEn: true,
          published: true,
        },
      },
    },
  });

  if (!game) {
    notFound();
  }

  const [ownedEntry, folderImages, publishedCandidates] = await Promise.all([
    session?.user?.id
      ? prisma.libraryEntry.findUnique({
          where: {
            userId_gameId: {
              userId: session.user.id,
              gameId: game.id,
            },
          },
          select: { id: true },
        })
      : Promise.resolve(null),
    isR2Configured()
      ? listR2Objects(`game-content/${game.slug}/`)
          .then((objs) =>
            objs
              .filter((o) => isImageKey(o.key))
              .map((o) => getPublicMediaUrl(o.key))
          )
          .catch(() => [])
      : Promise.resolve([]),
    prisma.game.findMany({
      where: {
        ...getPublicGameWhere(),
        id: { not: game.id },
      },
      select: {
        id: true,
        slug: true,
        featured: true,
        isExpansion: true,
        baseGameId: true,
        category: true,
        categories: true,
        titleEs: true,
        titleEn: true,
        coverImageUrl: true,
        createdAt: true,
      },
    }),
  ]);

  if (
    !isGamePubliclyVisible(game) &&
    session?.user?.role !== "ADMIN" &&
    !ownedEntry
  ) {
    notFound();
  }

  const relatedGames = selectRelatedGames(game, publishedCandidates, 6);

  const title = locale === "en" ? game.titleEn : game.titleEs;
  const tagline = locale === "en" ? game.taglineEn : game.taglineEs;
  const description = locale === "en" ? game.descriptionEn : game.descriptionEs;
  const components = locale === "en" ? game.componentsEn : game.componentsEs;
  const playersLabel =
    game.minPlayers === game.maxPlayers
      ? `${game.minPlayers}`
      : `${game.minPlayers}–${game.maxPlayers}`;
  const gameLanguages = resolveGameLanguages(game.languages, locale);
  const gameCategories = resolveGameCategories(game);
  const imageAlt = buildGameImageAlt(title, gameCategories, t);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] transition hover:text-[var(--accent-terracotta)]"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.game.backToCatalog}
      </Link>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left: Image Gallery & Related Games */}
        <div className="space-y-8 lg:col-span-6">
          <GameGallery
            images={[game.coverImageUrl, ...game.galleryUrls, ...folderImages]}
            title={title}
            imageAlt={imageAlt}
          />

          {relatedGames.length > 0 && (
            <section className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-4 shadow-xs sm:p-5">
              <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                {t.game.relatedGames}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                {relatedGames.map((rel) => {
                  const relTitle = locale === "en" ? rel.titleEn : rel.titleEs;
                  const relAlt = buildGameImageAlt(
                    relTitle,
                    resolveGameCategories(rel),
                    t
                  );
                  return (
                    <Link
                      key={rel.id}
                      href={`/games/${rel.slug}`}
                      className="group flex min-w-0 flex-col"
                    >
                      <div className="aspect-square overflow-hidden rounded-xl border border-[var(--border-warm)] bg-[var(--bg-linen)]">
                        <img
                          src={resolveMediaUrl(rel.coverImageUrl)}
                          alt={relAlt}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
                        />
                      </div>
                      <span
                        title={relTitle}
                        className="mt-1.5 block w-full truncate text-center text-xs font-semibold leading-snug text-[var(--ink)] transition group-hover:text-[var(--accent-terracotta)]"
                      >
                        {relTitle}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right: Info & Purchase */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {resolveGameCategories(game).map((cat) => (
                <span
                  key={cat}
                  className="rounded-full bg-[var(--bg-linen)] px-3 py-1 text-xs font-semibold text-[var(--ink)]"
                >
                  {t.categories[cat]}
                </span>
              ))}
            </div>

            <div className="mt-3 flex items-start justify-between gap-4">
              <h1 className="font-display text-3xl font-bold text-[var(--ink)] sm:text-4xl">
                {title}
              </h1>
              {!ownedEntry && (
                <DualPriceBadge
                  eurCents={game.priceCents}
                  currency={currency}
                  eurToUsdRate={eurToUsdRate}
                  locale={locale}
                  size="lg"
                />
              )}
            </div>

            <p className="mt-2 text-base text-[var(--ink-muted)]">{tagline}</p>
          </div>

          {/* PnP Specs Grid */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-4 sm:grid-cols-3">
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                <Users className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                {t.game.players}
              </span>
              <p className="font-semibold text-sm text-[var(--ink)]">{playersLabel}</p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                <Clock className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                {t.game.duration}
              </span>
              <p className="font-semibold text-sm text-[var(--ink)]">
                {game.playTimeMin}–{game.playTimeMax} {t.game.minutes}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                <Scissors className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                {t.game.craftDifficulty}
              </span>
              <p className="font-semibold text-sm text-[var(--ink)]">
                {t.difficulty[game.craftDifficulty]}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                <FileText className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                {t.game.pages}
              </span>
              <p className="font-semibold text-sm text-[var(--ink)]">
                {game.pageCount}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                <Layers className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                {t.game.minAge}
              </span>
              <p className="font-semibold text-sm text-[var(--ink)]">
                {game.minAge}+ {t.game.years}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                <Building2 className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                {t.game.publisher}
              </span>
              <p className="font-semibold text-sm text-[var(--ink)]">
                {game.publisher?.name || "—"}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                <PenTool className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                {t.game.author}
              </span>
              <p className="font-semibold text-sm text-[var(--ink)]">
                {game.author?.trim() || "—"}
              </p>
            </div>
            {game.isExpansion && game.baseGame && (
              <div className="space-y-0.5">
                <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                  <Puzzle className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                  {t.game.expansionOf}
                </span>
                <Link
                  href={`/games/${game.baseGame.slug}`}
                  className="block font-semibold text-sm text-[var(--accent-terracotta)] hover:underline"
                >
                  {locale === "en" ? game.baseGame.titleEn : game.baseGame.titleEs}
                </Link>
              </div>
            )}
            <div className="space-y-1">
              <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                <Globe className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                {t.game.languages}
              </span>
              {gameLanguages.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {gameLanguages.map((lang) => (
                    <img
                      key={lang.code}
                      src={lang.flagSrc}
                      alt={lang.label}
                      title={lang.label}
                      className="h-6 w-6 rounded-full border border-[var(--border-warm)] object-cover shadow-2xs"
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm font-semibold text-[var(--ink-muted)]">—</p>
              )}
            </div>
          </div>

          <GamePurchaseActions
            game={{
              id: game.id,
              slug: game.slug,
              titleEs: game.titleEs,
              titleEn: game.titleEn,
              priceCents: game.priceCents,
              coverImageUrl: game.coverImageUrl,
              fileVersion: game.fileVersion,
            }}
            owned={Boolean(ownedEntry)}
            isLoggedIn={Boolean(session?.user)}
            t={t}
          />

          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-5 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                {locale === "es" ? "Sobre este juego" : "About this game"}
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--ink-muted)]">
                {description}
              </p>
            </div>

            <div className="border-t border-[var(--border-warm)] pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
                {t.game.componentsNeeded}
              </h3>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">{components}</p>
            </div>
          </div>
        </div>
      </div>

      <YouTubeVideoGallery urls={game.youtubeUrls} title={title} t={t} />
    </div>
  );
}
