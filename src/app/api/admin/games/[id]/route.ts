import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { deleteR2Object } from "@/lib/r2";
import { resolveMediaUrl } from "@/lib/media";
import { normalizeYouTubeUrl } from "@/lib/youtube";
import { GAME_LANGUAGE_CODES } from "@/lib/game-languages";
import { GAME_CATEGORIES, normalizeGameCategories } from "@/lib/game-categories";
import { parsePublishAtInput } from "@/lib/game-visibility";
import { formatAdminDbError } from "@/lib/prisma-error";

const categoryEnum = z.enum(GAME_CATEGORIES);

const updateSchema = z.object({
  published: z.boolean().optional(),
  publishAt: z.string().trim().nullable().optional(),
  featured: z.boolean().optional(),
  isExpansion: z.boolean().optional(),
  baseGameId: z.string().trim().nullable().optional(),
  priceCents: z.number().int().min(0).max(500000).optional(),
  category: categoryEnum.optional(),
  categories: z.array(categoryEnum).min(1).optional(),
  minPlayers: z.number().int().min(1).max(20).optional(),
  maxPlayers: z.number().int().min(1).max(99).optional(),
  playTimeMin: z.number().int().min(1).max(600).optional(),
  playTimeMax: z.number().int().min(1).max(600).optional(),
  minAge: z.number().int().min(3).max(21).optional(),
  craftDifficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  pageCount: z.number().int().min(1).max(1000).optional(),
  paperFormat: z.string().trim().min(1).max(80).optional(),
  author: z.string().trim().max(140).optional(),
  publisherId: z.string().trim().nullable().optional(),
  titleEs: z.string().trim().min(1).max(140).optional(),
  titleEn: z.string().trim().min(1).max(140).optional(),
  taglineEs: z.string().trim().min(1).max(400).optional(),
  taglineEn: z.string().trim().min(1).max(400).optional(),
  descriptionEs: z.string().trim().min(1).optional(),
  descriptionEn: z.string().trim().min(1).optional(),
  componentsEs: z.string().trim().min(1).max(500).optional(),
  componentsEn: z.string().trim().min(1).max(500).optional(),
  coverImageUrl: z.string().trim().min(1).optional(),
  galleryUrls: z.array(z.string().trim().min(1)).optional(),
  youtubeUrls: z.array(z.string().trim().min(1)).max(10).optional(),
  languages: z.array(z.enum(GAME_LANGUAGE_CODES)).max(6).optional(),
  fileKey: z.string().trim().nullable().optional(),
  fileName: z.string().trim().nullable().optional(),
  fileSizeBytes: z.number().int().nullable().optional(),
  fileVersion: z.string().trim().min(1).max(24).optional(),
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
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    const existing = await prisma.game.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    const fileChanged =
      parsed.data.fileKey !== undefined && parsed.data.fileKey !== existing.fileKey;

    const categoryUpdate =
      parsed.data.categories !== undefined
        ? (() => {
            const normalized = normalizeGameCategories(
              parsed.data.categories,
              parsed.data.category ?? existing.category
            );
            return {
              categories: normalized,
              category: normalized[0],
            };
          })()
        : parsed.data.category !== undefined
          ? {
              category: parsed.data.category,
              categories: [parsed.data.category],
            }
          : {};

    const normalizedPublisherId =
      parsed.data.publisherId !== undefined
        ? parsed.data.publisherId?.trim() || null
        : undefined;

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

    const nextIsExpansion = parsed.data.isExpansion ?? existing.isExpansion;
    const nextBaseGameId = nextIsExpansion
      ? parsed.data.baseGameId !== undefined
        ? parsed.data.baseGameId?.trim() || null
        : existing.baseGameId
      : null;

    if (nextIsExpansion) {
      if (!nextBaseGameId) {
        return NextResponse.json(
          { error: "Selecciona el juego base para esta expansión." },
          { status: 400 }
        );
      }
      if (nextBaseGameId === id) {
        return NextResponse.json(
          { error: "Un juego no puede ser expansión de sí mismo." },
          { status: 400 }
        );
      }
      const baseGame = await prisma.game.findUnique({
        where: { id: nextBaseGameId },
        select: { id: true, isExpansion: true },
      });
      if (!baseGame || baseGame.isExpansion) {
        return NextResponse.json(
          { error: "El juego base seleccionado no es válido." },
          { status: 400 }
        );
      }
    }

    const parsedPublishAt =
      parsed.data.publishAt !== undefined
        ? parsePublishAtInput(parsed.data.publishAt)
        : null;
    if (parsedPublishAt && !parsedPublishAt.ok) {
      return NextResponse.json(
        { error: "La fecha de publicación no es válida." },
        { status: 400 }
      );
    }

    const updated = await prisma.game.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsedPublishAt && parsedPublishAt.ok
          ? { publishAt: parsedPublishAt.date }
          : {}),
        ...(parsed.data.isExpansion !== undefined ||
        parsed.data.baseGameId !== undefined
          ? { isExpansion: nextIsExpansion, baseGameId: nextBaseGameId }
          : {}),
        ...(parsed.data.author !== undefined
          ? { author: parsed.data.author.trim() }
          : {}),
        ...(normalizedPublisherId !== undefined
          ? { publisherId: normalizedPublisherId }
          : {}),
        ...categoryUpdate,
        ...(parsed.data.coverImageUrl
          ? { coverImageUrl: resolveMediaUrl(parsed.data.coverImageUrl) }
          : {}),
        ...(parsed.data.galleryUrls
          ? { galleryUrls: parsed.data.galleryUrls.map(resolveMediaUrl) }
          : {}),
        ...(parsed.data.youtubeUrls
          ? {
              youtubeUrls: Array.from(
                new Set(
                  parsed.data.youtubeUrls
                    .map((url) => normalizeYouTubeUrl(url))
                    .filter((url): url is string => Boolean(url))
                )
              ).slice(0, 10),
            }
          : {}),
        ...(parsed.data.languages
          ? { languages: Array.from(new Set(parsed.data.languages)) }
          : {}),
        ...(fileChanged ? { fileUpdatedAt: new Date() } : {}),
      },
    });

    if (fileChanged && existing.fileKey && !existing.fileKey.startsWith("sample://")) {
      try {
        await deleteR2Object(existing.fileKey);
      } catch (err) {
        console.warn("Could not delete replaced R2 file:", err);
      }
    }

    return NextResponse.json({ game: updated });
  } catch (err) {
    console.error("Error updating game:", err);
    return NextResponse.json(
      { error: formatAdminDbError(err, "No se pudo actualizar el juego") },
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
    const orderCount = await prisma.orderItem.count({ where: { gameId: id } });
    if (orderCount > 0) {
      return NextResponse.json(
        {
          error:
            "Este juego tiene pedidos asociados. Oculta el juego (despublicar) en lugar de eliminarlo.",
        },
        { status: 409 }
      );
    }

    const deleted = await prisma.game.delete({ where: { id } });
    if (deleted.fileKey && !deleted.fileKey.startsWith("sample://")) {
      try {
        await deleteR2Object(deleted.fileKey);
      } catch {
        // Ignore cleanup failures
      }
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("Error deleting game:", err);
    return NextResponse.json(
      { error: formatAdminDbError(err, "No se pudo eliminar el juego") },
      { status: 500 }
    );
  }
}
