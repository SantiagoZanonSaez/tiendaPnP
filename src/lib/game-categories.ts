import type { Dictionary } from "./i18n/dictionaries";

export const GAME_CATEGORIES = [
  "STRATEGY",
  "CARD_GAME",
  "ROLL_AND_WRITE",
  "FLIP_AND_WRITE",
  "SOLO",
  "PARTY",
  "COOP",
  "ADVENTURE",
  "FAMILY",
  "SPORTS",
] as const;

export type GameCategoryKey = (typeof GAME_CATEGORIES)[number];

export function normalizeGameCategories(
  categories: readonly GameCategoryKey[] | null | undefined,
  fallbackCategory: GameCategoryKey = "STRATEGY"
): GameCategoryKey[] {
  const validSet = new Set<string>(GAME_CATEGORIES);
  const result: GameCategoryKey[] = [];
  const seen = new Set<string>();

  for (const cat of categories ?? []) {
    if (!validSet.has(cat) || seen.has(cat)) continue;
    seen.add(cat);
    result.push(cat);
  }

  if (result.length === 0) {
    result.push(validSet.has(fallbackCategory) ? fallbackCategory : "STRATEGY");
  }

  return result;
}

export function resolveGameCategories<T extends string>(game: {
  category: T;
  categories?: readonly T[] | null;
}): T[] {
  const input = game.categories && game.categories.length > 0 ? game.categories : [game.category];
  const seen = new Set<T>();
  const resolved: T[] = [];

  for (const cat of input) {
    if (seen.has(cat)) continue;
    seen.add(cat);
    resolved.push(cat);
  }

  if (resolved.length === 0) {
    resolved.push(game.category);
  }

  return resolved;
}

export function buildGameImageAlt(
  title: string,
  categories: readonly (keyof Dictionary["categories"])[],
  t: Dictionary
): string {
  const categoryText = categories.map((cat) => t.categories[cat]).join(", ");
  return categoryText
    ? `${title} printable ${categoryText} board game`
    : `${title} printable board game`;
}
