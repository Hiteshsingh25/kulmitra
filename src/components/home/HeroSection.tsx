import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { CategoryItem, CityItem } from "@/types/marketplace";
import { PropertySearch } from "./PropertySearch";

interface HeroSectionProps {
  cities: CityItem[];
  categories: CategoryItem[];
  content?: {
    eyebrow?: string;
    headline?: string;
    subtitle?: string;
    primaryCtaLabel?: string;
    secondaryCtaLabel?: string;
  };
}

export function HeroSection({
  cities,
  categories,
  content,
}: HeroSectionProps) {
  const eyebrow = content?.eyebrow || "FIND A PLACE TO CALL YOUR OWN";
  const headline = content?.headline || "The right property. The right move.";
  const subtitle =
    content?.subtitle ||
    "Explore thoughtfully selected properties for buying and renting, with guidance from the KulMitra team.";
  const primaryCtaLabel = content?.primaryCtaLabel || "Explore Properties";
  const secondaryCtaLabel = content?.secondaryCtaLabel || "Talk to Our Team";

  return (
    <section className="border-b border-stone-200 bg-stone-50">
      <div className="mx-auto max-w-7xl px-4 pt-10 pb-14 sm:px-6 lg:px-8 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta-600">
              {eyebrow}
            </p>
            <h1 className="mt-4 font-serif text-4xl font-semibold leading-[1.08] text-stone-900 sm:text-5xl lg:text-[3.5rem]">
              {headline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
              {subtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                href="/buy"
                className="inline-flex items-center gap-2 rounded bg-forest-700 px-6 py-3 text-sm font-medium text-stone-50 transition-colors hover:bg-forest-800"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center rounded border border-stone-300 bg-white px-6 py-3 text-sm font-medium text-stone-900 transition-colors hover:bg-stone-100"
              >
                {secondaryCtaLabel}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-md border border-stone-200 bg-stone-100">
              <Image
                src="/images/hero-villa.jpg"
                alt="Contemporary residential villa with cantilevered terraces and outdoor courtyard"
                width={1400}
                height={933}
                priority
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="mt-8 lg:mt-10">
          <PropertySearch cities={cities} categories={categories} />
        </div>
      </div>
    </section>
  );
}
