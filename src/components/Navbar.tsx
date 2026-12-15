"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import {
  BookOpen,
  ChevronDown,
  Dices,
  LogOut,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  User as UserIcon,
} from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import type { Currency } from "@/lib/currency";
import { useCart } from "./CartProvider";
import { CurrencyToggle } from "./CurrencyToggle";
import { LanguageToggle } from "./LanguageToggle";

interface NavbarProps {
  locale: Locale;
  currency: Currency;
  t: Dictionary;
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    role: "USER" | "ADMIN";
  } | null;
}

export function Navbar({ locale, currency, t, user }: NavbarProps) {
  const { count, openCart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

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
              Print &amp; Play Games
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3 text-sm font-medium">
          <Link
            href="/"
            className="hidden sm:inline-block rounded-lg px-2.5 py-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--bg-linen)] hover:text-[var(--ink)]"
          >
            {t.nav.catalog}
          </Link>

          <Link
            href="/redeem"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm text-[var(--ink-muted)] transition hover:bg-[var(--bg-linen)] hover:text-[var(--ink)]"
          >
            <Ticket className="h-4 w-4 text-[var(--accent-terracotta)]" />
            <span className="whitespace-nowrap">{t.nav.redeem}</span>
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
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] shadow-xs transition hover:border-[var(--accent-terracotta)]"
              >
                <UserIcon className="h-4 w-4 text-[var(--accent-forest)]" />
                <span className="hidden sm:inline max-w-[130px] truncate">
                  {user.name || user.email}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-2 shadow-xl">
                  <div className="border-b border-[var(--border-warm)] px-3 py-2">
                    <p className="truncate text-xs font-bold text-[var(--ink)]">
                      {user.name || user.email}
                    </p>
                    {user.email && user.name && (
                      <p className="truncate text-[11px] text-[var(--ink-muted)]">
                        {user.email}
                      </p>
                    )}
                  </div>

                  <div className="py-1.5 space-y-1">
                    <Link
                      href="/library"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
                    >
                      <BookOpen className="h-4 w-4 text-[var(--accent-forest)]" />
                      <span>{t.nav.library}</span>
                    </Link>

                    <div className="flex items-center justify-between gap-2 rounded-xl px-3 py-2">
                      <span className="text-xs font-semibold text-[var(--ink-muted)]">
                        {locale === "es" ? "Moneda" : "Currency"}
                      </span>
                      <CurrencyToggle currency={currency} />
                    </div>
                  </div>

                  <div className="border-t border-[var(--border-warm)] pt-1.5">
                    <button
                      type="button"
                      onClick={() => signOut({ callbackUrl: "/" })}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{t.nav.logout}</span>
                    </button>
                  </div>
                </div>
              )}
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
