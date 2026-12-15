import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const redeemSchema = z.object({
  code: z.string().trim().min(3).max(60),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = redeemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Código inválido." }, { status: 400 });
  }

  const codeStr = parsed.data.code.toUpperCase();

  try {
    const result = await prisma.$transaction(async (tx) => {
      const redeem = await tx.redeemCode.findUnique({
        where: { code: codeStr },
        include: {
          game: {
            select: {
              id: true,
              slug: true,
              titleEs: true,
              titleEn: true,
              coverImageUrl: true,
            },
          },
          games: {
            include: {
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
      });

      if (!redeem || !redeem.active) {
        throw new Error("Código no encontrado o inactivo.");
      }
      if (redeem.expiresAt && redeem.expiresAt < new Date()) {
        throw new Error("Este código ha expirado.");
      }
      if (redeem.usedCount >= redeem.maxUses) {
        throw new Error("Este código ya alcanzó el límite de usos.");
      }

      const alreadyRedeemedByUser = await tx.redeemCodeRedemption.findUnique({
        where: {
          redeemCodeId_userId: {
            redeemCodeId: redeem.id,
            userId: session.user.id,
          },
        },
      });
      if (alreadyRedeemedByUser) {
        throw new Error("Ya has canjeado este código anteriormente.");
      }

      const targetGames =
        redeem.games.length > 0
          ? redeem.games.map((entry) => entry.game)
          : [redeem.game];

      const uniqueGamesMap = new Map(targetGames.map((g) => [g.id, g]));
      const uniqueGames = Array.from(uniqueGamesMap.values());

      const existingEntries = await tx.libraryEntry.findMany({
        where: {
          userId: session.user.id,
          gameId: { in: uniqueGames.map((g) => g.id) },
        },
        select: { gameId: true },
      });
      const ownedIds = new Set(existingEntries.map((e) => e.gameId));
      const gamesToAdd = uniqueGames.filter((g) => !ownedIds.has(g.id));

      if (gamesToAdd.length === 0) {
        throw new Error(
          uniqueGames.length > 1
            ? "Ya tienes todos los juegos de este código en tu biblioteca."
            : "Ya tienes este juego en tu biblioteca."
        );
      }

      await tx.redeemCode.update({
        where: { id: redeem.id },
        data: { usedCount: { increment: 1 } },
      });

      await tx.redeemCodeRedemption.create({
        data: {
          redeemCodeId: redeem.id,
          userId: session.user.id,
        },
      });

      await tx.libraryEntry.createMany({
        data: gamesToAdd.map((g) => ({
          userId: session.user.id,
          gameId: g.id,
          acquiredVia: "REDEEM_CODE",
        })),
        skipDuplicates: true,
      });

      return gamesToAdd;
    });

    return NextResponse.json({
      success: true,
      game: result[0],
      games: result,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo canjear el código." },
      { status: 400 }
    );
  }
}
