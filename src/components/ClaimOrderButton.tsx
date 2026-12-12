"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BookmarkCheck } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useCart } from "./CartProvider";

export function ClearCartOnMount() {
  const { clearCart } = useCart();
  useEffect(() => {
    clearCart();
  }, [clearCart]);
  return null;
}

export function ClaimOrderButton({
  token,
  t,
}: {
  token: string;
  t: Dictionary;
}) {
  const router = useRouter();
  const [claiming, setClaiming] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClaim() {
    setClaiming(true);
    setError(null);
    try {
      const res = await fetch("/api/orders/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Error claiming order");
      }
      setDone(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setClaiming(false);
    }
  }

  if (done) {
    return (
      <p className="text-sm font-semibold text-[var(--accent-forest)]">
        {t.order.claimedSuccess}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClaim}
        disabled={claiming}
        className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-forest)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
      >
        <BookmarkCheck className="h-4 w-4" />
        {claiming ? t.checkout.processing : t.order.claimIntoLibrary}
      </button>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
