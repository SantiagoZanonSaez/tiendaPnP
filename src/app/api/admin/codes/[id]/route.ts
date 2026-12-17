import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const updateCodeSchema = z.object({
  maxUses: z.number().int().min(1).max(100000).optional(),
  description: z.string().trim().max(100).optional(),
  active: z.boolean().optional(),
  gameIds: z.array(z.string().min(1)).min(1).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateCodeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const existing = await prisma.redeemCode.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Código no encontrado." }, { status: 404 });
    }

    if (
      parsed.data.maxUses !== undefined &&
      parsed.data.maxUses < existing.usedCount
    ) {
      return NextResponse.json(
        {
          error: `Los usos disponibles no pueden ser menores que los usos ya canjeados (${existing.usedCount}).`,
        },
        { status: 400 }
      );
    }

    const normalizedGameIds = parsed.data.gameIds
      ? Array.from(new Set(parsed.data.gameIds))
      : undefined;

    if (normalizedGameIds) {
      const count = await prisma.game.count({
        where: { id: { in: normalizedGameIds } },
      });
      if (count !== normalizedGameIds.length) {
        return NextResponse.json(
          { error: "Alguno de los juegos seleccionados no existe." },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (normalizedGameIds) {
        await tx.redeemCodeGame.deleteMany({ where: { redeemCodeId: id } });
        await tx.redeemCodeGame.createMany({
          data: normalizedGameIds.map((gameId) => ({
            redeemCodeId: id,
            gameId,
          })),
        });
      }

      return tx.redeemCode.update({
        where: { id },
        data: {
          ...(parsed.data.maxUses !== undefined ? { maxUses: parsed.data.maxUses } : {}),
          ...(parsed.data.description !== undefined
            ? { description: parsed.data.description || null }
            : {}),
          ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
          ...(normalizedGameIds ? { gameId: normalizedGameIds[0] } : {}),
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
    });

    return NextResponse.json({ code: updated });
  } catch (err) {
    console.error("Error updating redeem code:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo actualizar el código." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.redeemCode.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Código no encontrado." }, { status: 404 });
    }

    await prisma.redeemCode.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("Error deleting redeem code:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo eliminar el código." },
      { status: 500 }
    );
  }
}
