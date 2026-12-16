import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { auth } from "@/auth";
import { getDictionary } from "@/lib/i18n/server";
import { ContactForm } from "@/components/ContactForm";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: `${t.contactPage.title} — PnP Boardgames`,
  };
}

export default async function ContactPage() {
  const [{ t }, session] = await Promise.all([getDictionary(), auth()]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] transition hover:text-[var(--accent-terracotta)]"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.game.backToCatalog}
      </Link>

      <section className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-start gap-3 border-b border-[var(--border-warm)] pb-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-linen)] text-[var(--accent-terracotta)]">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl">
              {t.contactPage.title}
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              {t.contactPage.subtitle}
            </p>
          </div>
        </div>

        <ContactForm
          t={t}
          defaultName={session?.user?.name ?? ""}
          defaultEmail={session?.user?.email ?? ""}
        />
      </section>
    </div>
  );
}
