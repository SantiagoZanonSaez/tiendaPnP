"use client";

import Link from "next/link";
import { X, Trash2, ArrowRight, ShoppingBag } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { convertFromEurCents, type Currency } from "@/lib/currency";
import { formatCurrencyAmount } from "@/lib/format";
import { resolveMediaUrl } from "@/lib/media";
import { useCart } from "./CartProvider";

export function CartDrawer({
  locale,
  currency,
  eurToUsdRate,
  t,
}: {
  locale: Locale;
  currency: Currency;
  eurToUsdRate: number;
  t: Dictionary;
}) {
  const { items, isOpen, closeCart, removeItem, totalCents } = useCart();
  const displaySubtotal = convertFromEurCents(totalCents, currency, eurToUsdRate);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-warm)] bg-[var(--bg-paper)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-warm)] bg-[var(--bg-card)] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[var(--accent-terracotta)]" />
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              {t.cart.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="rounded-lg p-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--bg-linen)] hover:text-[var(--ink)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="mt-16 text-center">
              <p className="font-display text-lg font-semibold text-[var(--ink)]">
                {t.cart.empty}
              </p>
              <p className="mt-2 text-sm text-[var(--ink-muted)]">
                {t.cart.emptyHint}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => {
                const title = locale === "en" ? item.titleEn : item.titleEs;
                const displayPrice = convertFromEurCents(
                  item.priceCents,
                  currency,
                  eurToUsdRate
                );
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-3 shadow-xs"
                  >
                    <img
                      src={resolveMediaUrl(item.coverImageUrl)}
                      alt={title}
                      className="h-16 w-16 shrink-0 rounded-lg border border-[var(--border-warm)] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/games/${item.slug}`}
                        onClick={closeCart}
                        className="block truncate font-display font-semibold text-[var(--ink)] hover:text-[var(--accent-terracotta)]"
                      >
                        {title}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
                        {formatCurrencyAmount(displayPrice, currency, locale)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="rounded-lg p-2 text-[var(--ink-muted)] transition hover:bg-red-50 hover:text-red-700"
                      title={t.cart.remove}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-[var(--border-warm)] bg-[var(--bg-card)] p-5">
          <div className="mb-4 flex items-center justify-between text-base">
            <span className="font-medium text-[var(--ink-muted)]">
              {t.cart.subtotal}
            </span>
            <span className="font-mono text-xl font-bold text-[var(--ink)]">
              {formatCurrencyAmount(displaySubtotal, currency, locale)}
            </span>
          </div>

          {items.length > 0 ? (
            <Link
              href="/checkout"
              onClick={closeCart}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-terracotta)] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-terracotta-dark)]"
            >
              <span>{t.cart.checkout}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={closeCart}
              className="w-full rounded-xl border border-[var(--border-warm)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
            >
              {t.cart.continueShopping}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
