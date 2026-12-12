import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/format";
import { fulfillOrder, generateGuestAccessToken } from "@/lib/orders";
import { getLocale } from "@/lib/i18n/server";
import { getStripe, isStripeConfigured } from "@/lib/stripe";

const checkoutSchema = z.object({
  gameIds: z.array(z.string().min(1)).min(1).max(30),
  buyerEmail: z.string().trim().email(),
  buyerName: z.string().trim().max(80).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Verifica el correo y los juegos seleccionados." },
        { status: 400 }
      );
    }

    const [session, locale] = await Promise.all([auth(), getLocale()]);
    const uniqueGameIds = Array.from(new Set(parsed.data.gameIds));
    const games = await prisma.game.findMany({
      where: {
        id: { in: uniqueGameIds },
        published: true,
      },
    });

    if (games.length === 0) {
      return NextResponse.json({ error: "No valid games found." }, { status: 400 });
    }

    const totalCents = games.reduce((sum, g) => sum + g.priceCents, 0);
    const buyerEmail = parsed.data.buyerEmail.toLowerCase();
    const guestAccessToken = generateGuestAccessToken();
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

    if (totalCents === 0) {
      const order = await prisma.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId: session?.user?.id ?? null,
          buyerEmail,
          buyerName: parsed.data.buyerName || session?.user?.name || null,
          status: "PENDING",
          provider: "FREE",
          totalCents: 0,
          locale,
          guestAccessToken,
          items: {
            create: games.map((g) => ({
              gameId: g.id,
              priceCents: 0,
              gameTitleSnapshot: locale === "en" ? g.titleEn : g.titleEs,
            })),
          },
        },
      });
      await fulfillOrder(order.id);
      return NextResponse.json({ url: `/order/${order.guestAccessToken}` });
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

    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: session?.user?.id ?? null,
        buyerEmail,
        buyerName: parsed.data.buyerName || session?.user?.name || null,
        status: "PENDING",
        provider: "STRIPE",
        totalCents,
        locale,
        guestAccessToken,
        items: {
          create: games.map((g) => ({
            gameId: g.id,
            priceCents: g.priceCents,
            gameTitleSnapshot: locale === "en" ? g.titleEn : g.titleEs,
          })),
        },
      },
    });

    const stripe = getStripe();
    const stripeSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: buyerEmail,
      line_items: games.map((g) => ({
        price_data: {
          currency: "usd",
          unit_amount: g.priceCents,
          product_data: {
            name: locale === "en" ? g.titleEn : g.titleEs,
            description: locale === "en" ? g.taglineEn : g.taglineEs,
          },
        },
        quantity: 1,
      })),
      metadata: {
        orderId: order.id,
        orderNumber: order.orderNumber,
      },
      success_url: `${appUrl}/order/${order.guestAccessToken}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/checkout`,
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { providerSessionId: stripeSession.id },
    });

    return NextResponse.json({ url: stripeSession.url });
  } catch (error) {
    console.error("Stripe checkout error:", error);
    return NextResponse.json(
      { error: "No se pudo iniciar el pago con Stripe." },
      { status: 500 }
    );
  }
}
