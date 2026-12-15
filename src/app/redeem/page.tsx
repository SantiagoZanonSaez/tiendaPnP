import Link from "next/link";
import { LogIn, Ticket, UserPlus } from "lucide-react";
import { auth } from "@/auth";
import { getDictionary } from "@/lib/i18n/server";
import { RedeemPageClient } from "@/components/RedeemPageClient";

export const dynamic = "force-dynamic";

export default async function RedeemPage() {
  const [{ locale, t }, session] = await Promise.all([getDictionary(), auth()]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-terracotta)]/12 text-[var(--accent-terracotta)]">
          <Ticket className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-display text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          {t.redeemPage.title}
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)] sm:text-base">
          {t.redeemPage.subtitle}
        </p>
      </div>

      <div className="mt-8">
        {session?.user?.id ? (
          <RedeemPageClient locale={locale} t={t} />
        ) : (
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-8 text-center shadow-sm">
            <h2 className="font-display text-xl font-bold text-[var(--ink)]">
              {t.redeemPage.loginRequiredTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-muted)]">
              {t.redeemPage.loginRequiredBody}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login?callbackUrl=/redeem"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-terracotta)] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[var(--accent-terracotta-dark)]"
              >
                <LogIn className="h-4 w-4" />
                {t.redeemPage.loginButton}
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
              >
                <UserPlus className="h-4 w-4" />
                {t.redeemPage.registerButton}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
