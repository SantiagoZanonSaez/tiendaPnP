import crypto from "crypto";
import { prisma } from "./prisma";
import { sendOrderConfirmationEmail } from "./email";
import { normalizeLocale } from "./i18n/dictionaries";

export function generateGuestAccessToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

/**
 * Idempotently marks an order as PAID, adds LibraryEntry records when linked to a user,
 * and dispatches the confirmation email with download / claim instructions.
 */
export async function fulfillOrder(
  orderId: string,
  providerPaymentId?: string | null
): Promise<{ claimedCount: number }> {
  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          game: {
            select: {
              id: true,
              titleEs: true,
              titleEn: true,
            },
          },
        },
      },
    },
  });

  if (!existing) {
    throw new Error(`Order not found: ${orderId}`);
  }

  const wasAlreadyPaid = existing.status === "PAID";

  // Check if a user already exists with this email so authenticated or matching accounts receive it
  let targetUserId = existing.userId;
  if (!targetUserId) {
    const matchedUser = await prisma.user.findUnique({
      where: { email: existing.buyerEmail.toLowerCase() },
      select: { id: true },
    });
    if (matchedUser) {
      targetUserId = matchedUser.id;
    }
  }

  const source =
    existing.provider === "FREE"
      ? "FREE"
      : existing.provider === "CODE"
        ? "REDEEM_CODE"
        : "PURCHASE";

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: orderId },
      data: {
        status: "PAID",
        ...(providerPaymentId ? { providerPaymentId } : {}),
        ...(targetUserId && !existing.userId ? { userId: targetUserId, claimedAt: new Date() } : {}),
      },
    });

    if (targetUserId && existing.items.length > 0) {
      await tx.libraryEntry.createMany({
        data: existing.items.map((item) => ({
          userId: targetUserId!,
          gameId: item.gameId,
          orderId: existing.id,
          acquiredVia: source,
        })),
        skipDuplicates: true,
      });
    }
  });

  if (!wasAlreadyPaid) {
    const locale = normalizeLocale(existing.locale);
    try {
      await sendOrderConfirmationEmail({
        to: existing.buyerEmail,
        buyerName: existing.buyerName,
        orderNumber: existing.orderNumber,
        currency: existing.currency,
        totalCents: existing.totalCents,
        guestAccessToken: existing.guestAccessToken,
        locale,
        isGuest: !targetUserId,
        items: existing.items.map((item) => ({
          title: locale === "en" ? item.game.titleEn : item.game.titleEs,
          priceCents: item.priceCents,
        })),
      });
    } catch (err) {
      console.error("Failed to send order confirmation email:", err);
    }
  }

  return { claimedCount: targetUserId ? existing.items.length : 0 };
}

/**
 * Claims any paid guest orders matching the user's verified/registered email.
 */
export async function claimGuestOrdersForUser(
  userId: string,
  email: string
): Promise<number> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return 0;

  const pendingOrders = await prisma.order.findMany({
    where: {
      buyerEmail: normalizedEmail,
      status: "PAID",
      userId: null,
    },
    include: {
      items: true,
    },
  });

  if (pendingOrders.length === 0) return 0;

  const gameEntries: {
    userId: string;
    gameId: string;
    orderId: string;
    acquiredVia: "CLAIMED_GUEST";
  }[] = [];

  for (const order of pendingOrders) {
    for (const item of order.items) {
      gameEntries.push({
        userId,
        gameId: item.gameId,
        orderId: order.id,
        acquiredVia: "CLAIMED_GUEST",
      });
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.order.updateMany({
      where: {
        id: { in: pendingOrders.map((o) => o.id) },
      },
      data: {
        userId,
        claimedAt: new Date(),
      },
    });

    if (gameEntries.length > 0) {
      await tx.libraryEntry.createMany({
        data: gameEntries,
        skipDuplicates: true,
      });
    }
  });

  return gameEntries.length;
}

/**
 * Claims a single guest order by its secret guestAccessToken for the logged-in user.
 */
export async function claimOrderByToken(
  userId: string,
  guestAccessToken: string
): Promise<{ claimed: number; orderId?: string }> {
  const order = await prisma.order.findUnique({
    where: { guestAccessToken },
    include: { items: true },
  });

  if (!order || order.status !== "PAID") {
    return { claimed: 0 };
  }

  if (order.userId && order.userId !== userId) {
    throw new Error("Order already belongs to another account.");
  }

  await prisma.$transaction(async (tx) => {
    if (!order.userId) {
      await tx.order.update({
        where: { id: order.id },
        data: { userId, claimedAt: new Date() },
      });
    }

    if (order.items.length > 0) {
      await tx.libraryEntry.createMany({
        data: order.items.map((item) => ({
          userId,
          gameId: item.gameId,
          orderId: order.id,
          acquiredVia: "CLAIMED_GUEST",
        })),
        skipDuplicates: true,
      });
    }
  });

  return { claimed: order.items.length, orderId: order.id };
}
