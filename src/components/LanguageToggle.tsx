"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Locale } from "@/lib/i18n/dictionaries";

export function LanguageToggle({
  locale,
  compact = false,
}: {
  locale: Locale;
  compact?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  async function switchLocale(nextLocale: Locale) {
    if (nextLocale === locale) return;
    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: nextLocale }),
    });
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div
      className={`items-center rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] p-0.5 font-semibold ${
        compact ? "grid grid-cols-2 text-[10px] leading-tight" : "inline-flex text-xs"
      }`}
      aria-label="Language selector"
    >
      <button
        type="button"
        disabled={isPending}
        onClick={() => switchLocale("es")}
        className={`rounded-full text-center transition ${
          compact ? "px-2 py-0.5" : "px-2.5 py-1"
        } ${
          locale === "es"
            ? "bg-[var(--ink)] text-white"
            : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
        }`}
      >
        ES
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => switchLocale("en")}
        className={`rounded-full text-center transition ${
          compact ? "px-2 py-0.5" : "px-2.5 py-1"
        } ${
          locale === "en"
            ? "bg-[var(--ink)] text-white"
            : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
        }`}
      >
        EN
      </button>
    </div>
  );
}
