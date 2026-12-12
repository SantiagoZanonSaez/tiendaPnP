import { auth } from "@/auth";
import { getDictionary } from "@/lib/i18n/server";
import { isStripeConfigured } from "@/lib/stripe";
import { isPayPalConfigured } from "@/lib/paypal";
import { CheckoutClient } from "@/components/CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [{ locale, t }, session] = await Promise.all([getDictionary(), auth()]);

  return (
    <CheckoutClient
      locale={locale}
      t={t}
      user={
        session?.user
          ? { email: session.user.email, name: session.user.name }
          : null
      }
      stripeReady={isStripeConfigured()}
      paypalReady={isPayPalConfigured()}
    />
  );
}
