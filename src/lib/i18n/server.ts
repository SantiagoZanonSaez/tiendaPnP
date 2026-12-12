import { cookies, headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  dictionaries,
  normalizeLocale,
  type Dictionary,
  type Locale,
} from "./dictionaries";

export const LOCALE_COOKIE = "pnp_locale";

function detectLocaleFromAcceptLanguage(acceptLang: string): Locale {
  if (!acceptLang.trim()) return DEFAULT_LOCALE;

  const ranked = acceptLang
    .split(",")
    .map((part) => {
      const [rawTag, ...params] = part.trim().toLowerCase().split(";");
      const qParam = params.find((p) => p.trim().startsWith("q="));
      const q = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;
      return {
        tag: rawTag.trim(),
        q: Number.isFinite(q) ? q : 0,
      };
    })
    .filter((entry) => entry.tag && entry.tag !== "*")
    .sort((a, b) => b.q - a.q);

  const primary = ranked[0]?.tag ?? "";
  if (primary === "es" || primary.startsWith("es-")) {
    return "es";
  }

  return "en";
}

export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  if (cookieLocale === "es" || cookieLocale === "en") {
    return cookieLocale;
  }

  const headerStore = await headers();
  const acceptLang = headerStore.get("accept-language") ?? "";
  return detectLocaleFromAcceptLanguage(acceptLang);
}

export async function getDictionary(): Promise<{ locale: Locale; t: Dictionary }> {
  const locale = await getLocale();
  return {
    locale,
    t: dictionaries[locale],
  };
}

export { normalizeLocale };
