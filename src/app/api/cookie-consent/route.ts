import { NextResponse } from "next/server";
import { COOKIE_CONSENT_NAME } from "@/lib/cookie-consent";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { choice?: string };
    const choice = body.choice === "essential" ? "essential" : "accepted";

    const res = NextResponse.json({ choice });
    res.cookies.set(COOKIE_CONSENT_NAME, choice, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
