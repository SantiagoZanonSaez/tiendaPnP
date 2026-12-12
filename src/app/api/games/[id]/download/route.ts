import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createPresignedDownloadUrl, isR2Configured } from "@/lib/r2";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: gameId } = await context.params;
  const { searchParams } = new URL(request.url);
  const guestToken = searchParams.get("token");
  const mode = searchParams.get("mode"); // "json" or direct redirect

  const session = await auth();
  const userId = session?.user?.id;

  let authorizedOrderId: string | null = null;
  let source: "LIBRARY" | "GUEST_TOKEN" | null = null;

  if (userId) {
    const entry = await prisma.libraryEntry.findUnique({
      where: {
        userId_gameId: { userId, gameId },
      },
      select: { id: true, orderId: true },
    });
    if (entry) {
      source = "LIBRARY";
      authorizedOrderId = entry.orderId;
    }
  }

  if (!source && guestToken) {
    const order = await prisma.order.findUnique({
      where: { guestAccessToken: guestToken },
      include: {
        items: {
          where: { gameId },
          select: { id: true },
        },
      },
    });

    if (order && order.status === "PAID" && order.items.length > 0) {
      source = "GUEST_TOKEN";
      authorizedOrderId = order.id;
    }
  }

  if (!source) {
    return NextResponse.json(
      { error: "No tienes permiso para descargar este juego." },
      { status: 403 }
    );
  }

  const game = await prisma.game.findUnique({
    where: { id: gameId },
    select: {
      id: true,
      slug: true,
      titleEs: true,
      titleEn: true,
      fileKey: true,
      fileName: true,
      fileVersion: true,
    },
  });

  if (!game || !game.fileKey) {
    return NextResponse.json(
      { error: "El archivo descargable de este juego aún no está disponible." },
      { status: 404 }
    );
  }

  await prisma.downloadLog.create({
    data: {
      gameId: game.id,
      userId: userId ?? null,
      orderId: authorizedOrderId,
      source,
    },
  });

  // Local/demo sample deliverable fallback when R2 is not configured or key uses sample://
  if (game.fileKey.startsWith("sample://") || !isR2Configured()) {
    if (mode === "json") {
      const tokenQuery = guestToken ? `?token=${encodeURIComponent(guestToken)}` : "";
      return NextResponse.json({
        url: `/api/games/${game.id}/download${tokenQuery}`,
      });
    }

    const pdfBytes = buildSamplePnpPdf(
      game.titleEn,
      game.titleEs,
      game.fileVersion
    );
    const filename = (game.fileName || `${game.slug}-pnp.pdf`).replace(/\.zip$/i, ".pdf");
    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const signedUrl = await createPresignedDownloadUrl(
    game.fileKey,
    game.fileName || `${game.slug}-v${game.fileVersion}.pdf`,
    300
  );

  if (mode === "json") {
    return NextResponse.json({ url: signedUrl });
  }

  return NextResponse.redirect(signedUrl);
}

function buildSamplePnpPdf(titleEn: string, titleEs: string, version: string): Buffer {
  const safeLine = (str: string) =>
    str.replace(/[()\\]/g, "").replace(/[^\x20-\x7E]/g, "");

  const streamContent = [
    "BT",
    "/F1 20 Tf",
    "50 750 Td",
    `(PnP Boardgames - Print & Play Sample Sheet) Tj`,
    "0 -36 Td",
    "/F1 15 Tf",
    `(${safeLine(titleEs)} / ${safeLine(titleEn)}) Tj`,
    "0 -26 Td",
    "/F1 11 Tf",
    `(Version ${safeLine(version)} - Placeholder file while Cloudflare R2 is not connected) Tj`,
    "0 -22 Td",
    `(Upload your real consolidated ZIP or PDF in /admin to replace this file.) Tj`,
    "ET",
  ].join("\n");

  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${Buffer.byteLength(streamContent, "utf8")} >> stream\n${streamContent}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}
