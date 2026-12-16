import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendContactNotificationEmail } from "@/lib/email";

const ContactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(100),
  orderNumber: z.string().trim().max(100).optional().default(""),
  message: z.string().trim().min(1).max(500),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = ContactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos. Revisa los campos obligatorios." },
        { status: 400 }
      );
    }

    const orderNumber = parsed.data.orderNumber.trim() || null;

    const created = await prisma.contactMessage.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        orderNumber,
        message: parsed.data.message,
      },
    });

    try {
      await sendContactNotificationEmail({
        name: parsed.data.name,
        email: parsed.data.email,
        orderNumber,
        message: parsed.data.message,
      });
    } catch (emailErr) {
      console.error("Failed sending contact notification email:", emailErr);
    }

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    console.error("Error saving contact message:", err);
    return NextResponse.json(
      { error: "No se pudo procesar tu mensaje." },
      { status: 500 }
    );
  }
}
