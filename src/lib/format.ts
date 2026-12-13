import type { Locale } from "./i18n/dictionaries";
import { formatMoney, type Currency } from "./currency";

export function formatUsd(cents: number, locale: Locale = "es"): string {
  return formatMoney(
    cents,
    "USD",
    locale,
    cents <= 0 ? (locale === "es" ? "Gratis" : "Free") : undefined
  );
}

export function formatCurrencyAmount(
  cents: number,
  currency: Currency = "EUR",
  locale: Locale = "es"
): string {
  return formatMoney(
    cents,
    currency,
    locale,
    cents <= 0 ? (locale === "es" ? "Gratis" : "Free") : undefined
  );
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `PNP-${year}-${rand}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
