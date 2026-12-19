import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

const CATEGORIES = [
  {
    title: "Plots / Land",
    subtitle: "Residential plots & open land parcels",
    href: "/buy?category=plot",
    image: "/images/plot-2.jpg",
    alt: "Open green residential land parcel with sunlit trees",
  },
  {
    title: "Villas",
    subtitle: "Independent & gated community villas",
    href: "/buy?category=villa",
    image: "/images/villa-4.jpg",
    alt: "Spacious contemporary villa exterior with landscaped lawn",
  },
  {
    title: "Flats / Apartments",
    subtitle: "Modern urban apartments for sale & rent",
    href: "/buy?category=flat",
    image: "/images/apartment-2.jpg",
    alt: "Modern residential apartment facade with glass balconies",
  },
  {
    title: "Independent Houses",
    subtitle: "Standalone homes with private space",
    href: "/buy?category=independent-house",
    image: "/images/house-2.jpg",
    alt: "Two-storey independent residential house exterior",
  },
  {
    title: "Residential Properties",
    subtitle: "Builder floors, studios & family residences",
    href: "/buy?category=residential",
    image: "/images/house-3.jpg",
    alt: "Warm evening residential property exterior surrounded by greenery",
  },
];

export function PropertyCategorySection() {
  return (
    <section
      aria-labelledby="categories-heading"
      className="border-y border-stone-200 bg-stone-100/70 py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
              Property Categories
            </p>
            <h2
              id="categories-heading"
              className="mt-2 font-serif text-3xl font-semibold text-stone-900 sm:text-4xl"
            >
              Explore by property type
            </h2>
          </div>
          <Link
            href="/services"
            className="text-sm font-medium text-forest-700 underline-offset-4 hover:underline"
          >
            View all services &amp; categories
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {CATEGORIES.map((category) => (
            <Link
              key={category.title}
              href={category.href}
              className="group flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white transition-shadow hover:shadow-md"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-stone-200">
                <Image
                  src={category.image}
                  alt={category.alt}
                  width={600}
                  height={450}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-xl font-semibold text-stone-900 group-hover:text-forest-700 transition-colors">
                      {category.title}
                    </h3>
                    <ArrowUpRight
                      className="mt-1 h-4 w-4 shrink-0 text-stone-400 group-hover:text-forest-700 transition-colors"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    {category.subtitle}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
