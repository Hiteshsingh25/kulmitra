import React from "react";
import Link from "next/link";
import { PageSectionRenderer } from "@/components/cms/PageSectionRenderer";
import { buildCmsPageMetadata, loadCmsPublicPage } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return buildCmsPageMetadata(
    "about",
    "About Us | KulMitra",
    "Learn about KulMitra—a real-estate brokerage and property marketplace connecting buyers and renters with KulMitra-managed inventory and registered owners."
  );
}

export default async function AboutPage() {
  const { sections, ctx, loaded } = await loadCmsPublicPage("about");

  if (!loaded || sections.length === 0) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <h1 className="font-serif text-3xl font-semibold text-stone-900">
          About KulMitra
        </h1>
        <p className="mt-3 text-sm text-stone-600">
          About page sections could not be loaded right now.
        </p>
        <Link
          href="/contact"
          className="mt-6 inline-block rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white"
        >
          Contact KulMitra
        </Link>
      </section>
    );
  }

  return <PageSectionRenderer sections={sections} ctx={ctx} />;
}
