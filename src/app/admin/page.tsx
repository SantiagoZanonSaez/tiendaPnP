import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/server";
import {
  getPublicMediaUrl,
  isImageKey,
  isR2Configured,
  listR2Objects,
} from "@/lib/r2";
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

  const [games, orders, codes, heroBanners] = await Promise.all([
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
        game: { select: { titleEs: true, titleEn: true } },
      },
    }),
    r2Ready
      ? listR2Objects("herobanner/")
          .then((objs) =>
            objs
              .filter((o) => isImageKey(o.key))
              .map((o) => ({
                ...o,
                url: getPublicMediaUrl(o.key),
              }))
          )
          .catch(() => [])
      : Promise.resolve([]),
  ]);

  return (
    <AdminDashboard
      locale={locale}
      t={t}
      games={games}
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
      codes={codes}
      heroBanners={heroBanners}
      r2Ready={r2Ready}
    />
  );
}
