import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  deleteR2Object,
  getPublicMediaUrl,
  isImageKey,
  isR2Configured,
  listR2Objects,
  uploadR2Object,
} from "@/lib/r2";

const MAX_BANNER_BYTES = 15 * 1024 * 1024;

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (!isR2Configured()) {
    return NextResponse.json({ files: [], r2Ready: false });
  }

  const objects = await listR2Objects("herobanner/");
  const files = objects
    .filter((obj) => isImageKey(obj.key))
    .map((obj) => ({
      ...obj,
      url: getPublicMediaUrl(obj.key),
    }));

  return NextResponse.json({ files, r2Ready: true });
}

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

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_BANNER_BYTES) {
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

    const fileKey = `herobanner/${Date.now()}-${cleanName}`;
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
          lastModified: new Date().toISOString(),
          url: getPublicMediaUrl(fileKey),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to upload hero banner:", error);
    return NextResponse.json(
      { error: "No se pudo subir la imagen del banner a R2." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (!isR2Configured()) {
    return NextResponse.json({ error: "R2 not configured" }, { status: 503 });
  }

  try {
    const body = (await request.json()) as { key?: string };
    const key = (body.key || "").trim().replace(/^\/+/, "");

    if (!key.startsWith("herobanner/") || key.includes("..")) {
      return NextResponse.json({ error: "Invalid banner key" }, { status: 400 });
    }

    await deleteR2Object(key);
    return NextResponse.json({ deleted: true, key });
  } catch (error) {
    console.error("Failed to delete hero banner:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la imagen del banner." },
      { status: 500 }
    );
  }
}
