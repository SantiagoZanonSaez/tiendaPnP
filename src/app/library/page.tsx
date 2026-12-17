import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/server";
import { getCurrency, getEurToUsdRate } from "@/lib/currency-server";
import { claimGuestOrdersForUser } from "@/lib/orders";
import { getPublicGameWhere } from "@/lib/game-visibility";
import { LibraryClient } from "@/components/LibraryClient";

export const dynamic = "force-dynamic";

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [query, { locale, t }, currency, eurToUsdRate, session] = await Promise.all([
    searchParams,
    getDictionary(),
    getCurrency(),
    getEurToUsdRate(),
    auth(),
  ]);

  const initialTab =
    query.tab === "orders" ? "orders" : query.tab === "add" ? "add" : "games";

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/library");
  }

  // Ensure any past guest orders matching the user's email are claimed
  let newlyClaimedCount = 0;
  if (session.user.email) {
    newlyClaimedCount = await claimGuestOrdersForUser(
      session.user.id,
      session.user.email
    );
  }

  const [entries, orders, publishedGames] = await Promise.all([
    prisma.libraryEntry.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        game: {
          select: {
            id: true,
            slug: true,
            titleEs: true,
            titleEn: true,
            taglineEs: true,
            taglineEn: true,
            coverImageUrl: true,
            fileVersion: true,
            fileName: true,
            fileSizeBytes: true,
            category: true,
            categories: true,
          },
        },
      },
    }),
    prisma.order.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          select: {
            id: true,
            gameTitleSnapshot: true,
          },
        },
      },
    }),
    prisma.game.findMany({
      where: getPublicGameWhere(),
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        slug: true,
        titleEs: true,
        titleEn: true,
        taglineEs: true,
        taglineEn: true,
        priceCents: true,
        coverImageUrl: true,
        fileVersion: true,
        category: true,
        categories: true,
      },
    }),
  ]);

  const ownedSet = new Set(entries.map((e) => e.gameId));
  const availableGames = publishedGames.filter((g) => !ownedSet.has(g.id));

  return (
    <LibraryClient
      key={initialTab}
      locale={locale}
      currency={currency}
      eurToUsdRate={eurToUsdRate}
      t={t}
      initialTab={initialTab}
      newlyClaimedCount={newlyClaimedCount}
      entries={entries.map((e) => ({
        id: e.id,
        acquiredVia: e.acquiredVia,
        createdAt: e.createdAt.toISOString(),
        game: e.game,
      }))}
      orders={orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        provider: o.provider,
        currency: o.currency,
        totalCents: o.totalCents,
        guestAccessToken: o.guestAccessToken,
        createdAt: o.createdAt.toISOString(),
        items: o.items,
      }))}
      availableGames={availableGames}
    />
  );
}
