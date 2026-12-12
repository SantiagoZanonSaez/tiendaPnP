"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Locale } from "@/lib/i18n/dictionaries";

export function LanguageToggle({ locale }: { locale: Locale }) {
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
      className="inline-flex items-center rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] p-0.5 text-xs font-semibold"
      aria-label="Language selector"
    >
      <button
        type="button"
        disabled={isPending}
        onClick={() => switchLocale("es")}
        className={`rounded-full px-2.5 py-1 transition ${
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
        className={`rounded-full px-2.5 py-1 transition ${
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
