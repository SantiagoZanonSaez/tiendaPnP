"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Currency } from "@/lib/currency";

export function CurrencyToggle({ currency }: { currency: Currency }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  async function switchCurrency(nextCurrency: Currency) {
    if (nextCurrency === currency) return;
    await fetch("/api/currency", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currency: nextCurrency }),
    });
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div
      className="inline-flex items-center rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] p-0.5 text-xs font-semibold"
      aria-label="Currency selector"
    >
      <button
        type="button"
        disabled={isPending}
        onClick={() => switchCurrency("EUR")}
        className={`rounded-full px-2.5 py-1 transition ${
          currency === "EUR"
            ? "bg-[var(--ink)] text-white"
            : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
        }`}
      >
        EUR €
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => switchCurrency("USD")}
        className={`rounded-full px-2.5 py-1 transition ${
          currency === "USD"
            ? "bg-[var(--ink)] text-white"
            : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
        }`}
      >
        USD $
      </button>
    </div>
  );
}
