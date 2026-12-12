import { NextResponse } from "next/server";
import { createPresignedMediaUrl, isR2Configured } from "@/lib/r2";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string }> }
) {
  const { key } = await context.params;
  const decodedKey = decodeURIComponent(key).replace(/^\/+/, "");

  // Only allow public media/cover prefixes and block path traversal; never expose private deliverables
  const allowedPrefix =
    decodedKey.startsWith("media/") || decodedKey.startsWith("covers/");
  if (!allowedPrefix || decodedKey.includes("..")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!isR2Configured()) {
    return NextResponse.json({ error: "R2 not configured" }, { status: 404 });
  }

  const url = await createPresignedMediaUrl(decodedKey, 3600);
  return NextResponse.redirect(url);
}
