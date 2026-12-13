function cleanEnv(val?: string): string {
  return (val ?? "").trim().replace(/^["']|["']$/g, "");
}

function getPayPalBaseUrl(): string {
  return cleanEnv(process.env.PAYPAL_ENV).toLowerCase() === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

export function isPayPalConfigured(): boolean {
  return Boolean(
    cleanEnv(process.env.PAYPAL_CLIENT_ID) &&
      cleanEnv(process.env.PAYPAL_CLIENT_SECRET)
  );
}

export async function getPayPalAccessToken(): Promise<string> {
  const clientId = cleanEnv(process.env.PAYPAL_CLIENT_ID);
  const clientSecret = cleanEnv(process.env.PAYPAL_CLIENT_SECRET);
  if (!clientId || !clientSecret) {
    throw new Error("PayPal credentials are not configured.");
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal OAuth failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function createPayPalOrder(params: {
  orderId: string;
  orderNumber: string;
  currency: "EUR" | "USD";
  totalCents: number;
  returnUrl: string;
  cancelUrl: string;
  description: string;
}): Promise<{ id: string; approveUrl: string }> {
  const accessToken = await getPayPalAccessToken();
  const value = (params.totalCents / 100).toFixed(2);

  const res = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: params.orderId,
          custom_id: params.orderId,
          invoice_id: params.orderNumber,
          description: params.description.slice(0, 127),
          amount: {
            currency_code: params.currency,
            value,
          },
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            brand_name: "PnP Boardgames",
            user_action: "PAY_NOW",
            return_url: params.returnUrl,
            cancel_url: params.cancelUrl,
          },
        },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal create order failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    id: string;
    links?: { rel: string; href: string }[];
  };
  const approveUrl =
    data.links?.find((l) => l.rel === "payer-action" || l.rel === "approve")?.href ?? "";

  if (!approveUrl) {
    throw new Error("PayPal did not return an approval URL.");
  }

  return { id: data.id, approveUrl };
}

export async function capturePayPalOrder(paypalOrderId: string): Promise<{
  status: string;
  captureId?: string;
  customId?: string;
}> {
  const accessToken = await getPayPalAccessToken();
  const res = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders/${paypalOrderId}/capture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal capture failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    status: string;
    purchase_units?: {
      custom_id?: string;
      payments?: {
        captures?: { id: string; status: string }[];
      };
    }[];
  };

  const unit = data.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];
  return {
    status: data.status,
    captureId: capture?.id,
    customId: unit?.custom_id,
  };
}

export async function verifyPayPalWebhookSignature(params: {
  headers: Headers;
  rawBody: string;
}): Promise<boolean> {
  const webhookId = cleanEnv(process.env.PAYPAL_WEBHOOK_ID);
  if (!webhookId) return false;

  const accessToken = await getPayPalAccessToken();
  const webhookEvent = JSON.parse(params.rawBody);

  const res = await fetch(`${getPayPalBaseUrl()}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      auth_algo: params.headers.get("paypal-auth-algo"),
      cert_url: params.headers.get("paypal-cert-url"),
      transmission_id: params.headers.get("paypal-transmission-id"),
      transmission_sig: params.headers.get("paypal-transmission-sig"),
      transmission_time: params.headers.get("paypal-transmission-time"),
      webhook_id: webhookId,
      webhook_event: webhookEvent,
    }),
  });

  if (!res.ok) return false;
  const data = (await res.json()) as { verification_status?: string };
  return data.verification_status === "SUCCESS";
}
