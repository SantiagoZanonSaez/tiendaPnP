import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/server";
import { getCurrency, getEurToUsdRate } from "@/lib/currency-server";
import { listOrderedHeroBanners } from "@/lib/herobanner";
import { resolveMediaUrl } from "@/lib/media";
import type { GameCategoryKey } from "@/lib/game-categories";
import { getPublicGameWhere } from "@/lib/game-visibility";
import {
  getPublicMediaUrl,
  isImageKey,
  isR2Configured,
  listR2Objects,
} from "@/lib/r2";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { HeroBanner, type HeroBannerSlide } from "@/components/HeroBanner";
import type { PublicGame } from "@/components/GameCard";

async function getHeroSlides(): Promise<HeroBannerSlide[]> {
  try {
    const objects = await listOrderedHeroBanners();
    return objects.map((obj) => ({
      key: obj.key,
      url: obj.url,
      alt: obj.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
    }));
  } catch (err) {
    console.error("Failed loading hero banner images from R2:", err);
    return [];
  }
}

async function getGameContentImagesBySlug(): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (!isR2Configured()) return map;
  try {
    const objects = await listR2Objects("game-content/");
    for (const obj of objects) {
      if (!isImageKey(obj.key)) continue;
      const relative = obj.key.slice("game-content/".length);
      const slashIndex = relative.indexOf("/");
      if (slashIndex <= 0) continue;
      const slug = relative.slice(0, slashIndex);
      const url = getPublicMediaUrl(obj.key);
      const existing = map.get(slug);
      if (existing) {
        existing.push(url);
      } else {
        map.set(slug, [url]);
      }
    }
  } catch (err) {
    console.error("Failed loading game-content images from R2:", err);
  }
  return map;
}

export async function CatalogPageView({
  initialCategory,
  headingOverride,
}: {
  initialCategory?: GameCategoryKey;
  headingOverride?: string;
}) {
  const [{ locale, t }, currency, eurToUsdRate, session] = await Promise.all([
    getDictionary(),
    getCurrency(),
    getEurToUsdRate(),
    auth(),
  ]);

  const [games, libraryEntries, bannerSlides, contentBySlug] = await Promise.all([
    prisma.game.findMany({
      where: getPublicGameWhere(),
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        slug: true,
        featured: true,
        priceCents: true,
        category: true,
        categories: true,
        minPlayers: true,
        maxPlayers: true,
        playTimeMin: true,
        playTimeMax: true,
        craftDifficulty: true,
        pageCount: true,
        titleEs: true,
        titleEn: true,
        taglineEs: true,
        taglineEn: true,
        coverImageUrl: true,
        galleryUrls: true,
        fileVersion: true,
        languages: true,
      },
    }),
    session?.user?.id
      ? prisma.libraryEntry.findMany({
          where: { userId: session.user.id },
          select: { gameId: true },
        })
      : Promise.resolve([]),
    getHeroSlides(),
    getGameContentImagesBySlug(),
  ]);

  const ownedGameIds = libraryEntries.map((entry) => entry.gameId);
  const publicGames: PublicGame[] = games.map(({ galleryUrls, ...rest }) => {
    const resolvedCover = resolveMediaUrl(rest.coverImageUrl);
    const mergedContent = Array.from(
      new Set(
        [...galleryUrls, ...(contentBySlug.get(rest.slug) ?? [])]
          .filter(Boolean)
          .map(resolveMediaUrl)
      )
    ).filter((url) => url !== resolvedCover);

    return {
      ...rest,
      contentImages: mergedContent,
    };
  });

  return (
    <div>
      <HeroBanner
        slides={bannerSlides}
        brandName={t.brand.name}
        locale={locale}
        showLanguageToggle={!session?.user}
      />

      <CatalogBrowser
        key={initialCategory ?? "ALL"}
        games={publicGames}
        ownedGameIds={ownedGameIds}
        locale={locale}
        currency={currency}
        eurToUsdRate={eurToUsdRate}
        t={t}
        initialCategory={initialCategory}
        headingOverride={headingOverride}
      />
    </div>
  );
}
