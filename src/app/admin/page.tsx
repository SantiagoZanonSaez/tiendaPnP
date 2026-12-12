import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/server";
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

  const [games, orders, codes] = await Promise.all([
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
        totalCents: o.totalCents,
        createdAt: o.createdAt.toISOString(),
        items: o.items,
      }))}
      codes={codes}
      r2Ready={isR2Configured()}
    />
  );
}
