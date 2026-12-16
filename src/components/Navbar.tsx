"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import {
  BookOpen,
  ChevronDown,
  Coins,
  Globe,
  LayoutGrid,
  LogIn,
  LogOut,
  Receipt,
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
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="h-9 w-9 shrink-0 text-[var(--ink)] drop-shadow-xs transition group-hover:rotate-6"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M10.5 0H66.6V21.5A12 12 0 0 0 78.6 33.5H100V89.5A10.5 10.5 0 0 1 89.5 100H10.5A10.5 10.5 0 0 1 0 89.5V10.5A10.5 10.5 0 0 1 10.5 0ZM13.1 23.2a10.1 10.1 0 1 0 20.2 0a10.1 10.1 0 1 0-20.2 0ZM39.9 50a10.1 10.1 0 1 0 20.2 0a10.1 10.1 0 1 0-20.2 0ZM13.1 76.8a10.1 10.1 0 1 0 20.2 0a10.1 10.1 0 1 0-20.2 0ZM66.7 76.8a10.1 10.1 0 1 0 20.2 0a10.1 10.1 0 1 0-20.2 0Z"
            />
            <path d="M68.6 0L100 31.4H78.6A10 10 0 0 1 68.6 21.4Z" />
          </svg>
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
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--bg-linen)] hover:text-[var(--ink)]"
          >
            <LayoutGrid className="h-4 w-4 text-[var(--accent-terracotta)]" />
            <span>{t.nav.catalog}</span>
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
                <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-1.5 shadow-xl">
                  <div className="border-b border-[var(--border-warm)] px-2.5 py-1.5">
                    <p className="truncate text-xs font-bold text-[var(--ink)]">
                      {user.name || user.email}
                    </p>
                    {user.email && user.name && (
                      <p className="truncate text-[11px] text-[var(--ink-muted)]">
                        {user.email}
                      </p>
                    )}
                  </div>

                  <div className="space-y-0.5 py-1">
                    <Link
                      href="/library"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
                    >
                      <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent-forest)]" />
                      <span className="truncate">{t.nav.library}</span>
                    </Link>

                    <Link
                      href="/library?tab=orders"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
                    >
                      <Receipt className="h-4 w-4 shrink-0 text-[var(--accent-terracotta)]" />
                      <span className="truncate">{t.library.tabOrders}</span>
                    </Link>

                    <div className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5">
                      <span className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)]">
                        <Coins className="h-4 w-4 shrink-0 text-[var(--accent-brass)]" />
                        <span>{locale === "es" ? "Moneda" : "Currency"}</span>
                      </span>
                      <CurrencyToggle currency={currency} compact symbolOnly />
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5">
                      <span className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)]">
                        <Globe className="h-4 w-4 shrink-0 text-[var(--accent-terracotta)]" />
                        <span>{locale === "es" ? "Idioma" : "Language"}</span>
                      </span>
                      <LanguageToggle locale={locale} compact />
                    </div>
                  </div>

                  <div className="border-t border-[var(--border-warm)] pt-1">
                    <button
                      type="button"
                      onClick={() => signOut({ callbackUrl: "/" })}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      <span>{t.nav.logout}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-0.5">
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-3.5 py-1 text-xs sm:text-sm font-semibold text-white transition hover:bg-[var(--accent-terracotta)]"
              >
                <LogIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>{t.nav.login}</span>
              </Link>
              <Link
                href="/register"
                className="text-center text-[11px] font-medium leading-tight text-[var(--ink-muted)] transition hover:text-[var(--accent-terracotta)] hover:underline"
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
