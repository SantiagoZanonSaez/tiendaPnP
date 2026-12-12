import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fulfillOrder } from "@/lib/orders";
import { capturePayPalOrder } from "@/lib/paypal";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("orderId");
  const paypalToken = searchParams.get("token");
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

  if (!orderId || !paypalToken) {
    return NextResponse.redirect(`${appUrl}/checkout?error=paypal_missing_params`);
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order || order.providerSessionId !== paypalToken) {
      return NextResponse.redirect(`${appUrl}/checkout?error=paypal_order_mismatch`);
    }

    if (order.status !== "PAID") {
      const capture = await capturePayPalOrder(paypalToken);
      if (capture.status !== "COMPLETED") {
        return NextResponse.redirect(`${appUrl}/checkout?error=paypal_not_completed`);
      }
      await fulfillOrder(order.id, capture.captureId);
    }

    return NextResponse.redirect(`${appUrl}/order/${order.guestAccessToken}`);
  } catch (error) {
    console.error("PayPal capture error:", error);
    return NextResponse.redirect(`${appUrl}/checkout?error=paypal_capture_failed`);
  }
}
