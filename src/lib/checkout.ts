import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/format";
import { fulfillOrder, generateGuestAccessToken } from "@/lib/orders";
import { getLocale } from "@/lib/i18n/server";
import type { Locale } from "@/lib/i18n/dictionaries";
import {
  convertFromEurCents,
  normalizeCurrency,
  type Currency,
} from "@/lib/currency";
import { getCurrency, getEurToUsdRate } from "@/lib/currency-server";
import { calculateOrderTax, isValidCountryCode } from "@/lib/taxes";
import { getPublicGameWhere } from "@/lib/game-visibility";

const checkoutSchema = z.object({
  gameIds: z.array(z.string().min(1)).min(1).max(30),
  buyerEmail: z.string().trim().email(),
  buyerName: z.string().trim().min(1).max(100),
  buyerAddress: z.string().trim().max(240).optional(),
  buyerCountry: z
    .string()
    .trim()
    .min(2)
    .max(10)
    .refine((code) => isValidCountryCode(code), {
      message: "Selecciona un país válido.",
    }),
  currency: z.enum(["EUR", "USD"]).optional(),
});

export function getAppUrl(request: Request): string {
  const rawEnv = (process.env.NEXT_PUBLIC_APP_URL ?? "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\/+$/, "");

  if (rawEnv) {
    if (rawEnv.startsWith("http://") || rawEnv.startsWith("https://")) {
      return rawEnv;
    }
    return `https://${rawEnv}`;
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "https";
  if (host) {
    return `${proto}://${host}`.replace(/\/+$/, "");
  }

  try {
    return new URL(request.url).origin;
  } catch {
    return "http://localhost:3000";
  }
}

export interface PreparedCheckout {
  orderId: string;
  orderNumber: string;
  guestAccessToken: string;
  buyerEmail: string;
  currency: Currency;
  subtotalCents: number;
  taxCents: number;
  taxRatePercent: number;
  totalCents: number;
  locale: Locale;
  appUrl: string;
  games: {
    id: string;
    priceCents: number;
    titleEs: string;
    titleEn: string;
    taglineEs: string;
    taglineEn: string;
  }[];
}

export async function prepareCheckoutOrder(
  request: Request,
  provider: "STRIPE" | "PAYPAL"
): Promise<
  | { kind: "error"; response: NextResponse }
  | { kind: "free"; redirectUrl: string }
  | { kind: "ready"; data: PreparedCheckout }
> {
  const body = await request.json();
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return {
      kind: "error",
      response: NextResponse.json(
        {
          error:
            "Completa correo electrónico, nombre y país para continuar con el pedido.",
        },
        { status: 400 }
      ),
    };
  }

  const [session, locale, cookieCurrency, eurToUsdRate] = await Promise.all([
    auth(),
    getLocale(),
    getCurrency(),
    getEurToUsdRate(),
  ]);
  const currency: Currency = parsed.data.currency
    ? normalizeCurrency(parsed.data.currency)
    : cookieCurrency;
  const uniqueGameIds = Array.from(new Set(parsed.data.gameIds));
  const games = await prisma.game.findMany({
    where: {
      id: { in: uniqueGameIds },
      ...getPublicGameWhere(),
    },
    select: {
      id: true,
      priceCents: true,
      titleEs: true,
      titleEn: true,
      taglineEs: true,
      taglineEn: true,
    },
  });

  if (games.length === 0) {
    return {
      kind: "error",
      response: NextResponse.json(
        { error: "No valid games found." },
        { status: 400 }
      ),
    };
  }

  // Ensure session user still exists in DB so stale JWT cookies never trigger FK P2003
  let loggedInUser: { id: string; email: string; name: string | null } | null = null;
  if (session?.user?.id) {
    loggedInUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, email: true, name: true },
    });
  }
  const validUserId = loggedInUser?.id ?? null;

  const buyerEmail = loggedInUser
    ? loggedInUser.email.toLowerCase()
    : parsed.data.buyerEmail.toLowerCase();

  // Require login before paying if the email already belongs to a registered account
  const existingEmailOwner = await prisma.user.findFirst({
    where: {
      email: { equals: buyerEmail, mode: "insensitive" },
    },
    select: { id: true },
  });

  if (existingEmailOwner && existingEmailOwner.id !== validUserId) {
    return {
      kind: "error",
      response: NextResponse.json(
        {
          code: "LOGIN_REQUIRED",
          error:
            locale === "en"
              ? "The email entered is already registered. Sign in to complete the payment process."
              : "El email introducido ya está registrado. Iniciar sesión para terminar el proceso de pago.",
        },
        { status: 409 }
      ),
    };
  }

  const pricedGames = games.map((g) => ({
    ...g,
    priceCents: convertFromEurCents(g.priceCents, currency, eurToUsdRate),
  }));
  const rawSubtotalCents = pricedGames.reduce((sum, g) => sum + g.priceCents, 0);
  const buyerCountry = parsed.data.buyerCountry.trim().toUpperCase();
  const buyerAddress = parsed.data.buyerAddress?.trim() || null;
  const buyerName =
    loggedInUser?.name?.trim() ? loggedInUser.name.trim() : parsed.data.buyerName.trim();
  const guestAccessToken = generateGuestAccessToken();
  const appUrl = getAppUrl(request);

  const { subtotalCents, taxRatePercent, taxCents, totalCents } =
    calculateOrderTax(rawSubtotalCents, buyerCountry);

  if (totalCents === 0) {
    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: validUserId,
        buyerEmail,
        buyerName,
        buyerAddress,
        buyerCountry,
        status: "PENDING",
        provider: "FREE",
        currency,
        subtotalCents: 0,
        taxCents: 0,
        taxRatePercent: 0,
        totalCents: 0,
        locale,
        guestAccessToken,
        items: {
          create: pricedGames.map((g) => ({
            gameId: g.id,
            priceCents: 0,
            gameTitleSnapshot: locale === "en" ? g.titleEn : g.titleEs,
          })),
        },
      },
    });
    await fulfillOrder(order.id);
    return { kind: "free", redirectUrl: `/order/${order.guestAccessToken}` };
  }

  const order = await prisma.order.create({
    data: {
      orderNumber: generateOrderNumber(),
      userId: validUserId,
      buyerEmail,
      buyerName,
      buyerAddress,
      buyerCountry,
      status: "PENDING",
      provider,
      currency,
      subtotalCents,
      taxCents,
      taxRatePercent,
      totalCents,
      locale,
      guestAccessToken,
      items: {
        create: pricedGames.map((g) => ({
          gameId: g.id,
          priceCents: g.priceCents,
          gameTitleSnapshot: locale === "en" ? g.titleEn : g.titleEs,
        })),
      },
    },
  });

  return {
    kind: "ready",
    data: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      guestAccessToken: order.guestAccessToken,
      buyerEmail,
      currency,
      subtotalCents,
      taxCents,
      taxRatePercent,
      totalCents,
      locale,
      appUrl,
      games: pricedGames,
    },
  };
}

export function formatCheckoutError(prefix: string, error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  // Avoid leaking secret keys if an error string somehow echoes one
  const redacted = raw.replace(/\b(sk|rk|whsec)_[a-zA-Z0-9_]+\b/g, "$1_***");
  return redacted ? `${prefix} (${redacted.slice(0, 220)})` : prefix;
}
