import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sendContactReplyEmail } from "@/lib/email";

const ReplySchema = z.object({
  replyText: z.string().trim().min(1).max(1000),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ReplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "La respuesta es obligatoria y admite máximo 1000 caracteres." },
      { status: 400 }
    );
  }

  const existing = await prisma.contactMessage.findUnique({
    where: { id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Mensaje no encontrado" }, { status: 404 });
  }

  try {
    await sendContactReplyEmail({
      to: existing.email,
      recipientName: existing.name,
      originalMessage: existing.message,
      replyText: parsed.data.replyText,
    });

    const updated = await prisma.contactMessage.update({
      where: { id },
      data: {
        replyText: parsed.data.replyText,
        repliedAt: new Date(),
      },
    });

    return NextResponse.json({
      ok: true,
      message: {
        ...updated,
        repliedAt: updated.repliedAt ? updated.repliedAt.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("Failed sending contact reply email:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No se pudo enviar el correo de respuesta.",
      },
      { status: 500 }
    );
  }
}
