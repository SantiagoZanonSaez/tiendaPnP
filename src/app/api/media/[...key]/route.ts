import { NextResponse } from "next/server";
import { getR2Object, isR2Configured } from "@/lib/r2";

function inferImageContentType(fileKey: string, fallback?: string): string {
  const lower = fileKey.toLowerCase();
  if (lower.endsWith(".avif")) return "image/avif";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return fallback || "application/octet-stream";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params;
  const decodedKey = key
    .map((segment) => decodeURIComponent(segment))
    .join("/")
    .replace(/^\/+/, "");

  // Only allow public media/cover/herobanner/game-content prefixes and block path traversal; never expose private deliverables
  const allowedPrefix =
    decodedKey.startsWith("media/") ||
    decodedKey.startsWith("covers/") ||
    decodedKey.startsWith("herobanner/") ||
    decodedKey.startsWith("game-content/");
  if (!allowedPrefix || decodedKey.includes("..")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!isR2Configured()) {
    return NextResponse.json({ error: "R2 not configured" }, { status: 404 });
  }

  try {
    const obj = await getR2Object(decodedKey);
    const contentType = inferImageContentType(decodedKey, obj.contentType);
    return new NextResponse(new Uint8Array(obj.bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("Failed to fetch media from R2:", { decodedKey, error });
    return NextResponse.json(
      { error: "Media not found in R2", key: decodedKey },
      { status: 404 }
    );
  }
}
