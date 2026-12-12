import { NextResponse } from "next/server";
import { fulfillOrder } from "@/lib/orders";
import { verifyPayPalWebhookSignature } from "@/lib/paypal";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const valid = await verifyPayPalWebhookSignature({
      headers: request.headers,
      rawBody,
    });

    if (!valid) {
      return NextResponse.json({ error: "Invalid PayPal signature" }, { status: 400 });
    }

    const event = JSON.parse(rawBody) as {
      event_type?: string;
      resource?: {
        id?: string;
        custom_id?: string;
      };
    };

    if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
      const orderId = event.resource?.custom_id;
      const captureId = event.resource?.id;
      if (orderId) {
        await fulfillOrder(orderId, captureId);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("PayPal webhook error:", error);
    return NextResponse.json({ error: "Webhook processing error" }, { status: 500 });
  }
}
