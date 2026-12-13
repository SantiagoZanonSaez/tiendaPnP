import type { Locale } from "./i18n/dictionaries";

export type Currency = "EUR" | "USD";

export const DEFAULT_CURRENCY: Currency = "EUR";
export const CURRENCY_COOKIE = "pnp_currency";

const parsedRate = Number(process.env.NEXT_PUBLIC_EUR_TO_USD_RATE);
export const DEFAULT_EUR_TO_USD_RATE =
  Number.isFinite(parsedRate) && parsedRate > 0 ? parsedRate : 1.1;

export function normalizeCurrency(value?: string | null): Currency {
  return value?.toUpperCase() === "USD" ? "USD" : "EUR";
}

export function eurCentsToUsdCents(
  eurCents: number,
  rate: number = DEFAULT_EUR_TO_USD_RATE
): number {
  if (eurCents <= 0) return 0;
  const safeRate =
    Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_EUR_TO_USD_RATE;
  return Math.round(eurCents * safeRate);
}

export function convertFromEurCents(
  eurCents: number,
  currency: Currency,
  rate: number = DEFAULT_EUR_TO_USD_RATE
): number {
  return currency === "USD" ? eurCentsToUsdCents(eurCents, rate) : eurCents;
}

export function formatMoney(
  cents: number,
  currency: Currency = "EUR",
  locale: Locale = "es",
  zeroLabel?: string
): string {
  if (cents <= 0 && zeroLabel !== undefined) {
    return zeroLabel;
  }
  const numberLocale =
    currency === "EUR"
      ? locale === "en"
        ? "en-IE"
        : "es-ES"
      : locale === "en"
        ? "en-US"
        : "es-US";

  return new Intl.NumberFormat(numberLocale, {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
