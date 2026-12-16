import { Resend } from "resend";
import { formatCurrencyAmount } from "./format";
import { normalizeCurrency, type Currency } from "./currency";
import type { Locale } from "./i18n/dictionaries";

const resendApiKey = process.env.RESEND_API_KEY;
const emailFrom = process.env.EMAIL_FROM || "PnP Boardgames <onboarding@resend.dev>";

function getResend(): Resend | null {
  if (!resendApiKey) return null;
  return new Resend(resendApiKey);
}

export interface OrderEmailParams {
  to: string;
  buyerName?: string | null;
  orderNumber: string;
  currency?: string;
  totalCents: number;
  guestAccessToken: string;
  locale: Locale;
  items: { title: string; priceCents: number }[];
  isGuest: boolean;
}

export async function sendOrderConfirmationEmail(params: OrderEmailParams): Promise<void> {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  const orderUrl = `${appUrl}/order/${params.guestAccessToken}`;
  const libraryUrl = `${appUrl}/library`;
  const registerUrl = `${appUrl}/register?email=${encodeURIComponent(params.to)}&claim=${encodeURIComponent(params.guestAccessToken)}`;

  const isEs = params.locale === "es";
  const currency: Currency = normalizeCurrency(params.currency);
  const subject = isEs
    ? `Tus juegos Print & Play están listos (${params.orderNumber})`
    : `Your Print & Play games are ready (${params.orderNumber})`;

  const itemsRows = params.items
    .map(
      (item) =>
        `<tr>
          <td style="padding:8px 0;border-bottom:1px solid #e6dfd3;color:#2c241d;">${escapeHtml(item.title)}</td>
          <td style="padding:8px 0;border-bottom:1px solid #e6dfd3;text-align:right;color:#2c241d;font-weight:600;">${formatCurrencyAmount(item.priceCents, currency, params.locale)}</td>
        </tr>`
    )
    .join("");

  const html = `
  <div style="font-family:Georgia,'Times New Roman',serif;background:#f7f2e8;padding:32px 16px;color:#2c241d;">
    <div style="max-width:560px;margin:0 auto;background:#fffdf9;border:1px solid #e2d8c7;border-radius:14px;padding:28px;">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#9f4a2d;font-family:sans-serif;font-weight:700;">
        PnP Boardgames
      </p>
      <h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:#231b15;">
        ${isEs ? "¡Gracias por tu compra!" : "Thank you for your order!"}
      </h1>
      <p style="margin:0 0 20px;font-family:sans-serif;font-size:15px;line-height:1.55;color:#54473c;">
        ${
          isEs
            ? `Tu pedido <strong>${escapeHtml(params.orderNumber)}</strong> ha sido confirmado. Ya puedes descargar tus archivos Print & Play.`
            : `Your order <strong>${escapeHtml(params.orderNumber)}</strong> is confirmed. Your Print & Play files are ready to download.`
        }
      </p>

      <table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:14px;margin-bottom:20px;">
        ${itemsRows}
        <tr>
          <td style="padding:12px 0 0;font-weight:700;color:#231b15;">${isEs ? "Total" : "Total"}</td>
          <td style="padding:12px 0 0;text-align:right;font-weight:700;color:#231b15;">${formatCurrencyAmount(params.totalCents, currency, params.locale)}</td>
        </tr>
      </table>

      <div style="margin:24px 0;text-align:center;">
        <a href="${orderUrl}" style="display:inline-block;background:#9f4a2d;color:#ffffff;text-decoration:none;font-family:sans-serif;font-weight:600;font-size:14px;padding:12px 24px;border-radius:8px;">
          ${isEs ? "Descargar mis juegos" : "Download my games"}
        </a>
      </div>

      ${
        params.isGuest
          ? `<div style="background:#f4ece0;border-radius:10px;padding:14px 16px;font-family:sans-serif;font-size:13px;line-height:1.5;color:#54473c;">
              ${
                isEs
                  ? `¿Compraste como invitado? <a href="${registerUrl}" style="color:#9f4a2d;font-weight:600;">Crea tu cuenta gratis aquí</a> con este correo para guardar tus juegos en tu biblioteca permanente.`
                  : `Checked out as a guest? <a href="${registerUrl}" style="color:#9f4a2d;font-weight:600;">Create a free account here</a> with this email to claim your games into your permanent library.`
              }
            </div>`
          : `<p style="font-family:sans-serif;font-size:13px;color:#54473c;text-align:center;">
              ${
                isEs
                  ? `También los tienes disponibles en <a href="${libraryUrl}" style="color:#9f4a2d;">Mi Biblioteca</a>.`
                  : `Your games are also available anytime in <a href="${libraryUrl}" style="color:#9f4a2d;">My Library</a>.`
              }
            </p>`
      }
    </div>
  </div>`;

  const resend = getResend();
  if (!resend) {
    console.info("[Email dev fallback] Would send order email:", {
      to: params.to,
      subject,
      orderUrl,
    });
    return;
  }

  await resend.emails.send({
    from: emailFrom,
    to: params.to,
    subject,
    html,
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  resetUrl: string;
  locale: Locale;
}): Promise<void> {
  const isEs = params.locale === "es";
  const subject = isEs
    ? "Restablecer contraseña — PnP Boardgames"
    : "Reset your password — PnP Boardgames";

  const html = `
  <div style="font-family:Georgia,'Times New Roman',serif;background:#f7f2e8;padding:32px 16px;color:#2c241d;">
    <div style="max-width:560px;margin:0 auto;background:#fffdf9;border:1px solid #e2d8c7;border-radius:14px;padding:28px;">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#9f4a2d;font-family:sans-serif;font-weight:700;">
        PnP Boardgames
      </p>
      <h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:#231b15;">
        ${isEs ? "Restablece tu contraseña" : "Reset your password"}
      </h1>
      <p style="margin:0 0 20px;font-family:sans-serif;font-size:15px;line-height:1.55;color:#54473c;">
        ${
          isEs
            ? "Hemos recibido una solicitud para cambiar la contraseña de tu cuenta. Pulsa el siguiente botón para elegir una nueva contraseña (enlace válido durante 1 hora):"
            : "We received a request to reset your account password. Click the button below to choose a new password (valid for 1 hour):"
        }
      </p>
      <div style="margin:24px 0;text-align:center;">
        <a href="${escapeHtml(params.resetUrl)}" style="display:inline-block;background:#9f4a2d;color:#ffffff;text-decoration:none;font-family:sans-serif;font-weight:600;font-size:14px;padding:12px 24px;border-radius:8px;">
          ${isEs ? "Elegir nueva contraseña" : "Choose a new password"}
        </a>
      </div>
      <p style="margin:0;font-family:sans-serif;font-size:12px;line-height:1.5;color:#7a6b5d;">
        ${
          isEs
            ? "Si no solicitaste este cambio, puedes ignorar este correo de forma segura."
            : "If you didn't request this change, you can safely ignore this email."
        }
      </p>
    </div>
  </div>`;

  const resend = getResend();
  if (!resend) {
    console.info("[Email dev fallback] Would send password reset email:", {
      to: params.to,
      resetUrl: params.resetUrl,
    });
    return;
  }

  const res = await resend.emails.send({
    from: emailFrom,
    to: params.to,
    subject,
    html,
  });

  if (res.error) {
    throw new Error(res.error.message || "Failed to send password reset email");
  }
}

const CONTACT_NOTIFICATION_EMAIL = "phpboardgames@gmail.com";

export async function sendContactNotificationEmail(params: {
  name: string;
  email: string;
  orderNumber?: string | null;
  message: string;
}): Promise<void> {
  const subject = "Consulta desde pnpboardgames";
  const orderRow = params.orderNumber?.trim()
    ? `<p style="margin:0 0 8px;font-family:sans-serif;font-size:14px;color:#2c241d;"><strong>Nº de pedido:</strong> ${escapeHtml(params.orderNumber.trim())}</p>`
    : "";

  const html = `
  <div style="font-family:Georgia,'Times New Roman',serif;background:#f7f2e8;padding:32px 16px;color:#2c241d;">
    <div style="max-width:560px;margin:0 auto;background:#fffdf9;border:1px solid #e2d8c7;border-radius:14px;padding:28px;">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#9f4a2d;font-family:sans-serif;font-weight:700;">
        PnP Boardgames
      </p>
      <h1 style="margin:0 0 16px;font-size:22px;line-height:1.25;color:#231b15;">
        Nueva consulta recibida
      </h1>
      <p style="margin:0 0 8px;font-family:sans-serif;font-size:14px;color:#2c241d;">
        <strong>Nombre:</strong> ${escapeHtml(params.name)}
      </p>
      <p style="margin:0 0 8px;font-family:sans-serif;font-size:14px;color:#2c241d;">
        <strong>Email:</strong> ${escapeHtml(params.email)}
      </p>
      ${orderRow}
      <div style="margin-top:16px;border-top:1px solid #e6dfd3;padding-top:16px;font-family:sans-serif;font-size:14px;line-height:1.6;color:#2c241d;white-space:pre-line;">
        ${escapeHtml(params.message)}
      </div>
    </div>
  </div>`;

  const resend = getResend();
  if (!resend) {
    console.info("[Email dev fallback] Would send contact notification:", {
      to: CONTACT_NOTIFICATION_EMAIL,
      subject,
      senderName: params.name,
      senderEmail: params.email,
      orderNumber: params.orderNumber ?? null,
    });
    return;
  }

  const res = await resend.emails.send({
    from: emailFrom,
    to: CONTACT_NOTIFICATION_EMAIL,
    replyTo: params.email,
    subject,
    html,
  });

  if (res.error) {
    console.error("Failed sending contact notification email:", res.error);
  }
}

export async function sendContactReplyEmail(params: {
  to: string;
  recipientName: string;
  originalMessage: string;
  replyText: string;
}): Promise<void> {
  const subject = "Respuesta a tu consulta — PnP Boardgames";

  const html = `
  <div style="font-family:Georgia,'Times New Roman',serif;background:#f7f2e8;padding:32px 16px;color:#2c241d;">
    <div style="max-width:560px;margin:0 auto;background:#fffdf9;border:1px solid #e2d8c7;border-radius:14px;padding:28px;">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#9f4a2d;font-family:sans-serif;font-weight:700;">
        PnP Boardgames
      </p>
      <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#231b15;">
        Hola ${escapeHtml(params.recipientName)},
      </h1>
      <div style="margin:0 0 20px;font-family:sans-serif;font-size:15px;line-height:1.6;color:#2c241d;white-space:pre-line;">
        ${escapeHtml(params.replyText)}
      </div>
      <div style="background:#f4ece0;border-radius:10px;padding:14px 16px;font-family:sans-serif;font-size:13px;line-height:1.5;color:#54473c;">
        <p style="margin:0 0 6px;font-weight:700;">Tu mensaje original:</p>
        <p style="margin:0;white-space:pre-line;">${escapeHtml(params.originalMessage)}</p>
      </div>
    </div>
  </div>`;

  const resend = getResend();
  if (!resend) {
    console.info("[Email dev fallback] Would send contact reply:", {
      to: params.to,
      subject,
      replyText: params.replyText,
    });
    return;
  }

  const res = await resend.emails.send({
    from: emailFrom,
    to: params.to,
    subject,
    html,
  });

  if (res.error) {
    throw new Error(res.error.message || "Failed to send contact reply email");
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
