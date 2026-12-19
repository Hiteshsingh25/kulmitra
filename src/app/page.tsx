import React from "react";
import Link from "next/link";
import { PageSectionRenderer } from "@/components/cms/PageSectionRenderer";
import { buildCmsPageMetadata, loadCmsPublicPage } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return buildCmsPageMetadata(
    "home",
    "KulMitra | Real Estate Brokerage & Property Discovery",
    "Explore thoughtfully selected plots, villas, flats, and independent houses for buying and renting with guidance from KulMitra."
  );
}

export default async function HomePage() {
  const { sections, ctx, loaded } = await loadCmsPublicPage("home");

  if (!loaded || sections.length === 0) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <h1 className="font-serif text-3xl font-semibold text-stone-900">
          KulMitra Real Estate
        </h1>
        <p className="mt-3 text-sm text-stone-600">
          Live website sections are currently unavailable. Ensure the backend service is running or
          browse published properties directly.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/buy"
            className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white"
          >
            Browse For Buy
          </Link>
          <Link
            href="/rent"
            className="rounded border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-800"
          >
            Browse For Rent
          </Link>
        </div>
      </section>
    );
  }

  return <PageSectionRenderer sections={sections} ctx={ctx} />;
}
