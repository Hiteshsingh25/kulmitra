import React from "react";
import Link from "next/link";
import { PageSectionRenderer } from "@/components/cms/PageSectionRenderer";
import { buildCmsPageMetadata, loadCmsPublicPage } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return buildCmsPageMetadata(
    "services",
    "Services & Property Categories | KulMitra",
    "Explore property categories and real estate assistance offered by KulMitra across plots, villas, flats, and independent houses."
  );
}

export default async function ServicesPage() {
  const { sections, ctx, loaded } = await loadCmsPublicPage("services");

  if (!loaded || sections.length === 0) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <h1 className="font-serif text-3xl font-semibold text-stone-900">
          Services &amp; Property Categories
        </h1>
        <p className="mt-3 text-sm text-stone-600">
          Service and category details could not be loaded right now.
        </p>
        <Link
          href="/buy"
          className="mt-6 inline-block rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white"
        >
          Browse Properties
        </Link>
      </section>
    );
  }

  return <PageSectionRenderer sections={sections} ctx={ctx} />;
}
