import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const codeSchema = z.object({
  code: z.string().trim().min(3).max(60),
  gameId: z.string().min(1),
  maxUses: z.number().int().min(1).max(10000).default(1),
});

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const codes = await prisma.redeemCode.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      game: { select: { titleEs: true, titleEn: true } },
    },
  });

  return NextResponse.json({ codes });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = codeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }

  const normalizedCode = parsed.data.code.toUpperCase();
  const existing = await prisma.redeemCode.findUnique({
    where: { code: normalizedCode },
  });
  if (existing) {
    return NextResponse.json(
      { error: "Ese código ya existe." },
      { status: 409 }
    );
  }

  const created = await prisma.redeemCode.create({
    data: {
      code: normalizedCode,
      gameId: parsed.data.gameId,
      maxUses: parsed.data.maxUses,
    },
    include: {
      game: { select: { titleEs: true, titleEn: true } },
    },
  });

  return NextResponse.json({ code: created }, { status: 201 });
}
