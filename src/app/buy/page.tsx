import React from "react";
import { PageSectionRenderer } from "@/components/cms/PageSectionRenderer";
import { PropertyCatalogClient } from "@/components/property/PropertyCatalogClient";
import { buildCmsPageMetadata, loadCmsPublicPage } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return buildCmsPageMetadata(
    "buy",
    "For Buy | KulMitra",
    "Browse published plots, villas, flats, independent houses, and residential properties for sale from KulMitra and registered owners."
  );
}

interface BuyPageProps {
  searchParams: Promise<{
    q?: string;
    cityId?: string;
    category?: string;
  }>;
}

export default async function BuyPage({ searchParams }: BuyPageProps) {
  const resolved = await searchParams;
  const catalogInitial = {
    q: resolved.q || "",
    cityId: resolved.cityId || "all",
    category: resolved.category || "all",
  };
  const { sections, ctx, loaded } = await loadCmsPublicPage("buy", catalogInitial);

  if (!loaded || sections.length === 0) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <PropertyCatalogClient
          purpose="sell"
          initialQuery={catalogInitial.q}
          initialCityId={catalogInitial.cityId}
          initialCategorySlugOrId={catalogInitial.category}
        />
      </section>
    );
  }

  return <PageSectionRenderer sections={sections} ctx={ctx} />;
}
