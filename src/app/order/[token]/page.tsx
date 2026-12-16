import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, CheckCircle2, Clock, UserPlus } from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/server";
import { formatCurrencyAmount } from "@/lib/format";
import { normalizeCurrency } from "@/lib/currency";
import { resolveMediaUrl } from "@/lib/media";
import {
  buildGameImageAlt,
  resolveGameCategories,
} from "@/lib/game-categories";
import { fulfillOrder } from "@/lib/orders";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { DownloadGameButton } from "@/components/DownloadGameButton";
import {
  ClaimOrderButton,
  ClearCartOnMount,
} from "@/components/ClaimOrderButton";

export const dynamic = "force-dynamic";

export default async function OrderSuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ session_id?: string }>;
}) {
  const [{ token }, query, { locale, t }, session] = await Promise.all([
    params,
    searchParams,
    getDictionary(),
    auth(),
  ]);

  let order = await prisma.order.findUnique({
    where: { guestAccessToken: token },
    include: {
      items: {
        include: {
          game: {
            select: {
              id: true,
              slug: true,
              titleEs: true,
              titleEn: true,
              coverImageUrl: true,
              fileVersion: true,
              category: true,
              categories: true,
            },
          },
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  // Reconcile immediately on Stripe return URL in case webhook hasn't arrived yet
  if (
    order.status === "PENDING" &&
    query.session_id &&
    order.providerSessionId === query.session_id &&
    isStripeConfigured()
  ) {
    try {
      const stripe = getStripe();
      const stripeSession = await stripe.checkout.sessions.retrieve(query.session_id);
      if (stripeSession.payment_status === "paid") {
        const pi =
          typeof stripeSession.payment_intent === "string"
            ? stripeSession.payment_intent
            : null;
        await fulfillOrder(order.id, pi);
        order = await prisma.order.findUniqueOrThrow({
          where: { guestAccessToken: token },
          include: {
            items: {
              include: {
                game: {
                  select: {
                    id: true,
                    slug: true,
                    titleEs: true,
                    titleEn: true,
                    coverImageUrl: true,
                    fileVersion: true,
                  },
                },
              },
            },
          },
        });
      }
    } catch (err) {
      console.error("Stripe session reconciliation failed:", err);
    }
  }

  const isPaid = order.status === "PAID";
  const orderCurrency = normalizeCurrency(order.currency);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      {isPaid && <ClearCartOnMount />}

      <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-3">
          {isPaid ? (
            <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-[var(--accent-forest)]" />
          ) : (
            <Clock className="mt-0.5 h-7 w-7 shrink-0 text-[var(--accent-brass)]" />
          )}
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl">
              {isPaid ? t.order.titleSuccess : t.order.titlePending}
            </h1>
            <p className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
              {t.order.orderNumber}: {order.orderNumber} · {t.order.sentTo}:{" "}
              {order.buyerEmail} · {formatCurrencyAmount(order.totalCents, orderCurrency, locale)}
              {order.taxCents > 0 &&
                ` (${t.checkout.subtotal}: ${formatCurrencyAmount(order.subtotalCents, orderCurrency, locale)} + ${t.checkout.tax} ${order.taxRatePercent}%: ${formatCurrencyAmount(order.taxCents, orderCurrency, locale)})`}
            </p>
          </div>
        </div>

        {isPaid && (
          <>
            <ul className="mt-6 space-y-3">
              {order.items.map((item) => {
                const title =
                  locale === "en" ? item.game.titleEn : item.game.titleEs;
                const imageAlt = buildGameImageAlt(
                  title,
                  resolveGameCategories(item.game),
                  t
                );
                return (
                  <li
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveMediaUrl(item.game.coverImageUrl)}
                        alt={imageAlt}
                        className="h-14 w-14 rounded-lg border border-[var(--border-warm)] object-cover"
                      />
                        <Link
                          href={`/games/${item.game.slug}`}
                          className="font-display font-bold text-[var(--ink)] hover:text-[var(--accent-terracotta)]"
                        >
                          {title}
                        </Link>
                    </div>

                    <DownloadGameButton
                      gameId={item.game.id}
                      guestToken={order.guestAccessToken}
                      label={t.order.downloadFile}
                      loadingLabel={t.library.downloading}
                      iconClassName="h-4 w-4"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-terracotta)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-terracotta-dark)]"
                    />
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-linen)]/75 p-4">
              {!order.userId ? (
                session?.user ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-[var(--ink-muted)]">
                      {t.order.guestClaimBanner}
                    </p>
                    <ClaimOrderButton token={order.guestAccessToken} t={t} />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-[var(--ink-muted)]">
                      {t.order.guestClaimBanner}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/register?email=${encodeURIComponent(order.buyerEmail)}&claim=${encodeURIComponent(order.guestAccessToken)}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-[var(--ink)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-terracotta)]"
                      >
                        <UserPlus className="h-4 w-4" />
                        {t.nav.register}
                      </Link>
                      <Link
                        href={`/login?callbackUrl=${encodeURIComponent(`/order/${order.guestAccessToken}`)}`}
                        className="rounded-xl border border-[var(--border-warm)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--bg-paper)]"
                      >
                        {t.nav.login}
                      </Link>
                    </div>
                  </div>
                )
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-[var(--accent-forest)]">
                    {t.order.claimedSuccess}
                  </span>
                  <Link
                    href="/library"
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-forest)] px-4 py-2 text-sm font-semibold text-white"
                  >
                    <BookOpen className="h-4 w-4" />
                    {t.order.goToLibrary}
                  </Link>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
