import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPublicMediaUrl, isR2Configured, listR2Objects } from "@/lib/r2";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (!isR2Configured()) {
    return NextResponse.json(
      {
        error:
          "Cloudflare R2 no está configurado. Define R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY y R2_BUCKET_NAME.",
      },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawPrefix = searchParams.get("prefix") ?? "";
  const cleanPrefix = rawPrefix.replace(/^\/+/, "");

  try {
    const objects = await listR2Objects(cleanPrefix);
    const files = objects.map((obj) => ({
      ...obj,
      mediaUrl:
        obj.key.startsWith("covers/") ||
        obj.key.startsWith("media/") ||
        obj.key.startsWith("game-content/") ||
        obj.key.startsWith("herobanner/")
          ? getPublicMediaUrl(obj.key)
          : null,
    }));

    return NextResponse.json({ files, prefix: cleanPrefix });
  } catch (error) {
    console.error("Failed to list R2 objects:", error);
    return NextResponse.json(
      { error: "No se pudo listar el bucket de Cloudflare R2." },
      { status: 500 }
    );
  }
}
