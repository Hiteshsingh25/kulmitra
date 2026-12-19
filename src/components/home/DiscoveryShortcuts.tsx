import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export function DiscoveryShortcuts() {
  return (
    <section
      aria-labelledby="discovery-shortcuts-heading"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
            Start Your Search
          </p>
          <h2
            id="discovery-shortcuts-heading"
            className="mt-2 font-serif text-3xl font-semibold text-stone-900 sm:text-4xl"
          >
            Choose how you want to move
          </h2>
        </div>
        <p className="max-w-md text-sm text-stone-600">
          Whether you are looking to purchase from a builder, broker, or owner,
          or rent a home ready to move in, begin with the right path.
        </p>
      </div>

      {/* Asymmetric Editorial Layout — distinct from a uniform card grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Buy a Property */}
        <Link
          href="/buy"
          className="group relative flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white transition-shadow hover:shadow-md lg:col-span-6"
        >
          <div className="aspect-[16/9] w-full overflow-hidden bg-stone-100">
            <Image
              src="/images/house-1.jpg"
              alt="Modern residential villa exterior available for purchase"
              width={900}
              height={506}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
          <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.15em] text-terracotta-600">
                Purchase
              </span>
              <h3 className="mt-1.5 font-serif text-2xl font-semibold text-stone-900">
                Buy a Property
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Browse residential plots, villas, flats, and independent houses
                listed by builders, brokers, and direct owners.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-forest-700 group-hover:gap-3 transition-all">
              <span>Browse properties for sale</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </Link>

        {/* Rent a Property */}
        <Link
          href="/rent"
          className="group relative flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white transition-shadow hover:shadow-md lg:col-span-6"
        >
          <div className="aspect-[16/9] w-full overflow-hidden bg-stone-100">
            <Image
              src="/images/living-1.jpg"
              alt="Sunlit furnished apartment living space available for rent"
              width={900}
              height={506}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
          <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.15em] text-terracotta-600">
                Lease
              </span>
              <h3 className="mt-1.5 font-serif text-2xl font-semibold text-stone-900">
                Rent a Property
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Find apartments, independent houses, and villas for rent from
                owners and brokers with transparent lease details.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-forest-700 group-hover:gap-3 transition-all">
              <span>Browse rental listings</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </Link>

        {/* Explore All Properties Horizontal Feature Strip */}
        <div className="overflow-hidden rounded-md border border-stone-200 bg-stone-100 lg:col-span-12">
          <div className="grid grid-cols-1 items-center md:grid-cols-12">
            <div className="p-6 sm:p-8 md:col-span-7 lg:p-10">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
                Full Catalogue &amp; Categories
              </p>
              <h3 className="mt-2 font-serif text-2xl font-semibold text-stone-900 sm:text-3xl">
                Explore All Properties
              </h3>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-stone-600">
                Compare residential categories side by side—from open plots and
                gated villas to urban apartments and standalone family homes—or
                speak with KulMitra for tailored shortlists.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 rounded bg-stone-900 px-5 py-2.5 text-sm font-medium text-stone-50 transition-colors hover:bg-stone-800"
                >
                  <span>Explore categories &amp; services</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/buy"
                  className="inline-flex items-center rounded border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-900 transition-colors hover:bg-stone-50"
                >
                  View all sale listings
                </Link>
              </div>
            </div>
            <div className="h-56 overflow-hidden md:col-span-5 md:h-full">
              <Image
                src="/images/arch-1.jpg"
                alt="Architectural residential building facade"
                width={800}
                height={533}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
