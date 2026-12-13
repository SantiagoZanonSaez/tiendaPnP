import type { Locale } from "@/lib/i18n/dictionaries";
import {
  DEFAULT_EUR_TO_USD_RATE,
  eurCentsToUsdCents,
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

  const usdCents = eurCentsToUsdCents(eurCents, eurToUsdRate);
  const eurFormatted = formatMoney(eurCents, "EUR", locale);
  const usdFormatted = formatMoney(usdCents, "USD", locale);

  const primaryClass =
    size === "lg"
      ? "text-xl font-bold text-[var(--ink)]"
      : "text-sm font-bold text-[var(--ink)]";
  const secondaryClass =
    size === "lg"
      ? "text-xs font-normal text-[var(--ink-muted)]"
      : "text-[11px] font-normal text-[var(--ink-muted)]";

  return (
    <div
      className={`shrink-0 flex flex-col items-end rounded-xl bg-[var(--bg-linen)] font-mono leading-tight ${
        size === "lg" ? "px-3.5 py-1.5" : "px-2.5 py-1"
      }`}
    >
      <span className={currency === "EUR" ? primaryClass : secondaryClass}>
        {eurFormatted}
      </span>
      <span className={currency === "USD" ? primaryClass : secondaryClass}>
        {usdFormatted}
      </span>
    </div>
  );
}
