import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { resolveMediaUrl } from "@/lib/media";
import { normalizeYouTubeUrl } from "@/lib/youtube";
import { GAME_LANGUAGE_CODES } from "@/lib/game-languages";
import { GAME_CATEGORIES, normalizeGameCategories } from "@/lib/game-categories";
import { parsePublishAtInput } from "@/lib/game-visibility";
import { formatAdminDbError } from "@/lib/prisma-error";

const categoryEnum = z.enum(GAME_CATEGORIES);

const gameSchema = z.object({
  slug: z.string().trim().max(120).optional().nullable(),
  published: z.boolean().default(false),
  publishAt: z.string().trim().nullable().optional(),
  featured: z.boolean().default(false),
  isExpansion: z.boolean().optional().default(false),
  baseGameId: z.string().trim().nullable().optional(),
  priceCents: z.number().int().min(0).max(500000),
  category: categoryEnum.optional(),
  categories: z.array(categoryEnum).min(1).optional(),
  minPlayers: z.number().int().min(1).max(20),
  maxPlayers: z.number().int().min(1).max(99),
  playTimeMin: z.number().int().min(1).max(600),
  playTimeMax: z.number().int().min(1).max(600),
  minAge: z.number().int().min(3).max(21),
  craftDifficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  pageCount: z.number().int().min(1).max(1000),
  paperFormat: z.string().trim().min(1).max(80),
  author: z.string().trim().max(140).optional().default(""),
  publisherId: z.string().trim().nullable().optional(),
  titleEs: z.string().trim().min(1).max(140),
  titleEn: z.string().trim().min(1).max(140),
  taglineEs: z.string().trim().min(1).max(400),
  taglineEn: z.string().trim().min(1).max(400),
  descriptionEs: z.string().trim().min(1),
  descriptionEn: z.string().trim().min(1),
  componentsEs: z.string().trim().min(1).max(500),
  componentsEn: z.string().trim().min(1).max(500),
  coverImageUrl: z.string().trim().min(1),
  galleryUrls: z.array(z.string().trim().min(1)).default([]),
  youtubeUrls: z.array(z.string().trim().min(1)).max(10).default([]),
  languages: z.array(z.enum(GAME_LANGUAGE_CODES)).max(6).default(["es", "en"]),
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
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = gameSchema.safeParse(body);
    if (!parsed.success) {
      const flattened = parsed.error.flatten();
      const fields = Object.entries(flattened.fieldErrors)
        .map(([field, msgs]) => `${field}: ${(msgs ?? []).join(", ")}`)
        .join(" | ");
      return NextResponse.json(
        {
          error: fields ? `Datos inválidos (${fields})` : "Datos inválidos.",
          issues: flattened,
        },
        { status: 400 }
      );
    }

    const rawSlug = parsed.data.slug?.trim();
    const slug =
      slugify(rawSlug || parsed.data.titleEn || parsed.data.titleEs) ||
      `game-${Date.now()}`;
    const existing = await prisma.game.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json(
        { error: `Ya existe un juego con slug "${slug}".` },
        { status: 409 }
      );
    }

    const normalizedYoutubeUrls = Array.from(
      new Set(
        parsed.data.youtubeUrls
          .map((url) => normalizeYouTubeUrl(url))
          .filter((url): url is string => Boolean(url))
      )
    ).slice(0, 10);

    const normalizedCategories = normalizeGameCategories(
      parsed.data.categories,
      parsed.data.category ?? "STRATEGY"
    );

    const normalizedPublisherId = parsed.data.publisherId?.trim() || null;
    if (normalizedPublisherId) {
      const publisherExists = await prisma.publisher.findUnique({
        where: { id: normalizedPublisherId },
        select: { id: true },
      });
      if (!publisherExists) {
        return NextResponse.json(
          { error: "La editorial seleccionada no existe." },
          { status: 400 }
        );
      }
    }

    const isExpansion = Boolean(parsed.data.isExpansion);
    const normalizedBaseGameId = isExpansion
      ? parsed.data.baseGameId?.trim() || null
      : null;

    if (isExpansion) {
      if (!normalizedBaseGameId) {
        return NextResponse.json(
          { error: "Selecciona el juego base para esta expansión." },
          { status: 400 }
        );
      }
      const baseGame = await prisma.game.findUnique({
        where: { id: normalizedBaseGameId },
        select: { id: true, isExpansion: true },
      });
      if (!baseGame || baseGame.isExpansion) {
        return NextResponse.json(
          { error: "El juego base seleccionado no es válido." },
          { status: 400 }
        );
      }
    }

    const parsedPublishAt = parsePublishAtInput(parsed.data.publishAt);
    if (!parsedPublishAt.ok) {
      return NextResponse.json(
        { error: "La fecha de publicación no es válida." },
        { status: 400 }
      );
    }

    const game = await prisma.game.create({
      data: {
        ...parsed.data,
        publishAt: parsedPublishAt.date,
        isExpansion,
        baseGameId: normalizedBaseGameId,
        author: parsed.data.author?.trim() ?? "",
        publisherId: normalizedPublisherId,
        category: normalizedCategories[0],
        categories: normalizedCategories,
        slug,
        coverImageUrl: resolveMediaUrl(parsed.data.coverImageUrl),
        galleryUrls: parsed.data.galleryUrls.map(resolveMediaUrl),
        youtubeUrls: normalizedYoutubeUrls,
        languages: Array.from(new Set(parsed.data.languages)),
        fileKey: parsed.data.fileKey || null,
        fileName: parsed.data.fileName || null,
        fileSizeBytes: parsed.data.fileSizeBytes ?? null,
        fileUpdatedAt: parsed.data.fileKey ? new Date() : null,
      },
    });

    return NextResponse.json({ game }, { status: 201 });
  } catch (err) {
    console.error("Error creating game:", err);
    return NextResponse.json(
      { error: formatAdminDbError(err, "No se pudo crear el juego") },
      { status: 500 }
    );
  }
}
