"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, CreditCard, Globe, Lock, Mail, MapPin, Sparkles, User } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { convertFromEurCents, type Currency } from "@/lib/currency";
import { formatCurrencyAmount } from "@/lib/format";
import { calculateOrderTax, getSortedCountries } from "@/lib/taxes";
import { useCart } from "./CartProvider";

export function CheckoutClient({
  locale,
  currency,
  eurToUsdRate,
  t,
  user,
  stripeReady,
  paypalReady,
}: {
  locale: Locale;
  currency: Currency;
  eurToUsdRate: number;
  t: Dictionary;
  user: {
    email?: string | null;
    name?: string | null;
    address?: string | null;
    country?: string | null;
  } | null;
  stripeReady: boolean;
  paypalReady: boolean;
}) {
  const router = useRouter();
  const { items, clearCart } = useCart();
  const isEmailLocked = Boolean(user?.email?.trim());
  const isNameLocked = Boolean(user?.name?.trim());
  const [email, setEmail] = useState(user?.email ?? "");
  const [name, setName] = useState(user?.name ?? "");
  const [address, setAddress] = useState(user?.address ?? "");
  const [country, setCountry] = useState(user?.country ?? "");
  const [loadingProvider, setLoadingProvider] = useState<"stripe" | "paypal" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [requiresLogin, setRequiresLogin] = useState(false);

  const countries = useMemo(() => getSortedCountries(locale), [locale]);
  const itemsSubtotalCents = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum + convertFromEurCents(item.priceCents, currency, eurToUsdRate),
        0
      ),
    [items, currency, eurToUsdRate]
  );
  const { subtotalCents, taxRatePercent, taxCents, totalCents } = useMemo(
    () => calculateOrderTax(itemsSubtotalCents, country),
    [itemsSubtotalCents, country]
  );

  async function startCheckout(provider: "stripe" | "paypal") {
    if (!email.trim()) {
      setError(
        locale === "es"
          ? "Ingresa tu correo electrónico para recibir los archivos."
          : "Enter your email address to receive your files."
      );
      return;
    }

    if (!name.trim()) {
      setError(
        locale === "es"
          ? "Ingresa tu nombre para completar el pedido."
          : "Enter your name to complete your order."
      );
      return;
    }

    if (!country) {
      setError(
        locale === "es"
          ? "Selecciona tu país para calcular los impuestos."
          : "Select your country to calculate taxes."
      );
      return;
    }

    setLoadingProvider(provider);
    setError(null);
    setRequiresLogin(false);

    try {
      const res = await fetch(`/api/checkout/${provider}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameIds: items.map((i) => i.id),
          buyerEmail: email.trim(),
          buyerName: name.trim(),
          buyerAddress: address.trim() || undefined,
          buyerCountry: country,
          currency,
        }),
      });

      const data = (await res.json()) as {
        url?: string;
        error?: string;
        code?: string;
      };
      if (!res.ok || !data.url) {
        if (data.code === "LOGIN_REQUIRED") {
          setRequiresLogin(true);
        }
        throw new Error(data.error || "Checkout error");
      }

      if (data.url.startsWith("/")) {
        clearCart();
        router.push(data.url);
      } else {
        window.location.href = data.url;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
      setLoadingProvider(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
          {t.checkout.emptyCart}
        </h1>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--accent-terracotta)] px-5 py-3 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.cart.continueShopping}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--accent-terracotta)]"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.cart.continueShopping}
      </Link>

      <h1 className="font-display text-3xl font-bold text-[var(--ink)]">
        {t.checkout.title}
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-xs">
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[var(--ink)]">
                  {t.checkout.emailLabel} <span className="text-[var(--accent-terracotta)]">*</span>
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <input
                    type="email"
                    required
                    readOnly={isEmailLocked}
                    value={email}
                    onChange={(e) => {
                      if (!isEmailLocked) setEmail(e.target.value);
                    }}
                    placeholder={t.checkout.emailPlaceholder}
                    className={`w-full rounded-xl border border-[var(--border-warm)] py-2.5 pr-3 pl-9 text-sm focus:outline-none ${
                      isEmailLocked
                        ? "cursor-not-allowed bg-[var(--bg-linen)]/70 text-[var(--ink-muted)]"
                        : "bg-[var(--bg-paper)] text-[var(--ink)] focus:border-[var(--accent-terracotta)]"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[var(--ink)]">
                  {t.checkout.nameLabel} <span className="text-[var(--accent-terracotta)]">*</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <input
                    type="text"
                    required
                    readOnly={isNameLocked}
                    value={name}
                    onChange={(e) => {
                      if (!isNameLocked) setName(e.target.value);
                    }}
                    placeholder={t.checkout.namePlaceholder}
                    className={`w-full rounded-xl border border-[var(--border-warm)] py-2.5 pr-3 pl-9 text-sm focus:outline-none ${
                      isNameLocked
                        ? "cursor-not-allowed bg-[var(--bg-linen)]/70 text-[var(--ink-muted)]"
                        : "bg-[var(--bg-paper)] text-[var(--ink)] focus:border-[var(--accent-terracotta)]"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[var(--ink)]">
                  {t.checkout.addressLabel}
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={t.checkout.addressPlaceholder}
                    className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] py-2.5 pr-3 pl-9 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[var(--ink)]">
                  {t.checkout.countryLabel} <span className="text-[var(--accent-terracotta)]">*</span>
                </label>
                <div className="relative">
                  <Globe className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <select
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] py-2.5 pr-3 pl-9 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
                  >
                    <option value="">{t.checkout.countryPlaceholder}</option>
                    {countries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-xl bg-[var(--bg-linen)]/80 p-3.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                {user ? t.checkout.loggedInNote : t.checkout.guestNote}
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <p>{error}</p>
                {requiresLogin && (
                  <Link
                    href="/login?callbackUrl=/checkout"
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-terracotta)]"
                  >
                    {t.nav.login} →
                  </Link>
                )}
              </div>
            )}

            <div className="mt-6 space-y-3">
              {totalCents === 0 ? (
                <button
                  type="button"
                  disabled={loadingProvider !== null}
                  onClick={() => startCheckout("stripe")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-forest)] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {loadingProvider ? t.checkout.processing : t.checkout.completeFree}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={loadingProvider !== null}
                    onClick={() => startCheckout("stripe")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-terracotta)] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-terracotta-dark)] disabled:opacity-60"
                  >
                    <CreditCard className="h-4 w-4" />
                    {loadingProvider === "stripe"
                      ? t.checkout.processing
                      : t.checkout.payStripe}
                  </button>

                  <button
                    type="button"
                    disabled={loadingProvider !== null}
                    onClick={() => startCheckout("paypal")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#0070ba] bg-[#0070ba] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#005ea6] disabled:opacity-60"
                  >
                    <span>
                      {loadingProvider === "paypal"
                        ? t.checkout.processing
                        : t.checkout.payPayPal}
                    </span>
                  </button>

                  {(!stripeReady || !paypalReady) && (
                    <p className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                      <Lock className="h-3.5 w-3.5" />
                      {locale === "es"
                        ? "Algunas pasarelas requieren variables de entorno (STRIPE_SECRET_KEY / PAYPAL_CLIENT_ID)."
                        : "Payment providers require environment keys (STRIPE_SECRET_KEY / PAYPAL_CLIENT_ID)."}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              {t.checkout.summary}
            </h2>
            <ul className="mt-4 divide-y divide-[var(--border-warm)]">
              {items.map((item) => {
                const displayPrice = convertFromEurCents(
                  item.priceCents,
                  currency,
                  eurToUsdRate
                );
                return (
                  <li key={item.id} className="flex items-center justify-between py-3 text-sm">
                    <span className="font-medium text-[var(--ink)]">
                      {locale === "en" ? item.titleEn : item.titleEs}
                    </span>
                    <span className="font-mono font-semibold text-[var(--ink)]">
                      {formatCurrencyAmount(displayPrice, currency, locale)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-3 space-y-2 border-t border-[var(--border-warm)] pt-3 text-sm">
              <div className="flex items-center justify-between text-[var(--ink-muted)]">
                <span>{t.checkout.subtotal}</span>
                <span className="font-mono font-semibold text-[var(--ink)]">
                  {formatCurrencyAmount(subtotalCents, currency, locale)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[var(--ink-muted)]">
                <span>
                  {t.checkout.tax}{" "}
                  <span className="text-xs">
                    ({taxRatePercent > 0 ? t.checkout.euVatNote : t.checkout.noTaxNote})
                  </span>
                </span>
                <span className="font-mono font-semibold text-[var(--ink)]">
                  {taxCents > 0
                    ? formatCurrencyAmount(taxCents, currency, locale)
                    : currency === "EUR"
                      ? "0 €"
                      : "$0"}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[var(--border-warm)] pt-4">
              <span className="font-semibold text-[var(--ink)]">
                {t.checkout.total}
              </span>
              <span className="font-mono text-2xl font-bold text-[var(--ink)]">
                {formatCurrencyAmount(totalCents, currency, locale)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
