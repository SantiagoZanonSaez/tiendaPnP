import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/format";
import { fulfillOrder, generateGuestAccessToken } from "@/lib/orders";
import { getLocale } from "@/lib/i18n/server";
import { isGamePubliclyVisible } from "@/lib/game-visibility";

const bodySchema = z.object({
  gameId: z.string().min(1),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid gameId" }, { status: 400 });
  }

  const game = await prisma.game.findUnique({
    where: { id: parsed.data.gameId },
  });

  if (!game || !isGamePubliclyVisible(game)) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  if (game.priceCents > 0) {
    return NextResponse.json(
      { error: "This game is not free." },
      { status: 400 }
    );
  }

  const existing = await prisma.libraryEntry.findUnique({
    where: {
      userId_gameId: {
        userId: session.user.id,
        gameId: game.id,
      },
    },
  });

  if (existing) {
    return NextResponse.json({ added: false, alreadyOwned: true });
  }

  const locale = await getLocale();
  const order = await prisma.order.create({
    data: {
      orderNumber: generateOrderNumber(),
      userId: session.user.id,
      buyerEmail: session.user.email.toLowerCase(),
      buyerName: session.user.name ?? null,
      status: "PENDING",
      provider: "FREE",
      totalCents: 0,
      locale,
      guestAccessToken: generateGuestAccessToken(),
      items: {
        create: {
          gameId: game.id,
          priceCents: 0,
          gameTitleSnapshot: locale === "en" ? game.titleEn : game.titleEs,
        },
      },
    },
  });

  await fulfillOrder(order.id);
  return NextResponse.json({ added: true });
}
