import { NextResponse } from "next/server";
import { createPresignedDownloadUrl, isR2Configured } from "@/lib/r2";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string }> }
) {
  const { key } = await context.params;
  const decodedKey = decodeURIComponent(key);

  // Only allow public media prefix; never expose private deliverables
  if (!decodedKey.startsWith("media/")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!isR2Configured()) {
    return NextResponse.json({ error: "R2 not configured" }, { status: 404 });
  }

  const url = await createPresignedDownloadUrl(decodedKey, undefined, 3600);
  return NextResponse.redirect(url);
}
