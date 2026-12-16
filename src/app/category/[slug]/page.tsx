import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n/server";
import { getCategoryRouteBySlug } from "@/lib/game-categories";
import { CatalogPageView } from "@/components/CatalogPageView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entry = getCategoryRouteBySlug(slug);
  if (!entry) return {};
  const { locale } = await getDictionary();
  const title = locale === "en" ? entry.h1En : entry.h1Es;
  return {
    title: `${title} – PnP Boardgames`,
  };
}

export default async function CategoryCatalogPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = getCategoryRouteBySlug(slug);
  if (!entry) {
    notFound();
  }

  const { locale } = await getDictionary();
  const heading = locale === "en" ? entry.h1En : entry.h1Es;

  return (
    <CatalogPageView
      initialCategory={entry.category}
      headingOverride={heading}
    />
  );
}
