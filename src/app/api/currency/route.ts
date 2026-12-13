import { NextResponse } from "next/server";
import { CURRENCY_COOKIE, normalizeCurrency } from "@/lib/currency";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { currency?: string };
    const currency = normalizeCurrency(body.currency);

    const res = NextResponse.json({ currency });
    res.cookies.set(CURRENCY_COOKIE, currency, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
