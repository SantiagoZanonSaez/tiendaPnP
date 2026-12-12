import { cookies, headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  dictionaries,
  normalizeLocale,
  type Dictionary,
  type Locale,
} from "./dictionaries";

export const LOCALE_COOKIE = "pnp_locale";

export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  if (cookieLocale === "es" || cookieLocale === "en") {
    return cookieLocale;
  }

  const headerStore = await headers();
  const acceptLang = headerStore.get("accept-language")?.toLowerCase() ?? "";
  if (acceptLang.startsWith("en") || acceptLang.includes(",en")) {
    return "en";
  }

  return DEFAULT_LOCALE;
}

export async function getDictionary(): Promise<{ locale: Locale; t: Dictionary }> {
  const locale = await getLocale();
  return {
    locale,
    t: dictionaries[locale],
  };
}

export { normalizeLocale };
