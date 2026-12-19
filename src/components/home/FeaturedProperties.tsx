import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicProperty } from "@/types/marketplace";
import { PropertyGrid } from "@/components/property/PropertyGrid";

interface FeaturedPropertiesProps {
  eyebrow?: string;
  heading: string;
  properties: PublicProperty[];
  emptyTitle: string;
  emptyDescription: string;
  showListCta?: boolean;
}

export function FeaturedProperties({
  eyebrow = "Featured Selection",
  heading,
  properties,
  emptyTitle,
  emptyDescription,
  showListCta = false,
}: FeaturedPropertiesProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
            {eyebrow}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-stone-900 sm:text-4xl">
            {heading}
          </h2>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/buy"
            className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-900 hover:bg-stone-100"
          >
            <span>For Buy</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/rent"
            className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-900 hover:bg-stone-100"
          >
            <span>For Rent</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <PropertyGrid
        properties={properties}
        emptyTitle={emptyTitle}
        emptyDescription={emptyDescription}
        showListCta={showListCta}
      />
    </section>
  );
}
