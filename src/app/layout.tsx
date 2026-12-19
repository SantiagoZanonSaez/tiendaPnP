import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/server";
import { getCurrency, getEurToUsdRate } from "@/lib/currency-server";
import { CATEGORY_ROUTES } from "@/lib/game-categories";
import { CartProvider } from "@/components/CartProvider";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { LanguageToggle } from "@/components/LanguageToggle";
import { COOKIE_CONSENT_NAME } from "@/lib/cookie-consent";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";

const fraunces = Fraunces({
  variable: "--font-serif-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-ui",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono-code",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Print and Play Board Games | Downloadable PnP Games – PnP Boardgames",
  description:
    "Discover exciting Print and Play board games. Download printable board games, card games and solo games instantly. Print, build and play at home!",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [{ locale, t }, currency, eurToUsdRate, session, cookieStore] =
    await Promise.all([
      getDictionary(),
      getCurrency(),
      getEurToUsdRate(),
      auth(),
      cookies(),
    ]);

  const cookieConsent = cookieStore.get(COOKIE_CONSENT_NAME)?.value ?? null;

  const ownedGameIds = session?.user?.id
    ? (
        await prisma.libraryEntry.findMany({
          where: { userId: session.user.id },
          select: { gameId: true },
        })
      ).map((entry) => entry.gameId)
    : [];

  return (
    <html
      lang={locale}
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CartProvider ownedGameIds={ownedGameIds}>
          <Navbar
            locale={locale}
            currency={currency}
            t={t}
            user={
              session?.user
                ? {
                    id: session.user.id,
                    name: session.user.name,
                    email: session.user.email,
                    role: session.user.role,
                  }
                : null
            }
          />
          <main className="flex-1">{children}</main>
          <footer className="mt-16 border-t border-[var(--border-warm)] bg-[var(--bg-linen)]/70 py-8 text-sm text-[var(--ink-muted)]">
            <div className="mx-auto max-w-6xl space-y-6 px-4">
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-b border-[var(--border-warm)]/70 pb-5">
                {CATEGORY_ROUTES.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/category/${item.slug}`}
                    className="font-medium text-[var(--ink)] underline-offset-4 transition hover:text-[var(--accent-terracotta)] hover:underline"
                  >
                    {t.categories[item.category]}
                  </Link>
                ))}
                <LanguageToggle locale={locale} />
              </div>
              <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="font-display font-semibold text-[var(--ink)]">
                  {t.brand.name}
                </p>
                <p className="text-center">{t.brand.tagline}</p>
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <Link
                    href="/contact"
                    className="font-medium text-[var(--ink)] underline-offset-4 transition hover:text-[var(--accent-terracotta)] hover:underline"
                  >
                    {t.nav.contact}
                  </Link>
                  <Link
                    href="/privacy-policy"
                    className="font-medium text-[var(--ink)] underline-offset-4 transition hover:text-[var(--accent-terracotta)] hover:underline"
                  >
                    {t.nav.privacyPolicy}
                  </Link>
                  <Link
                    href="/cookie-policy"
                    className="font-medium text-[var(--ink)] underline-offset-4 transition hover:text-[var(--accent-terracotta)] hover:underline"
                  >
                    {t.nav.cookiePolicy}
                  </Link>
                  <Link
                    href="/terms-of-service"
                    className="font-medium text-[var(--ink)] underline-offset-4 transition hover:text-[var(--accent-terracotta)] hover:underline"
                  >
                    {t.nav.termsOfService}
                  </Link>
                </div>
              </div>
            </div>
          </footer>
          <CartDrawer
            locale={locale}
            currency={currency}
            eurToUsdRate={eurToUsdRate}
            t={t}
          />
          <CookieConsentBanner initialConsent={cookieConsent} t={t} />
        </CartProvider>
      </body>
    </html>
  );
}
