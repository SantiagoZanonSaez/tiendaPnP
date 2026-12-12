import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";

const gameSchema = z.object({
  slug: z.string().trim().min(2).max(120).optional(),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  priceCents: z.number().int().min(0).max(500000),
  category: z.enum([
    "STRATEGY",
    "CARD_GAME",
    "ROLL_AND_WRITE",
    "SOLO",
    "PARTY",
    "COOP",
    "ADVENTURE",
    "FAMILY",
  ]),
  minPlayers: z.number().int().min(1).max(20),
  maxPlayers: z.number().int().min(1).max(99),
  playTimeMin: z.number().int().min(1).max(600),
  playTimeMax: z.number().int().min(1).max(600),
  minAge: z.number().int().min(3).max(21),
  craftDifficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  pageCount: z.number().int().min(1).max(1000),
  paperFormat: z.string().trim().min(1).max(80),
  titleEs: z.string().trim().min(1).max(140),
  titleEn: z.string().trim().min(1).max(140),
  taglineEs: z.string().trim().min(1).max(240),
  taglineEn: z.string().trim().min(1).max(240),
  descriptionEs: z.string().trim().min(1),
  descriptionEn: z.string().trim().min(1),
  componentsEs: z.string().trim().min(1).max(300),
  componentsEn: z.string().trim().min(1).max(300),
  coverImageUrl: z.string().trim().min(1),
  galleryUrls: z.array(z.string().trim().min(1)).default([]),
  fileKey: z.string().trim().nullable().optional(),
  fileName: z.string().trim().nullable().optional(),
  fileSizeBytes: z.number().int().nullable().optional(),
  fileVersion: z.string().trim().min(1).max(24).default("1.0"),
});

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const games = await prisma.game.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ games });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = gameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos.", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const slug = slugify(parsed.data.slug || parsed.data.titleEn || parsed.data.titleEs);
  const existing = await prisma.game.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json(
      { error: `Ya existe un juego con slug "${slug}".` },
      { status: 409 }
    );
  }

  const game = await prisma.game.create({
    data: {
      ...parsed.data,
      slug,
      fileKey: parsed.data.fileKey || null,
      fileName: parsed.data.fileName || null,
      fileSizeBytes: parsed.data.fileSizeBytes ?? null,
      fileUpdatedAt: parsed.data.fileKey ? new Date() : null,
    },
  });

  return NextResponse.json({ game }, { status: 201 });
}
