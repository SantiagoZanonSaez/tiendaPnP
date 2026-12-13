import { cookies } from "next/headers";
import {
  CURRENCY_COOKIE,
  DEFAULT_CURRENCY,
  DEFAULT_EUR_TO_USD_RATE,
  normalizeCurrency,
  type Currency,
} from "./currency";

const FRANKFURTER_URL =
  "https://api.frankfurter.dev/v2/rates?base=EUR&quotes=USD";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

let cachedRate: number | null = null;
let cachedAt = 0;

export async function getCurrency(): Promise<Currency> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(CURRENCY_COOKIE)?.value;
  if (!raw) return DEFAULT_CURRENCY;
  return normalizeCurrency(raw);
}

function parseFrankfurterRate(payload: unknown): number | null {
  if (Array.isArray(payload)) {
    const usdEntry = payload.find(
      (item): item is { quote?: string; rate?: unknown } =>
        Boolean(item && typeof item === "object" && "quote" in item) &&
        String((item as { quote?: string }).quote).toUpperCase() === "USD"
    );
    const rate = Number(usdEntry?.rate);
    return Number.isFinite(rate) && rate > 0 ? rate : null;
  }

  if (payload && typeof payload === "object") {
    const obj = payload as { rate?: unknown; rates?: Record<string, unknown> };
    const direct = Number(obj.rate ?? obj.rates?.USD);
    return Number.isFinite(direct) && direct > 0 ? direct : null;
  }

  return null;
}

/**
 * Fetches EUR -> USD rate from Frankfurter v2 API (cached 1h),
 * falling back to NEXT_PUBLIC_EUR_TO_USD_RATE if unavailable.
 */
export async function getEurToUsdRate(): Promise<number> {
  const now = Date.now();
  if (cachedRate !== null && now - cachedAt < CACHE_TTL_MS) {
    return cachedRate;
  }

  try {
    const res = await fetch(FRANKFURTER_URL, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3500),
    });
    if (res.ok) {
      const json: unknown = await res.json();
      const fetchedRate = parseFrankfurterRate(json);
      if (fetchedRate !== null) {
        cachedRate = fetchedRate;
        cachedAt = now;
        return fetchedRate;
      }
    }
  } catch (err) {
    console.warn("Frankfurter rate fetch failed, using fallback rate:", err);
  }

  return cachedRate ?? DEFAULT_EUR_TO_USD_RATE;
}
