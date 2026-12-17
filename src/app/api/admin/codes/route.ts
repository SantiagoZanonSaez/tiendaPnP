import { randomInt } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const codeSchema = z
  .object({
    code: z.string().trim().min(3).max(60),
    description: z.string().trim().max(100).optional().default(""),
    gameId: z.string().min(1).optional(),
    gameIds: z.array(z.string().min(1)).min(1).optional(),
    maxUses: z.number().int().min(1).max(100000).default(1),
  })
  .refine((data) => Boolean((data.gameIds && data.gameIds.length > 0) || data.gameId), {
    message: "Debes seleccionar al menos un juego.",
  });

const ALPHANUMERIC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const TARGET_CODE_LENGTH = 16;

function padCodeToTargetLength(baseCode: string): string {
  const clean = baseCode.toUpperCase();
  if (clean.length >= TARGET_CODE_LENGTH) return clean;
  let suffix = "";
  const remaining = TARGET_CODE_LENGTH - clean.length;
  for (let i = 0; i < remaining; i++) {
    suffix += ALPHANUMERIC[randomInt(ALPHANUMERIC.length)];
  }
  return clean + suffix;
}

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const codes = await prisma.redeemCode.findMany({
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
  });

  return NextResponse.json({ codes });
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = codeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const gameIds = Array.from(
      new Set(
        parsed.data.gameIds && parsed.data.gameIds.length > 0
          ? parsed.data.gameIds
          : parsed.data.gameId
            ? [parsed.data.gameId]
            : []
      )
    );

    const existingGamesCount = await prisma.game.count({
      where: { id: { in: gameIds } },
    });
    if (existingGamesCount !== gameIds.length) {
      return NextResponse.json(
        { error: "Alguno de los juegos seleccionados no existe." },
        { status: 400 }
      );
    }

    const baseCode = parsed.data.code.toUpperCase();
    let finalCode = padCodeToTargetLength(baseCode);

    if (baseCode.length >= TARGET_CODE_LENGTH) {
      const existing = await prisma.redeemCode.findUnique({
        where: { code: finalCode },
      });
      if (existing) {
        return NextResponse.json(
          { error: "Ese código ya existe." },
          { status: 409 }
        );
      }
    } else {
      let uniqueFound = false;
      for (let attempt = 0; attempt < 5; attempt++) {
        const existing = await prisma.redeemCode.findUnique({
          where: { code: finalCode },
        });
        if (!existing) {
          uniqueFound = true;
          break;
        }
        finalCode = padCodeToTargetLength(baseCode);
      }
      if (!uniqueFound) {
        return NextResponse.json(
          { error: "No se pudo generar un código único. Inténtalo de nuevo." },
          { status: 409 }
        );
      }
    }

    const created = await prisma.redeemCode.create({
      data: {
        code: finalCode,
        description: parsed.data.description || null,
        gameId: gameIds[0],
        maxUses: parsed.data.maxUses,
        games: {
          create: gameIds.map((gameId) => ({ gameId })),
        },
      },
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
    });

    return NextResponse.json({ code: created }, { status: 201 });
  } catch (err) {
    console.error("Error creating redeem code:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo crear el código." },
      { status: 500 }
    );
  }
}
