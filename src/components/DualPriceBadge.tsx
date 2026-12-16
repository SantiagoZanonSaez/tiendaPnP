import type { Locale } from "@/lib/i18n/dictionaries";
import {
  DEFAULT_EUR_TO_USD_RATE,
  convertFromEurCents,
  formatMoney,
  type Currency,
} from "@/lib/currency";

export function DualPriceBadge({
  eurCents,
  currency,
  locale,
  eurToUsdRate = DEFAULT_EUR_TO_USD_RATE,
  size = "sm",
}: {
  eurCents: number;
  currency: Currency;
  locale: Locale;
  eurToUsdRate?: number;
  size?: "sm" | "lg";
}) {
  if (eurCents <= 0) {
    return (
      <span
        className={`shrink-0 rounded-lg bg-[var(--accent-forest)]/12 font-mono font-bold text-[var(--accent-forest)] ${
          size === "lg" ? "px-3.5 py-1.5 text-xl" : "px-2 py-0.5 text-sm"
        }`}
      >
        {locale === "es" ? "Gratis" : "Free"}
      </span>
    );
  }

  const displayCents = convertFromEurCents(eurCents, currency, eurToUsdRate);
  const formatted = formatMoney(displayCents, currency, locale);

  return (
    <span
      className={`shrink-0 inline-flex items-center rounded-xl bg-[var(--bg-linen)] font-mono font-bold text-[var(--ink)] leading-tight ${
        size === "lg" ? "px-3.5 py-1.5 text-xl" : "px-2.5 py-1.5 text-sm"
      }`}
    >
      {formatted}
    </span>
  );
}
