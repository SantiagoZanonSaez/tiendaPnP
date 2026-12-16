"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Currency } from "@/lib/currency";

export function CurrencyToggle({
  currency,
  compact = false,
  symbolOnly = false,
}: {
  currency: Currency;
  compact?: boolean;
  symbolOnly?: boolean;
}) {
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
      className={`items-center rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] p-0.5 font-semibold ${
        compact ? "grid grid-cols-2 text-[10px] leading-tight" : "inline-flex text-xs"
      }`}
      aria-label="Currency selector"
    >
      <button
        type="button"
        disabled={isPending}
        onClick={() => switchCurrency("EUR")}
        title="EUR (€)"
        aria-label="EUR (€)"
        className={`rounded-full text-center transition ${
          compact ? "px-2 py-0.5" : "px-2.5 py-1"
        } ${
          currency === "EUR"
            ? "bg-[var(--ink)] text-white"
            : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
        }`}
      >
        {symbolOnly ? "€" : "EUR €"}
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => switchCurrency("USD")}
        title="USD ($)"
        aria-label="USD ($)"
        className={`rounded-full text-center transition ${
          compact ? "px-2 py-0.5" : "px-2.5 py-1"
        } ${
          currency === "USD"
            ? "bg-[var(--ink)] text-white"
            : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
        }`}
      >
        {symbolOnly ? "$" : "USD $"}
      </button>
    </div>
  );
}
