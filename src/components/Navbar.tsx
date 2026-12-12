"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { BookOpen, Dices, LogOut, ShieldCheck, ShoppingBag } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useCart } from "./CartProvider";
import { LanguageToggle } from "./LanguageToggle";

interface NavbarProps {
  locale: Locale;
  t: Dictionary;
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    role: "USER" | "ADMIN";
  } | null;
}

export function Navbar({ locale, t, user }: NavbarProps) {
  const { count, openCart } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-warm)] bg-[var(--bg-paper)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-terracotta)] text-white shadow-sm transition group-hover:rotate-6">
            <Dices className="h-5 w-5" />
          </span>
          <div>
            <span className="font-display text-lg font-bold tracking-tight text-[var(--ink)]">
              {t.brand.name}
            </span>
            <span className="hidden sm:block text-[11px] uppercase tracking-widest text-[var(--ink-muted)]">
              Print &amp; Play Studio
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-4 text-sm font-medium">
          <Link
            href="/"
            className="hidden sm:inline-block rounded-lg px-2.5 py-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--bg-linen)] hover:text-[var(--ink)]"
          >
            {t.nav.catalog}
          </Link>

          <Link
            href="/library"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--bg-linen)] hover:text-[var(--ink)]"
          >
            <BookOpen className="h-4 w-4 text-[var(--accent-forest)]" />
            <span>{t.nav.library}</span>
          </Link>

          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-linen)] px-2.5 py-1.5 text-[var(--ink)] transition hover:bg-[var(--border-warm)]"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--accent-terracotta)]" />
              <span className="hidden md:inline">{t.nav.admin}</span>
            </Link>
          )}

          <LanguageToggle locale={locale} />

          <button
            type="button"
            onClick={openCart}
            className="relative inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-[var(--ink)] shadow-xs transition hover:border-[var(--accent-terracotta)]"
            aria-label={t.nav.cart}
          >
            <ShoppingBag className="h-4 w-4 text-[var(--accent-terracotta)]" />
            <span className="hidden sm:inline">{t.nav.cart}</span>
            {count > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent-terracotta)] px-1.5 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden lg:inline max-w-[140px] truncate text-xs text-[var(--ink-muted)]">
                {user.name || user.email}
              </span>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-warm)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--bg-linen)] hover:text-[var(--ink)]"
                title={t.nav.logout}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.nav.logout}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                href="/login"
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                className="hidden sm:inline-block rounded-xl bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-terracotta)]"
              >
                {t.nav.register}
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
