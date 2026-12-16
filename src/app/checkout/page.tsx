import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/server";
import { getCurrency, getEurToUsdRate } from "@/lib/currency-server";
import { isStripeConfigured } from "@/lib/stripe";
import { isPayPalConfigured } from "@/lib/paypal";
import { isValidCountryCode } from "@/lib/taxes";
import { CheckoutClient } from "@/components/CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [{ locale, t }, currency, eurToUsdRate, session] = await Promise.all([
    getDictionary(),
    getCurrency(),
    getEurToUsdRate(),
    auth(),
  ]);

  const [dbUser, lastOrder] = session?.user?.id
    ? await Promise.all([
        prisma.user.findUnique({
          where: { id: session.user.id },
          select: { email: true, name: true },
        }),
        prisma.order.findFirst({
          where: {
            userId: session.user.id,
            status: "PAID",
            buyerCountry: { not: null },
          },
          orderBy: { createdAt: "desc" },
          select: { buyerAddress: true, buyerCountry: true },
        }),
      ])
    : [null, null];

  const savedCountry = isValidCountryCode(lastOrder?.buyerCountry)
    ? lastOrder!.buyerCountry!.trim().toUpperCase()
    : "";

  return (
    <CheckoutClient
      locale={locale}
      currency={currency}
      eurToUsdRate={eurToUsdRate}
      t={t}
      user={
        session?.user
          ? {
              email: dbUser?.email ?? session.user.email,
              name: dbUser?.name ?? session.user.name,
              address: lastOrder?.buyerAddress ?? "",
              country: savedCountry,
            }
          : null
      }
      stripeReady={isStripeConfigured()}
      paypalReady={isPayPalConfigured()}
    />
  );
}
