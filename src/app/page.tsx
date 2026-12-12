import Link from "next/link";
import { BookOpen, Compass, Printer, Scissors, ShieldCheck } from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/server";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import type { PublicGame } from "@/components/GameCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ locale, t }, session] = await Promise.all([getDictionary(), auth()]);

  const [games, libraryEntries] = await Promise.all([
    prisma.game.findMany({
      where: { published: true },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        slug: true,
        featured: true,
        priceCents: true,
        category: true,
        minPlayers: true,
        maxPlayers: true,
        playTimeMin: true,
        playTimeMax: true,
        craftDifficulty: true,
        pageCount: true,
        titleEs: true,
        titleEn: true,
        taglineEs: true,
        taglineEn: true,
        coverImageUrl: true,
        fileVersion: true,
      },
    }),
    session?.user?.id
      ? prisma.libraryEntry.findMany({
          where: { userId: session.user.id },
          select: { gameId: true },
        })
      : Promise.resolve([]),
  ]);

  const ownedGameIds = libraryEntries.map((entry) => entry.gameId);

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[var(--border-warm)] bg-[var(--bg-card)]/80">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-12 md:items-center md:py-16">
          <div className="md:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-warm)] bg-[var(--bg-linen)] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--accent-terracotta)]">
              <Compass className="h-3.5 w-3.5" />
              {t.hero.eyebrow}
            </span>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-[var(--ink)] sm:text-5xl">
              {t.hero.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
              {t.hero.subtitle}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#catalog"
                className="rounded-xl bg-[var(--accent-terracotta)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-terracotta-dark)]"
              >
                {t.hero.ctaBrowse}
              </a>
              <Link
                href="/library"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-5 py-3 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
              >
                <BookOpen className="h-4 w-4 text-[var(--accent-forest)]" />
                {t.hero.ctaLibrary}
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 md:col-span-5 md:grid-cols-1">
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-4">
              <Printer className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-terracotta)]" />
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--ink)]">
                  {locale === "es" ? "A4 & US Letter" : "A4 & US Letter"}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {locale === "es"
                    ? "Maquetados con márgenes limpios listos para imprimir en casa o copistería."
                    : "Clean print-ready margins formatted for home printers or print shops."}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-4">
              <Scissors className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-forest)]" />
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--ink)]">
                  {locale === "es" ? "Guías de corte claras" : "Crisp craft guides"}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {locale === "es"
                    ? "Cada juego detalla componentes necesarios, tiempo y dificultad de recorte."
                    : "Every game lists needed components, playtime, and build difficulty."}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-brass)]" />
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--ink)]">
                  {locale === "es" ? "Biblioteca permanente" : "Lifetime library"}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {locale === "es"
                    ? "Descarga tus versiones actualizadas en cualquier momento desde tu cuenta."
                    : "Re-download updated versions anytime from your personal library."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CatalogBrowser
        games={games as PublicGame[]}
        ownedGameIds={ownedGameIds}
        locale={locale}
        t={t}
      />
    </div>
  );
}
