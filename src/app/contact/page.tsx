import React from "react";
import { PageSectionRenderer } from "@/components/cms/PageSectionRenderer";
import { ContactForm } from "@/components/forms/ContactForm";
import { buildCmsPageMetadata, loadCmsPublicPage } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return buildCmsPageMetadata(
    "contact",
    "Contact Us | KulMitra",
    "Reach the KulMitra team for buying, renting, selling, or general real-estate enquiries."
  );
}

export default async function ContactPage() {
  const { sections, ctx, loaded } = await loadCmsPublicPage("contact");

  if (!loaded || sections.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <ContactForm />
      </section>
    );
  }

  return <PageSectionRenderer sections={sections} ctx={ctx} />;
}
