import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/server";
import { listOrderedHeroBanners } from "@/lib/herobanner";
import { isR2Configured } from "@/lib/r2";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [{ locale, t }, session] = await Promise.all([getDictionary(), auth()]);

  if (!session?.user) {
    redirect("/login?callbackUrl=/admin");
  }
  if (session.user.role !== "ADMIN") {
    redirect("/");
  }

  const r2Ready = isR2Configured();

  const [games, orders, codes, users, publishers, heroBanners, contactMessages] = await Promise.all([
    prisma.game.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        items: { select: { id: true, gameTitleSnapshot: true } },
      },
    }),
    prisma.redeemCode.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        game: { select: { id: true, titleEs: true, titleEn: true } },
        games: {
          include: {
            game: { select: { id: true, titleEs: true, titleEn: true } },
          },
        },
        redemptions: {
          orderBy: { createdAt: "desc" },
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        preferredLocale: true,
        emailVerified: true,
        passwordHash: true,
        createdAt: true,
        accounts: {
          select: { provider: true },
        },
        _count: {
          select: { orders: true },
        },
        orders: {
          where: { buyerCountry: { not: null } },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { buyerCountry: true },
        },
        library: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            acquiredVia: true,
            createdAt: true,
            game: {
              select: {
                id: true,
                slug: true,
                titleEs: true,
                titleEn: true,
                coverImageUrl: true,
              },
            },
          },
        },
      },
    }),
    prisma.publisher.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    r2Ready ? listOrderedHeroBanners().catch(() => []) : Promise.resolve([]),
    prisma.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <AdminDashboard
      locale={locale}
      t={t}
      games={games.map((g) => ({
        ...g,
        publishAt: g.publishAt ? g.publishAt.toISOString() : null,
      }))}
      orders={orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        buyerEmail: o.buyerEmail,
        status: o.status,
        provider: o.provider,
        currency: o.currency,
        totalCents: o.totalCents,
        createdAt: o.createdAt.toISOString(),
        items: o.items,
      }))}
      codes={codes.map((c) => ({
        id: c.id,
        code: c.code,
        description: c.description,
        gameId: c.gameId,
        maxUses: c.maxUses,
        usedCount: c.usedCount,
        active: c.active,
        createdAt: c.createdAt.toISOString(),
        game: c.game,
        games: c.games,
        redemptions: c.redemptions.map((r) => ({
          id: r.id,
          createdAt: r.createdAt.toISOString(),
          user: r.user,
        })),
      }))}
      users={users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        preferredLocale: u.preferredLocale,
        emailVerified: u.emailVerified ? u.emailVerified.toISOString() : null,
        hasPassword: Boolean(u.passwordHash),
        authProviders: u.accounts.map((a) => a.provider),
        ordersCount: u._count.orders,
        country: u.orders[0]?.buyerCountry ?? null,
        createdAt: u.createdAt.toISOString(),
        library: u.library.map((entry) => ({
          id: entry.id,
          acquiredVia: entry.acquiredVia,
          createdAt: entry.createdAt.toISOString(),
          game: entry.game,
        })),
      }))}
      publishers={publishers}
      heroBanners={heroBanners}
      messages={contactMessages.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        orderNumber: m.orderNumber,
        message: m.message,
        replyText: m.replyText,
        repliedAt: m.repliedAt ? m.repliedAt.toISOString() : null,
        createdAt: m.createdAt.toISOString(),
      }))}
      r2Ready={r2Ready}
    />
  );
}
