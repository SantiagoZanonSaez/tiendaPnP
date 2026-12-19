"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Cookie } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import {
  COOKIE_CONSENT_NAME,
  type CookieConsentChoice,
} from "@/lib/cookie-consent";

export function CookieConsentBanner({
  initialConsent,
  t,
}: {
  initialConsent: string | null;
  t: Dictionary;
}) {
  const router = useRouter();
  const [choice, setChoice] = useState<string | null>(initialConsent);
  const [, startTransition] = useTransition();

  if (choice) {
    return null;
  }

  async function saveChoice(value: CookieConsentChoice) {
    const maxAgeSeconds = 60 * 60 * 24 * 365;
    document.cookie = `${COOKIE_CONSENT_NAME}=${value}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
    setChoice(value);

    try {
      await fetch("/api/cookie-consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ choice: value }),
      });
      startTransition(() => {
        router.refresh();
      });
    } catch {
      // document.cookie already persisted the choice locally
    }
  }

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={t.cookieBanner.title}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 p-3 sm:p-5"
    >
      <div className="pointer-events-auto mx-auto flex max-w-4xl flex-col gap-4 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)]/95 p-4 shadow-2xl backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-linen)] text-[var(--accent-terracotta)]">
            <Cookie className="h-4 w-4" />
          </div>
          <div className="space-y-1 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
            <p className="font-display font-bold text-[var(--ink)]">
              {t.cookieBanner.title}
            </p>
            <p>
              {t.cookieBanner.description}{" "}
              <Link
                href="/cookie-policy"
                className="font-semibold text-[var(--accent-terracotta)] underline-offset-4 hover:underline"
              >
                {t.cookieBanner.learnMore}
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => void saveChoice("essential")}
            className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
          >
            {t.cookieBanner.essentialOnly}
          </button>
          <button
            type="button"
            onClick={() => void saveChoice("accepted")}
            className="rounded-xl bg-[var(--ink)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--accent-terracotta)]"
          >
            {t.cookieBanner.acceptAll}
          </button>
        </div>
      </div>
    </div>
  );
}
