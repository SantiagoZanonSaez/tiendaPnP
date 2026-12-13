import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatCheckoutError, prepareCheckoutOrder } from "@/lib/checkout";
import { getStripe, isStripeConfigured } from "@/lib/stripe";

export async function POST(request: Request) {
  let createdOrderId: string | null = null;

  try {
    const prepared = await prepareCheckoutOrder(request, "STRIPE");
    if (prepared.kind === "error") return prepared.response;
    if (prepared.kind === "free") {
      return NextResponse.json({ url: prepared.redirectUrl });
    }

    if (!isStripeConfigured()) {
      return NextResponse.json(
        {
          error:
            "Stripe no está configurado todavía. Define STRIPE_SECRET_KEY en tu entorno.",
        },
        { status: 503 }
      );
    }

    const { data } = prepared;
    createdOrderId = data.orderId;

    const stripeCurrency = data.currency.toLowerCase();
    const lineItems = data.games.map((g) => {
      const name = data.locale === "en" ? g.titleEn : g.titleEs;
      const desc = (data.locale === "en" ? g.taglineEn : g.taglineEs).trim();
      return {
        price_data: {
          currency: stripeCurrency,
          unit_amount: g.priceCents,
          product_data: {
            name,
            ...(desc ? { description: desc } : {}),
          },
        },
        quantity: 1,
      };
    });

    if (data.taxCents > 0) {
      lineItems.push({
        price_data: {
          currency: stripeCurrency,
          unit_amount: data.taxCents,
          product_data: {
            name:
              data.locale === "en"
                ? `Tax (${data.taxRatePercent}% EU VAT)`
                : `Impuestos (${data.taxRatePercent}% IVA UE)`,
          },
        },
        quantity: 1,
      });
    }

    const stripe = getStripe();
    const stripeSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: data.buyerEmail,
      line_items: lineItems,
      metadata: {
        orderId: data.orderId,
        orderNumber: data.orderNumber,
      },
      success_url: `${data.appUrl}/order/${data.guestAccessToken}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${data.appUrl}/checkout`,
    });

    await prisma.order.update({
      where: { id: data.orderId },
      data: { providerSessionId: stripeSession.id },
    });

    return NextResponse.json({ url: stripeSession.url });
  } catch (error) {
    console.error("Stripe checkout error:", error);
    if (createdOrderId) {
      await prisma.order
        .update({ where: { id: createdOrderId }, data: { status: "FAILED" } })
        .catch(() => {});
    }
    return NextResponse.json(
      {
        error: formatCheckoutError(
          "No se pudo iniciar el pago con Stripe.",
          error
        ),
      },
      { status: 500 }
    );
  }
}
