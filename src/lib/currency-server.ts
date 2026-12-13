import { cookies } from "next/headers";
import {
  CURRENCY_COOKIE,
  DEFAULT_CURRENCY,
  normalizeCurrency,
  type Currency,
} from "./currency";

export async function getCurrency(): Promise<Currency> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(CURRENCY_COOKIE)?.value;
  if (!raw) return DEFAULT_CURRENCY;
  return normalizeCurrency(raw);
}
