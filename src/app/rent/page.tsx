import React from "react";
import { PageSectionRenderer } from "@/components/cms/PageSectionRenderer";
import { PropertyCatalogClient } from "@/components/property/PropertyCatalogClient";
import { buildCmsPageMetadata, loadCmsPublicPage } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return buildCmsPageMetadata(
    "rent",
    "For Rent | KulMitra",
    "Browse published flats, independent houses, and villas available for monthly rent on KulMitra."
  );
}

interface RentPageProps {
  searchParams: Promise<{
    q?: string;
    cityId?: string;
    category?: string;
  }>;
}

export default async function RentPage({ searchParams }: RentPageProps) {
  const resolved = await searchParams;
  const catalogInitial = {
    q: resolved.q || "",
    cityId: resolved.cityId || "all",
    category: resolved.category || "all",
  };
  const { sections, ctx, loaded } = await loadCmsPublicPage("rent", catalogInitial);

  if (!loaded || sections.length === 0) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <PropertyCatalogClient
          purpose="rent"
          initialQuery={catalogInitial.q}
          initialCityId={catalogInitial.cityId}
          initialCategorySlugOrId={catalogInitial.category}
        />
      </section>
    );
  }

  return <PageSectionRenderer sections={sections} ctx={ctx} />;
}
