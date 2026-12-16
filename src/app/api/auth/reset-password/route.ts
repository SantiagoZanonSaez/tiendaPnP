import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const resetSchema = z.object({
  token: z.string().trim().min(10),
  password: z.string().min(6).max(120),
});

const RESET_PREFIX = "password-reset:";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Contraseña inválida (mínimo 6 caracteres)." },
        { status: 400 }
      );
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(parsed.data.token)
      .digest("hex");

    const record = await prisma.verificationToken.findFirst({
      where: {
        token: tokenHash,
        identifier: { startsWith: RESET_PREFIX },
      },
    });

    if (!record || record.expires < new Date()) {
      return NextResponse.json(
        { error: "El enlace de recuperación no es válido o ha caducado." },
        { status: 400 }
      );
    }

    const email = record.identifier.slice(RESET_PREFIX.length);
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Cuenta no encontrada." },
        { status: 404 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      prisma.verificationToken.deleteMany({
        where: { identifier: record.identifier },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json(
      { error: "No se pudo actualizar la contraseña." },
      { status: 500 }
    );
  }
}
