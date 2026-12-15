import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; redemptionId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id: redeemCodeId, redemptionId } = await context.params;

    const result = await prisma.$transaction(async (tx) => {
      const redemption = await tx.redeemCodeRedemption.findUnique({
        where: { id: redemptionId },
        include: {
          redeemCode: {
            select: {
              id: true,
              usedCount: true,
              gameId: true,
              games: {
                select: { gameId: true },
              },
            },
          },
        },
      });

      if (!redemption || redemption.redeemCodeId !== redeemCodeId) {
        return null;
      }

      const codeGameIds = Array.from(
        new Set(
          redemption.redeemCode.games.length > 0
            ? redemption.redeemCode.games.map((g) => g.gameId)
            : [redemption.redeemCode.gameId]
        )
      );

      // Keep any game that is still unlocked by another code redemption from the same user.
      const otherRedemptions = await tx.redeemCodeRedemption.findMany({
        where: {
          userId: redemption.userId,
          id: { not: redemptionId },
        },
        include: {
          redeemCode: {
            select: {
              gameId: true,
              games: {
                select: { gameId: true },
              },
            },
          },
        },
      });

      const stillCoveredByOtherCodes = new Set<string>();
      for (const other of otherRedemptions) {
        if (other.redeemCode.games.length > 0) {
          for (const g of other.redeemCode.games) {
            stillCoveredByOtherCodes.add(g.gameId);
          }
        } else {
          stillCoveredByOtherCodes.add(other.redeemCode.gameId);
        }
      }

      const gamesToRemove = codeGameIds.filter(
        (gid) => !stillCoveredByOtherCodes.has(gid)
      );

      await tx.redeemCodeRedemption.delete({
        where: { id: redemptionId },
      });

      await tx.redeemCode.update({
        where: { id: redeemCodeId },
        data: {
          usedCount: Math.max(0, redemption.redeemCode.usedCount - 1),
        },
      });

      let removedLibraryCount = 0;
      if (gamesToRemove.length > 0) {
        const removed = await tx.libraryEntry.deleteMany({
          where: {
            userId: redemption.userId,
            gameId: { in: gamesToRemove },
            acquiredVia: "REDEEM_CODE",
          },
        });
        removedLibraryCount = removed.count;
      }

      return { removedLibraryCount };
    });

    if (!result) {
      return NextResponse.json(
        { error: "Registro de canje no encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      deleted: true,
      removedLibraryCount: result.removedLibraryCount,
    });
  } catch (err) {
    console.error("Error deleting code redemption:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No se pudo eliminar el canje del usuario.",
      },
      { status: 500 }
    );
  }
}
