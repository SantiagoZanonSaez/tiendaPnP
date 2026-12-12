import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import {
  createPresignedUploadUrl,
  getPublicMediaUrl,
  isR2Configured,
} from "@/lib/r2";

const uploadSchema = z.object({
  kind: z.enum(["deliverable", "cover", "gallery"]),
  fileName: z.string().min(1).max(180),
  contentType: z.string().min(1).max(120),
  slug: z.string().min(1).max(120),
});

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

  const body = await request.json();
  const parsed = uploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid upload metadata" }, { status: 400 });
  }

  const cleanName = parsed.data.fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  const stamp = Date.now();
  const prefix =
    parsed.data.kind === "deliverable"
      ? `deliverables/${parsed.data.slug}`
      : `media/${parsed.data.slug}`;
  const fileKey = `${prefix}/${stamp}-${cleanName}`;

  const uploadUrl = await createPresignedUploadUrl(
    fileKey,
    parsed.data.contentType,
    600
  );

  return NextResponse.json({
    uploadUrl,
    fileKey,
    publicUrl:
      parsed.data.kind === "deliverable" ? null : getPublicMediaUrl(fileKey),
  });
}
