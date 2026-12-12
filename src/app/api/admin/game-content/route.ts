import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { slugify } from "@/lib/format";
import {
  getPublicMediaUrl,
  isImageKey,
  isR2Configured,
  uploadR2Object,
} from "@/lib/r2";

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

export async function POST(request: Request) {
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

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const rawSlug = String(formData.get("slug") || "general");
    const cleanSlug = slugify(rawSlug) || "general";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "La imagen debe pesar menos de 15 MB." },
        { status: 400 }
      );
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    if (!isImageKey(cleanName)) {
      return NextResponse.json(
        { error: "Formato no soportado. Usa AVIF, WebP, PNG, JPG, GIF o SVG." },
        { status: 400 }
      );
    }

    const fileKey = `game-content/${cleanSlug}/${Date.now()}-${cleanName}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    await uploadR2Object(
      fileKey,
      bytes,
      file.type || "application/octet-stream"
    );

    return NextResponse.json(
      {
        file: {
          key: fileKey,
          name: cleanName,
          size: file.size,
          url: getPublicMediaUrl(fileKey),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to upload game-content image:", error);
    return NextResponse.json(
      { error: "No se pudo subir la imagen a R2." },
      { status: 500 }
    );
  }
}
