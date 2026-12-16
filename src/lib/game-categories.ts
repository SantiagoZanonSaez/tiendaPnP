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

export interface CategoryRouteMeta {
  slug: string;
  category: GameCategoryKey;
  h1Es: string;
  h1En: string;
}

export const CATEGORY_ROUTES: CategoryRouteMeta[] = [
  {
    slug: "solo-board-games",
    category: "SOLO",
    h1Es: "Descarga juegos de mesa solitarios print & play",
    h1En: "Download solo print & play board games",
  },
  {
    slug: "roll-and-write-games",
    category: "ROLL_AND_WRITE",
    h1Es: "Descarga juegos de mesa roll & write print & play",
    h1En: "Download roll & write print & play board games",
  },
  {
    slug: "flip-and-write-games",
    category: "FLIP_AND_WRITE",
    h1Es: "Descarga juegos de mesa flip & write print & play",
    h1En: "Download flip & write print & play board games",
  },
  {
    slug: "printable-card-games",
    category: "CARD_GAME",
    h1Es: "Descarga juegos de cartas print & play",
    h1En: "Download printable print & play card games",
  },
  {
    slug: "strategy-board-games",
    category: "STRATEGY",
    h1Es: "Descarga juegos de mesa de estrategia print & play",
    h1En: "Download strategy print & play board games",
  },
  {
    slug: "sports-board-games",
    category: "SPORTS",
    h1Es: "Descarga juegos de mesa de deportes print & play",
    h1En: "Download sports print & play board games",
  },
  {
    slug: "family-board-games",
    category: "FAMILY",
    h1Es: "Descarga juegos de mesa familiares print & play",
    h1En: "Download family print & play board games",
  },
  {
    slug: "adventure-board-games",
    category: "ADVENTURE",
    h1Es: "Descarga juegos de mesa de aventuras print & play",
    h1En: "Download adventure print & play board games",
  },
  {
    slug: "cooperative-board-games",
    category: "COOP",
    h1Es: "Descarga juegos de mesa de cooperativos print & play",
    h1En: "Download cooperative print & play board games",
  },
  {
    slug: "party-games-board-games",
    category: "PARTY",
    h1Es: "Descarga juegos de mesa de party print & play",
    h1En: "Download party print & play board games",
  },
];

const CATEGORY_BY_SLUG = new Map<string, CategoryRouteMeta>(
  CATEGORY_ROUTES.map((entry) => [entry.slug, entry])
);

export function getCategoryRouteBySlug(slug: string): CategoryRouteMeta | undefined {
  return CATEGORY_BY_SLUG.get(slug);
}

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
