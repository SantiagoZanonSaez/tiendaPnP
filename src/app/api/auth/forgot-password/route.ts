import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAppUrl } from "@/lib/checkout";
import { sendPasswordResetEmail } from "@/lib/email";
import { normalizeLocale } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

const forgotSchema = z.object({
  email: z.string().trim().email(),
});

const RESET_PREFIX = "password-reset:";
const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Introduce un correo electrónico válido." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const requestLocale = await getLocale();

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true, email: true, preferredLocale: true },
    });

    if (user) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto
        .createHash("sha256")
        .update(rawToken)
        .digest("hex");
      const identifier = `${RESET_PREFIX}${user.email.toLowerCase()}`;

      await prisma.$transaction([
        prisma.verificationToken.deleteMany({ where: { identifier } }),
        prisma.verificationToken.create({
          data: {
            identifier,
            token: tokenHash,
            expires: new Date(Date.now() + TOKEN_TTL_MS),
          },
        }),
      ]);

      const resetUrl = `${getAppUrl(request)}/reset-password?token=${encodeURIComponent(rawToken)}`;
      const locale = user.preferredLocale
        ? normalizeLocale(user.preferredLocale)
        : requestLocale;

      await sendPasswordResetEmail({
        to: user.email,
        resetUrl,
        locale,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json(
      { error: "No se pudo procesar la solicitud de recuperación." },
      { status: 500 }
    );
  }
}
