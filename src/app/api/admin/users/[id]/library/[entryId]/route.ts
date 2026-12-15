import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; entryId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id: userId, entryId } = await context.params;

    const existing = await prisma.libraryEntry.findUnique({
      where: { id: entryId },
      select: { id: true, userId: true },
    });

    if (!existing || existing.userId !== userId) {
      return NextResponse.json(
        { error: "Juego no encontrado en la biblioteca del usuario." },
        { status: 404 }
      );
    }

    await prisma.libraryEntry.delete({ where: { id: entryId } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("Error deleting user library entry:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No se pudo eliminar el juego de la biblioteca del usuario.",
      },
      { status: 500 }
    );
  }
}
