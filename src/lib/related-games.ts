import type { GameCategoryKey } from "./game-categories";
import { resolveGameCategories } from "./game-categories";

export interface RelatedGameCandidate {
  id: string;
  slug: string;
  featured: boolean;
  isExpansion: boolean;
  baseGameId: string | null;
  category: GameCategoryKey;
  categories: GameCategoryKey[];
  titleEs: string;
  titleEn: string;
  coverImageUrl: string;
  createdAt: Date;
}

const STOPWORDS = new Set([
  "de",
  "la",
  "el",
  "los",
  "las",
  "del",
  "y",
  "en",
  "un",
  "una",
  "the",
  "of",
  "and",
  "a",
  "an",
  "in",
  "on",
  "to",
  "for",
  "pnp",
  "print",
  "play",
  "edition",
  "edicion",
  "game",
  "juego",
]);

function normalizeTitle(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeTitle(normalized: string): string[] {
  return normalized
    .split(" ")
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

function bigramDice(a: string, b: string): number {
  const cleanA = a.replace(/\s+/g, "");
  const cleanB = b.replace(/\s+/g, "");
  if (cleanA.length < 2 || cleanB.length < 2) return 0;
  if (cleanA === cleanB) return 1;

  const bigramsA = new Map<string, number>();
  for (let i = 0; i < cleanA.length - 1; i++) {
    const bg = cleanA.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) ?? 0) + 1);
  }

  let matches = 0;
  for (let i = 0; i < cleanB.length - 1; i++) {
    const bg = cleanB.slice(i, i + 2);
    const count = bigramsA.get(bg) ?? 0;
    if (count > 0) {
      matches++;
      bigramsA.set(bg, count - 1);
    }
  }

  return (2 * matches) / (cleanA.length - 1 + (cleanB.length - 1));
}

function scoreSinglePair(aRaw: string, bRaw: string): number {
  const a = normalizeTitle(aRaw);
  const b = normalizeTitle(bRaw);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const tokensA = tokenizeTitle(a);
  const tokensB = new Set(tokenizeTitle(b));
  let sharedTokens = 0;
  for (const tok of tokensA) {
    if (tokensB.has(tok)) sharedTokens++;
  }

  const unionSize = new Set([...tokensA, ...tokensB]).size;
  const tokenJaccard = unionSize > 0 ? sharedTokens / unionSize : 0;

  let substringBonus = 0;
  if (a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a))) {
    substringBonus = 0.75;
  }

  const dice = bigramDice(a, b);
  return Math.max(
    substringBonus,
    tokenJaccard > 0 ? 0.35 + tokenJaccard * 0.65 : 0,
    dice
  );
}

export function computeNameSimilarity(
  current: { titleEs: string; titleEn: string },
  candidate: { titleEs: string; titleEn: string }
): number {
  return Math.max(
    scoreSinglePair(current.titleEs, candidate.titleEs),
    scoreSinglePair(current.titleEn, candidate.titleEn),
    scoreSinglePair(current.titleEs, candidate.titleEn),
    scoreSinglePair(current.titleEn, candidate.titleEs)
  );
}

export function selectRelatedGames(
  current: {
    id: string;
    category: GameCategoryKey;
    categories: GameCategoryKey[];
    titleEs: string;
    titleEn: string;
  },
  candidates: RelatedGameCandidate[],
  limit = 6
): RelatedGameCandidate[] {
  const currentCategories = new Set(resolveGameCategories(current));
  const selected: RelatedGameCandidate[] = [];
  const usedIds = new Set<string>([current.id]);

  // 1. Expansions of this game first
  const expansions = candidates
    .filter(
      (c) => !usedIds.has(c.id) && c.isExpansion && c.baseGameId === current.id
    )
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        b.createdAt.getTime() - a.createdAt.getTime()
    );

  for (const exp of expansions) {
    if (selected.length >= limit) return selected;
    selected.push(exp);
    usedIds.add(exp.id);
  }

  // 2. Games sharing at least one category
  const scoredSameCategory = candidates
    .filter((c) => !usedIds.has(c.id))
    .map((c) => {
      const overlap = resolveGameCategories(c).filter((cat) =>
        currentCategories.has(cat)
      ).length;
      return {
        game: c,
        overlap,
        nameScore: computeNameSimilarity(current, c),
      };
    })
    .filter((entry) => entry.overlap > 0)
    .sort(
      (a, b) =>
        b.overlap - a.overlap ||
        b.nameScore - a.nameScore ||
        Number(b.game.featured) - Number(a.game.featured) ||
        b.game.createdAt.getTime() - a.game.createdAt.getTime()
    );

  for (const entry of scoredSameCategory) {
    if (selected.length >= limit) return selected;
    selected.push(entry.game);
    usedIds.add(entry.game.id);
  }

  // 3. Games with a similar name
  const scoredSimilarName = candidates
    .filter((c) => !usedIds.has(c.id))
    .map((c) => ({
      game: c,
      nameScore: computeNameSimilarity(current, c),
    }))
    .filter((entry) => entry.nameScore >= 0.25)
    .sort(
      (a, b) =>
        b.nameScore - a.nameScore ||
        Number(b.game.featured) - Number(a.game.featured) ||
        b.game.createdAt.getTime() - a.game.createdAt.getTime()
    );

  for (const entry of scoredSimilarName) {
    if (selected.length >= limit) return selected;
    selected.push(entry.game);
    usedIds.add(entry.game.id);
  }

  return selected;
}
