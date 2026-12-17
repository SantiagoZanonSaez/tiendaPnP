import type { Prisma } from "@prisma/client";

export function getPublicGameWhere(now = new Date()): Prisma.GameWhereInput {
  return {
    published: true,
    OR: [{ publishAt: null }, { publishAt: { lte: now } }],
  };
}

export function isGamePubliclyVisible(
  game: { published: boolean; publishAt: Date | null },
  now = new Date()
): boolean {
  return game.published && (!game.publishAt || game.publishAt <= now);
}

export function parsePublishAtInput(
  value: string | null | undefined
): { ok: true; date: Date | null } | { ok: false } {
  if (value === undefined || value === null) {
    return { ok: true, date: null };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: true, date: null };
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return { ok: false };
  }
  return { ok: true, date: parsed };
}
