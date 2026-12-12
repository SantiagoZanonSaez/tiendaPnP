import type { Locale } from "./i18n/dictionaries";

export const GAME_LANGUAGE_CODES = ["es", "en", "de", "fr", "it", "pl"] as const;
export type GameLanguageCode = (typeof GAME_LANGUAGE_CODES)[number];

export interface GameLanguageMeta {
  code: GameLanguageCode;
  labelEs: string;
  labelEn: string;
  flagSrc: string;
}

export const GAME_LANGUAGES: GameLanguageMeta[] = [
  { code: "es", labelEs: "Castellano", labelEn: "Spanish", flagSrc: "/flags/es.png" },
  { code: "en", labelEs: "Inglés", labelEn: "English", flagSrc: "/flags/en.png" },
  { code: "de", labelEs: "Alemán", labelEn: "German", flagSrc: "/flags/de.png" },
  { code: "fr", labelEs: "Francés", labelEn: "French", flagSrc: "/flags/fr.png" },
  { code: "it", labelEs: "Italiano", labelEn: "Italian", flagSrc: "/flags/it.png" },
  { code: "pl", labelEs: "Polaco", labelEn: "Polish", flagSrc: "/flags/pl.png" },
];

const LANGUAGE_MAP = new Map<string, GameLanguageMeta>(
  GAME_LANGUAGES.map((lang) => [lang.code, lang])
);

export function resolveGameLanguages(
  codes: string[] | null | undefined,
  locale: Locale
): { code: GameLanguageCode; label: string; flagSrc: string }[] {
  const input = codes ?? [];
  const seen = new Set<string>();
  const resolved: { code: GameLanguageCode; label: string; flagSrc: string }[] = [];

  for (const raw of input) {
    const code = raw.trim().toLowerCase();
    if (seen.has(code)) continue;
    const meta = LANGUAGE_MAP.get(code);
    if (!meta) continue;
    seen.add(code);
    resolved.push({
      code: meta.code,
      label: locale === "en" ? meta.labelEn : meta.labelEs,
      flagSrc: meta.flagSrc,
    });
  }

  return resolved;
}
