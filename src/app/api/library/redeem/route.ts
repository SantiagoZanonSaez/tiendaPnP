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
            select: { id: true, titleEs: true, titleEn: true },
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

      const existing = await tx.libraryEntry.findUnique({
        where: {
          userId_gameId: {
            userId: session.user.id,
            gameId: redeem.gameId,
          },
        },
      });
      if (existing) {
        throw new Error("Ya tienes este juego en tu biblioteca.");
      }

      await tx.redeemCode.update({
        where: { id: redeem.id },
        data: { usedCount: { increment: 1 } },
      });

      await tx.libraryEntry.create({
        data: {
          userId: session.user.id,
          gameId: redeem.gameId,
          acquiredVia: "REDEEM_CODE",
        },
      });

      return redeem.game;
    });

    return NextResponse.json({ success: true, game: result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo canjear el código." },
      { status: 400 }
    );
  }
}
