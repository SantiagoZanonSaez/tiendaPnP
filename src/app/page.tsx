import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/server";
import { getCurrency, getEurToUsdRate } from "@/lib/currency-server";
import {
  getPublicMediaUrl,
  isImageKey,
  isR2Configured,
  listR2Objects,
} from "@/lib/r2";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { HeroBanner, type HeroBannerSlide } from "@/components/HeroBanner";
import type { PublicGame } from "@/components/GameCard";

export const dynamic = "force-dynamic";

async function getHeroSlides(): Promise<HeroBannerSlide[]> {
  if (!isR2Configured()) return [];
  try {
    const objects = await listR2Objects("herobanner/");
    return objects
      .filter((obj) => isImageKey(obj.key))
      .map((obj) => ({
        key: obj.key,
        url: getPublicMediaUrl(obj.key),
        alt: obj.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
      }));
  } catch (err) {
    console.error("Failed loading hero banner images from R2:", err);
    return [];
  }
}

export default async function HomePage() {
  const [{ locale, t }, currency, eurToUsdRate, session] = await Promise.all([
    getDictionary(),
    getCurrency(),
    getEurToUsdRate(),
    auth(),
  ]);

  const [games, libraryEntries, bannerSlides] = await Promise.all([
    prisma.game.findMany({
      where: { published: true },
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
  ]);

  const ownedGameIds = libraryEntries.map((entry) => entry.gameId);

  return (
    <div>
      <HeroBanner slides={bannerSlides} brandName={t.brand.name} />

      <CatalogBrowser
        games={games as PublicGame[]}
        ownedGameIds={ownedGameIds}
        locale={locale}
        currency={currency}
        eurToUsdRate={eurToUsdRate}
        t={t}
      />
    </div>
  );
}
