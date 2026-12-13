import Stripe from "stripe";

const globalForStripe = globalThis as unknown as {
  stripe?: Stripe;
};

function cleanEnv(val?: string): string {
  return (val ?? "").trim().replace(/^["']|["']$/g, "");
}

export function isStripeConfigured(): boolean {
  return Boolean(cleanEnv(process.env.STRIPE_SECRET_KEY));
}

export function getStripe(): Stripe {
  const key = cleanEnv(process.env.STRIPE_SECRET_KEY);
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }

  if (!globalForStripe.stripe) {
    globalForStripe.stripe = new Stripe(key);
  }
  return globalForStripe.stripe;
}
