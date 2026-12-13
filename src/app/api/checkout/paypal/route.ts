import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatCheckoutError, prepareCheckoutOrder } from "@/lib/checkout";
import { createPayPalOrder, isPayPalConfigured } from "@/lib/paypal";

export async function POST(request: Request) {
  let createdOrderId: string | null = null;

  try {
    const prepared = await prepareCheckoutOrder(request, "PAYPAL");
    if (prepared.kind === "error") return prepared.response;
    if (prepared.kind === "free") {
      return NextResponse.json({ url: prepared.redirectUrl });
    }

    if (!isPayPalConfigured()) {
      return NextResponse.json(
        {
          error:
            "PayPal no está configurado todavía. Define PAYPAL_CLIENT_ID y PAYPAL_CLIENT_SECRET en tu entorno.",
        },
        { status: 503 }
      );
    }

    const { data } = prepared;
    createdOrderId = data.orderId;

    const summaryTitle = data.games
      .map((g) => (data.locale === "en" ? g.titleEn : g.titleEs))
      .join(", ");

    const paypalOrder = await createPayPalOrder({
      orderId: data.orderId,
      orderNumber: data.orderNumber,
      currency: data.currency,
      totalCents: data.totalCents,
      description: `PnP Boardgames (${data.orderNumber}): ${summaryTitle}`,
      returnUrl: `${data.appUrl}/api/checkout/paypal/capture?orderId=${data.orderId}`,
      cancelUrl: `${data.appUrl}/checkout`,
    });

    await prisma.order.update({
      where: { id: data.orderId },
      data: { providerSessionId: paypalOrder.id },
    });

    return NextResponse.json({ url: paypalOrder.approveUrl });
  } catch (error) {
    console.error("PayPal checkout error:", error);
    if (createdOrderId) {
      await prisma.order
        .update({ where: { id: createdOrderId }, data: { status: "FAILED" } })
        .catch(() => {});
    }
    return NextResponse.json(
      {
        error: formatCheckoutError(
          "No se pudo iniciar el pago con PayPal.",
          error
        ),
      },
      { status: 500 }
    );
  }
}
