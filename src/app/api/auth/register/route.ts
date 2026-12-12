import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { claimGuestOrdersForUser, claimOrderByToken } from "@/lib/orders";

const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email(),
  password: z.string().min(6).max(120),
  claimToken: z.string().trim().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos. Verifica correo y contraseña (mínimo 6 caracteres)." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Ya existe una cuenta registrada con este correo." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
        role: "USER",
      },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });

    let claimedCount = await claimGuestOrdersForUser(user.id, email);
    if (parsed.data.claimToken) {
      try {
        const extra = await claimOrderByToken(user.id, parsed.data.claimToken);
        claimedCount += extra.claimed;
      } catch {
        // Ignore invalid or mismatched claim tokens
      }
    }

    return NextResponse.json(
      { user, claimedCount },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "No se pudo crear la cuenta." },
      { status: 500 }
    );
  }
}
