import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";

const translateSchema = z.object({
  taglineEs: z.string().optional().default(""),
  descriptionEs: z.string().optional().default(""),
  componentsEs: z.string().optional().default(""),
});

async function translateGoogle(text: string): Promise<string | null> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl=en&dt=t&q=${encodeURIComponent(
    text
  )}`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(7000),
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
  const translated = (data[0] as unknown[])
    .map((chunk) => (Array.isArray(chunk) && typeof chunk[0] === "string" ? chunk[0] : ""))
    .join("");
  return translated || null;
}

async function translateMyMemory(text: string): Promise<string | null> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text.slice(0, 500)
  )}&langpair=es|en`;
  const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    responseData?: { translatedText?: string };
  };
  return data.responseData?.translatedText || null;
}

async function translateEsToEn(rawText: string): Promise<string> {
  const text = rawText.trim();
  if (!text) return "";

  try {
    const primary = await translateGoogle(text);
    if (primary) return primary;
  } catch (err) {
    console.warn("Primary translation failed, trying fallback:", err);
  }

  try {
    const fallback = await translateMyMemory(text);
    if (fallback) return fallback;
  } catch (err) {
    console.warn("Fallback translation failed:", err);
  }

  throw new Error("No se pudo conectar con el servicio de traducción.");
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = translateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const [taglineEn, descriptionEn, componentsEn] = await Promise.all([
      translateEsToEn(parsed.data.taglineEs),
      translateEsToEn(parsed.data.descriptionEs),
      translateEsToEn(parsed.data.componentsEs),
    ]);

    return NextResponse.json({
      taglineEn,
      descriptionEn,
      componentsEn,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Error traduciendo los textos.",
      },
      { status: 502 }
    );
  }
}
