import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/i18n/server";
import { createPresignedDownloadUrl, isR2Configured } from "@/lib/r2";

const COOLDOWN_MS = 24 * 60 * 60 * 1000;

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

  const resolvedFileName =
    game.fileName ||
    game.fileKey.split("/").pop() ||
    `${game.slug}-v${game.fileVersion}.pdf`;

  const cooldownStart = new Date(Date.now() - COOLDOWN_MS);
  const recentDownload = await prisma.downloadLog.findFirst({
    where: {
      gameId: game.id,
      createdAt: { gte: cooldownStart },
      ...(userId
        ? {
            OR: [
              { userId },
              ...(authorizedOrderId ? [{ orderId: authorizedOrderId }] : []),
            ],
          }
        : {
            orderId: authorizedOrderId,
          }),
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, createdAt: true },
  });

  if (recentDownload) {
    const locale = await getLocale();
    const errorMessage =
      locale === "en"
        ? `You can download this game again in 24 hours. Look for the file ${resolvedFileName} in your downloads folder.`
        : `Podrás volver a descargar el juego dentro de 24 horas. Busca en tu carpeta de descargas el archivo ${resolvedFileName}`;

    return NextResponse.json({ error: errorMessage }, { status: 429 });
  }

  const isSampleFallback = game.fileKey.startsWith("sample://") || !isR2Configured();

  if (isSampleFallback) {
    if (mode === "json") {
      const tokenQuery = guestToken ? `?token=${encodeURIComponent(guestToken)}` : "";
      return NextResponse.json({
        url: `/api/games/${game.id}/download${tokenQuery}`,
      });
    }

    await prisma.downloadLog.create({
      data: {
        gameId: game.id,
        userId: userId ?? null,
        orderId: authorizedOrderId,
        source,
      },
    });

    const pdfBytes = buildSamplePnpPdf(
      game.titleEn,
      game.titleEs,
      game.fileVersion
    );
    const filename = resolvedFileName.replace(/\.zip$/i, ".pdf");
    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  await prisma.downloadLog.create({
    data: {
      gameId: game.id,
      userId: userId ?? null,
      orderId: authorizedOrderId,
      source,
    },
  });

  const signedUrl = await createPresignedDownloadUrl(
    game.fileKey,
    resolvedFileName,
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
