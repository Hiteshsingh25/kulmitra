import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Clock,
  Compass,
  FileText,
  Handshake,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import {
  CategoryItem,
  CityItem,
  PublicProperty,
  ServiceItem,
  WebsiteSection,
  WebsiteSettingsDoc,
} from "@/types/marketplace";
import { HeroRenderer } from "./HeroRenderer";
import { PropertySearch } from "@/components/home/PropertySearch";
import { FeaturedProperties } from "@/components/home/FeaturedProperties";
import { PropertyCard } from "@/components/property/PropertyCard";
import { PropertyCatalogClient } from "@/components/property/PropertyCatalogClient";
import { ContactForm } from "@/components/forms/ContactForm";

export interface PageRenderContext {
  cities?: CityItem[];
  categories?: CategoryItem[];
  featuredProperties?: PublicProperty[];
  latestProperties?: PublicProperty[];
  services?: ServiceItem[];
  categorySamples?: Record<string, PublicProperty[]>;
  settings?: WebsiteSettingsDoc | null;
  liveStats?: {
    publishedProperties: number;
    activeCategories: number;
    activeCities: number;
  };
  catalogInitial?: {
    q?: string;
    cityId?: string;
    category?: string;
  };
  isPreview?: boolean;
}

const SPACING_MAP = {
  compact: "py-10 lg:py-12",
  normal: "py-14 lg:py-18",
  spacious: "py-16 lg:py-24",
};

const ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  Layers,
  Compass,
  Handshake,
  FileText,
  Building2,
};

export function PageSectionRenderer({
  sections,
  ctx,
}: {
  sections: WebsiteSection[];
  ctx: PageRenderContext;
}) {
  const ordered = sections
    .filter((s) => s.enabled)
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const searchSection = ordered.find((s) => s.type === "property-search");
  const categories = ctx.categories || [];
  const cities = ctx.cities || [];
  const services = ctx.services || [];

  return (
    <>
      {ordered.map((section) => {
        const c = (section.content || {}) as Record<string, unknown>;
        const style = section.style || {};
        const spacing = SPACING_MAP[section.spacing || "normal"] || SPACING_MAP.normal;
        const alignClass =
          section.alignment === "center"
            ? "text-center mx-auto"
            : section.alignment === "right"
              ? "text-right ml-auto"
              : "text-left";
        const sectionStyle: React.CSSProperties = {
          backgroundColor: style.backgroundColor || undefined,
          color: style.textColor || undefined,
        };

        switch (section.type) {
          case "hero":
            return (
              <HeroRenderer
                key={section.id}
                section={section}
                cities={cities}
                categories={categories}
                searchSectionEnabled={Boolean(searchSection?.enabled)}
                isPreview={ctx.isPreview}
              />
            );

          case "property-search":
            // Already embedded below Hero when hero is enabled; render standalone if hero is disabled
            if (ordered.some((s) => s.type === "hero")) {
              return null;
            }
            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`border-b border-stone-200 ${spacing}`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <PropertySearch cities={cities} categories={categories} />
                </div>
              </section>
            );

          case "discovery-shortcuts":
            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${spacing}`}
              >
                <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    {Boolean(c.eyebrow) && (
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
                        {String(c.eyebrow)}
                      </p>
                    )}
                    <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
                      {String(c.heading || "Choose how you want to move")}
                    </h2>
                  </div>
                  {Boolean(c.description) && (
                    <p className="max-w-md text-sm opacity-80">
                      {String(c.description)}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <Link
                    href="/buy"
                    className="group relative flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white text-stone-900 transition-shadow hover:shadow-md lg:col-span-6"
                  >
                    <div className="aspect-[16/9] w-full overflow-hidden bg-stone-100">
                      <Image
                        src={String(c.buyImageUrl || "/images/house-1.jpg")}
                        alt={String(c.buyImageAlt || "Buy a property")}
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
                          {String(c.buyTitle || "Buy a Property")}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-stone-600">
                          {String(
                            c.buyDescription ||
                              "Browse residential plots, villas, flats, and independent houses."
                          )}
                        </p>
                      </div>
                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-forest-700">
                        <span>Browse properties for sale</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>

                  <Link
                    href="/rent"
                    className="group relative flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white text-stone-900 transition-shadow hover:shadow-md lg:col-span-6"
                  >
                    <div className="aspect-[16/9] w-full overflow-hidden bg-stone-100">
                      <Image
                        src={String(c.rentImageUrl || "/images/living-1.jpg")}
                        alt={String(c.rentImageAlt || "Rent a property")}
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
                          {String(c.rentTitle || "Rent a Property")}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-stone-600">
                          {String(
                            c.rentDescription ||
                              "Find apartments, independent houses, and villas for rent."
                          )}
                        </p>
                      </div>
                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-forest-700">
                        <span>Browse rental listings</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>

                  <div className="overflow-hidden rounded-md border border-stone-200 bg-stone-100 text-stone-900 lg:col-span-12">
                    <div className="grid grid-cols-1 items-center md:grid-cols-12">
                      <div className="p-6 sm:p-8 md:col-span-7 lg:p-10">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
                          Full Catalogue &amp; Categories
                        </p>
                        <h3 className="mt-2 font-serif text-2xl font-semibold text-stone-900 sm:text-3xl">
                          {String(c.exploreTitle || "Explore All Properties")}
                        </h3>
                        <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-stone-600">
                          {String(
                            c.exploreDescription ||
                              "Compare residential categories side by side or speak with KulMitra."
                          )}
                        </p>
                        <div className="mt-6 flex flex-wrap gap-3">
                          <Link
                            href="/services"
                            className="inline-flex items-center gap-2 rounded bg-stone-900 px-5 py-2.5 text-sm font-medium text-stone-50 hover:bg-stone-800"
                          >
                            <span>Explore categories &amp; services</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                          <Link
                            href="/buy"
                            className="inline-flex items-center rounded border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-900 hover:bg-stone-50"
                          >
                            View all sale listings
                          </Link>
                        </div>
                      </div>
                      <div className="h-56 overflow-hidden md:col-span-5 md:h-full">
                        <Image
                          src={String(c.exploreImageUrl || "/images/arch-1.jpg")}
                          alt={String(
                            c.exploreImageAlt ||
                              "Architectural residential building facade"
                          )}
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

          case "property-categories":
            if (section.variant === "detailed") {
              return (
                <section
                  key={section.id}
                  style={sectionStyle}
                  className={spacing}
                >
                  <div className="mx-auto max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
                    {categories.length === 0 ? (
                      <div className="rounded-md border border-stone-200 bg-white p-10 text-center text-stone-600">
                        No active property categories configured yet.
                      </div>
                    ) : (
                      categories.map((cat) => {
                        const samples = ctx.categorySamples?.[cat._id] || [];
                        return (
                          <div
                            key={cat._id}
                            className="border-b border-stone-200 pb-12 last:border-b-0 last:pb-0"
                          >
                            <div className="grid grid-cols-1 items-center gap-8 rounded-md border border-stone-200 bg-white p-6 sm:p-8 lg:grid-cols-12">
                              <div className="overflow-hidden rounded border border-stone-200 bg-stone-100 lg:col-span-5">
                                {cat.imageUrl ? (
                                  <Image
                                    src={cat.imageUrl}
                                    alt={cat.name}
                                    width={800}
                                    height={520}
                                    className="aspect-[16/10] w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex aspect-[16/10] items-center justify-center text-stone-400">
                                    <Building2 className="h-10 w-10" aria-hidden="true" />
                                  </div>
                                )}
                              </div>
                              <div className="lg:col-span-7">
                                <h2 className="font-serif text-2xl font-semibold text-stone-900 sm:text-3xl">
                                  {cat.name}
                                </h2>
                                <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base">
                                  {cat.description ||
                                    `Explore published ${cat.name.toLowerCase()} listings on KulMitra.`}
                                </p>
                                <div className="mt-6 flex flex-wrap gap-3">
                                  <Link
                                    href={`/buy?category=${cat.slug}`}
                                    className="inline-flex items-center gap-2 rounded bg-forest-700 px-5 py-2.5 text-sm font-medium text-stone-50 hover:bg-forest-800"
                                  >
                                    <span>Explore {cat.name}</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                  </Link>
                                  {cat.slug !== "plot" && (
                                    <Link
                                      href={`/rent?category=${cat.slug}`}
                                      className="inline-flex items-center rounded border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100"
                                    >
                                      View rental options
                                    </Link>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="mt-8">
                              {samples.length > 0 ? (
                                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                                  {samples.map((prop) => (
                                    <PropertyCard key={prop.id} property={prop} />
                                  ))}
                                </div>
                              ) : (
                                <div className="flex flex-col items-start justify-between gap-4 rounded-md border border-dashed border-stone-300 bg-stone-100/60 p-6 sm:flex-row sm:items-center">
                                  <div>
                                    <h3 className="text-sm font-semibold text-stone-900">
                                      No published {cat.name.toLowerCase()} listings yet
                                    </h3>
                                    <p className="mt-1 text-xs text-stone-600">
                                      Share your requirement with our team or submit
                                      a listing.
                                    </p>
                                  </div>
                                  <Link
                                    href="/contact"
                                    className="rounded border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-900 hover:bg-stone-50"
                                  >
                                    Share Requirement
                                  </Link>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            }

            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`border-y border-stone-200 ${spacing}`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                      {Boolean(c.eyebrow) && (
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
                          {String(c.eyebrow)}
                        </p>
                      )}
                      <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
                        {String(c.heading || "Explore by property type")}
                      </h2>
                    </div>
                    {Boolean(c.ctaLabel) && (
                      <Link
                        href={String(c.ctaHref || "/services")}
                        className="text-sm font-medium text-forest-700 underline-offset-4 hover:underline"
                      >
                        {String(c.ctaLabel)}
                      </Link>
                    )}
                  </div>

                  {categories.length === 0 ? (
                    <p className="mt-6 text-sm text-stone-500">
                      No active property categories configured.
                    </p>
                  ) : (
                    <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
                      {categories.slice(0, 5).map((cat) => (
                        <Link
                          key={cat._id}
                          href={`/buy?category=${cat.slug}`}
                          className="group flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white text-stone-900 transition-shadow hover:shadow-md"
                        >
                          <div className="aspect-[4/3] w-full overflow-hidden bg-stone-200">
                            {cat.imageUrl ? (
                              <Image
                                src={cat.imageUrl}
                                alt={cat.name}
                                width={600}
                                height={450}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-stone-400">
                                <Building2 className="h-8 w-8" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                          <div className="flex flex-1 flex-col justify-between p-4">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-serif text-xl font-semibold text-stone-900 group-hover:text-forest-700">
                                {cat.name}
                              </h3>
                              <ArrowUpRight
                                className="mt-1 h-4 w-4 shrink-0 text-stone-400 group-hover:text-forest-700"
                                aria-hidden="true"
                              />
                            </div>
                            {cat.description && (
                              <p className="mt-1 text-xs leading-relaxed text-stone-600">
                                {cat.description}
                              </p>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );

          case "featured-properties":
            return (
              <div key={section.id} style={sectionStyle}>
                <FeaturedProperties
                  eyebrow={String(c.eyebrow || "Featured Selection")}
                  heading={String(c.heading || "Featured properties on KulMitra")}
                  properties={ctx.featuredProperties || []}
                  emptyTitle={String(
                    c.emptyTitle || "No featured properties selected yet"
                  )}
                  emptyDescription={String(
                    c.emptyDescription ||
                      "Featured KulMitra and approved marketplace listings will appear here once selected."
                  )}
                  showListCta
                />
              </div>
            );

          case "latest-properties":
            return (
              <div
                key={section.id}
                style={sectionStyle}
                className="border-t border-stone-200"
              >
                <FeaturedProperties
                  eyebrow={String(c.eyebrow || "Latest Published")}
                  heading={String(c.heading || "Recently published listings")}
                  properties={ctx.latestProperties || []}
                  emptyTitle={String(
                    c.emptyTitle || "No published properties available yet"
                  )}
                  emptyDescription={String(
                    c.emptyDescription ||
                      "Have a property to sell or rent? Register with your mobile number to submit your listing."
                  )}
                  showListCta
                />
              </div>
            );

          case "services-showcase":
            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`border-t border-stone-200 ${spacing}`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className={`max-w-2xl ${alignClass}`}>
                    {Boolean(c.eyebrow) && (
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
                        {String(c.eyebrow)}
                      </p>
                    )}
                    <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
                      {String(c.heading || "Services offered by KulMitra")}
                    </h2>
                    {Boolean(c.description) && (
                      <p className="mt-3 text-sm opacity-80 sm:text-base">
                        {String(c.description)}
                      </p>
                    )}
                  </div>

                  {services.length === 0 ? (
                    <div className="mt-8 rounded-md border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-600">
                      No active KulMitra services are published yet. Contact our
                      team directly for property assistance.
                    </div>
                  ) : (
                    <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                      {services.map((srv) => (
                        <article
                          key={srv._id}
                          className="flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white text-stone-900"
                        >
                          {srv.imageUrl && (
                            <div className="aspect-[16/10] w-full overflow-hidden bg-stone-100">
                              <Image
                                src={srv.imageUrl}
                                alt={srv.title}
                                width={700}
                                height={438}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          )}
                          <div className="flex flex-1 flex-col p-6">
                            <h3 className="font-serif text-2xl font-semibold text-stone-900">
                              {srv.title}
                            </h3>
                            <p className="mt-2 flex-1 text-sm leading-relaxed text-stone-600">
                              {srv.description}
                            </p>
                            {srv.ctaLabel && (
                              <Link
                                href={srv.ctaHref || "/contact"}
                                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline"
                              >
                                <span>{srv.ctaLabel}</span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                              </Link>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );

          case "promo-banner":
            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`border-y border-stone-200 ${spacing}`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                    <div className={`max-w-2xl ${alignClass}`}>
                      {Boolean(c.eyebrow) && (
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-80">
                          {String(c.eyebrow)}
                        </p>
                      )}
                      <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
                        {String(c.heading || "List your property with KulMitra")}
                      </h2>
                      {Boolean(c.description) && (
                        <p className="mt-2 text-sm opacity-90 sm:text-base">
                          {String(c.description)}
                        </p>
                      )}
                    </div>
                    {Boolean(c.ctaLabel) && (
                      <Link
                        href={String(c.ctaHref || "/dashboard/properties/new")}
                        className="inline-flex shrink-0 items-center gap-2 rounded bg-stone-50 px-6 py-3 text-sm font-semibold text-stone-900 hover:bg-stone-200"
                      >
                        <span>{String(c.ctaLabel)}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </section>
            );

          case "why-kulmitr": {
            const items = Array.isArray(c.items)
              ? (c.items as { title: string; description: string; icon?: string }[])
              : [];
            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`border-t border-stone-200 ${spacing}`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
                    <div className="lg:col-span-4">
                      {Boolean(c.eyebrow) && (
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
                          {String(c.eyebrow)}
                        </p>
                      )}
                      <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight sm:text-4xl">
                        {String(
                          c.heading ||
                            "A straightforward approach to real estate discovery"
                        )}
                      </h2>
                      {Boolean(c.description) && (
                        <p className="mt-4 text-sm leading-relaxed opacity-80">
                          {String(c.description)}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-8">
                      {items.map((pillar) => {
                        const Icon = ICON_MAP[pillar.icon || "Layers"] || Layers;
                        return (
                          <div
                            key={pillar.title}
                            className="rounded-md border border-stone-200 bg-stone-50/70 p-6 text-stone-900"
                          >
                            <div className="flex h-10 w-10 items-center justify-center rounded border border-stone-200 bg-white text-forest-700">
                              <Icon className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <h3 className="mt-4 font-serif text-xl font-semibold">
                              {pillar.title}
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-stone-600">
                              {pillar.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          case "how-it-works": {
            const steps = Array.isArray(c.items)
              ? (c.items as { step: string; title: string; description: string }[])
              : [];
            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`border-t border-stone-200 ${spacing}`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="max-w-2xl">
                    {Boolean(c.eyebrow) && (
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
                        {String(c.eyebrow)}
                      </p>
                    )}
                    <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
                      {String(
                        c.heading || "From shortlist to site visit in three steps"
                      )}
                    </h2>
                  </div>

                  <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
                    {steps.map((item) => (
                      <div
                        key={item.step + item.title}
                        className="rounded-md border border-stone-200 bg-white p-6 text-stone-900 sm:p-7"
                      >
                        <span className="font-serif text-3xl font-semibold text-terracotta-600 tabular-nums">
                          {item.step}
                        </span>
                        <h3 className="mt-3 font-serif text-2xl font-semibold">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-stone-600">
                          {item.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "statistics": {
            const stats = ctx.liveStats || {
              publishedProperties: 0,
              activeCategories: categories.length,
              activeCities: cities.length,
            };
            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`border-t border-stone-200 ${spacing}`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className={`max-w-2xl ${alignClass}`}>
                    {Boolean(c.eyebrow) && (
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
                        {String(c.eyebrow)}
                      </p>
                    )}
                    <h2 className="mt-2 font-serif text-3xl font-semibold">
                      {String(c.heading || "Platform Overview")}
                    </h2>
                  </div>
                  <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
                    <div className="rounded-md border border-stone-200 bg-white p-6 text-stone-900">
                      <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                        Published Properties
                      </p>
                      <p className="mt-2 font-serif text-4xl font-semibold tabular-nums">
                        {stats.publishedProperties}
                      </p>
                    </div>
                    <div className="rounded-md border border-stone-200 bg-white p-6 text-stone-900">
                      <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                        Active Categories
                      </p>
                      <p className="mt-2 font-serif text-4xl font-semibold tabular-nums">
                        {stats.activeCategories}
                      </p>
                    </div>
                    <div className="rounded-md border border-stone-200 bg-white p-6 text-stone-900">
                      <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                        Covered Cities
                      </p>
                      <p className="mt-2 font-serif text-4xl font-semibold tabular-nums">
                        {stats.activeCities}
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          case "contact-cta":
            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`border-t border-stone-200 ${spacing}`}
              >
                <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
                  <div className="max-w-2xl">
                    <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
                      {String(c.heading || "Looking for the right property?")}
                    </h2>
                    {Boolean(c.description) && (
                      <p className="mt-3 text-base leading-relaxed opacity-90">
                        {String(c.description)}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {Boolean(c.ctaLabel) && (
                      <Link
                        href={String(c.ctaHref || "/contact")}
                        className="inline-flex items-center gap-2 rounded bg-forest-700 px-6 py-3.5 text-sm font-semibold text-stone-50 hover:bg-forest-800"
                      >
                        <span>{String(c.ctaLabel)}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                    {Boolean(c.secondaryCtaLabel) && (
                      <Link
                        href={String(c.secondaryCtaHref || "/contact")}
                        className="inline-flex items-center rounded border border-stone-300 bg-white px-5 py-3.5 text-sm font-medium text-stone-900 hover:bg-stone-100"
                      >
                        {String(c.secondaryCtaLabel)}
                      </Link>
                    )}
                  </div>
                </div>
              </section>
            );

          case "page-header":
            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`border-b border-stone-200 ${spacing}`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                    <div className={`max-w-2xl ${alignClass}`}>
                      {Boolean(c.eyebrow) && (
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
                          {String(c.eyebrow)}
                        </p>
                      )}
                      <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl lg:text-5xl">
                        {String(c.heading || "")}
                      </h1>
                      {Boolean(c.description) && (
                        <p className="mt-3 text-base leading-relaxed opacity-80">
                          {String(c.description)}
                        </p>
                      )}
                    </div>
                    {Boolean(c.secondaryCtaLabel) && (
                      <Link
                        href={String(c.secondaryCtaHref || "/")}
                        className="inline-flex shrink-0 items-center rounded border border-stone-300 bg-stone-50 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100"
                      >
                        {String(c.secondaryCtaLabel)}
                      </Link>
                    )}
                  </div>
                </div>
              </section>
            );

          case "catalog-grid":
            return (
              <section key={section.id} style={sectionStyle} className={spacing}>
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <PropertyCatalogClient
                    purpose={c.purpose === "rent" ? "rent" : "sell"}
                    initialQuery={ctx.catalogInitial?.q || ""}
                    initialCityId={ctx.catalogInitial?.cityId || "all"}
                    initialCategorySlugOrId={ctx.catalogInitial?.category || "all"}
                  />
                </div>
              </section>
            );

          case "about-story":
            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`border-b border-stone-200 ${spacing}`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                    <div className="lg:col-span-6">
                      {Boolean(c.eyebrow) && (
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
                          {String(c.eyebrow)}
                        </p>
                      )}
                      <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">
                        {String(c.heading || "About KulMitra")}
                      </h1>
                      {Boolean(c.intro) && (
                        <p className="mt-4 text-base leading-relaxed opacity-85">
                          {String(c.intro)}
                        </p>
                      )}
                      {Boolean(c.details) && (
                        <p className="mt-3 text-base leading-relaxed opacity-85">
                          {String(c.details)}
                        </p>
                      )}
                    </div>
                    <div className="lg:col-span-6">
                      <div className="overflow-hidden rounded-md border border-stone-200 bg-stone-100">
                        <Image
                          src={String(c.imageUrl || "/images/villa-3.jpg")}
                          alt={String(c.imageAlt || "KulMitra architecture")}
                          width={1200}
                          height={800}
                          className="aspect-[16/10] w-full object-cover"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );

          case "about-principles": {
            const principles = Array.isArray(c.items)
              ? (c.items as { title: string; description: string }[])
              : [];
            return (
              <section key={section.id} style={sectionStyle} className={spacing}>
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="max-w-2xl">
                    <h2 className="font-serif text-3xl font-semibold">
                      {String(c.heading || "How we approach real estate")}
                    </h2>
                    {Boolean(c.description) && (
                      <p className="mt-3 text-sm leading-relaxed opacity-80 sm:text-base">
                        {String(c.description)}
                      </p>
                    )}
                  </div>
                  <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
                    {principles.map((item) => (
                      <div
                        key={item.title}
                        className="rounded-md border border-stone-200 bg-white p-6 text-stone-900"
                      >
                        <h3 className="font-serif text-2xl font-semibold">
                          {item.title}
                        </h3>
                        <p className="mt-3 text-sm leading-relaxed text-stone-600">
                          {item.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "contact-section": {
            const contact = ctx.settings?.contact;
            return (
              <section key={section.id} style={sectionStyle} className={spacing}>
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                    <div className="lg:col-span-8">
                      <ContactForm />
                    </div>
                    <aside className="space-y-6 lg:col-span-4">
                      <div className="rounded-md border border-stone-200 bg-white p-6 text-stone-900">
                        <h2 className="font-serif text-2xl font-semibold">
                          {String(c.directHeading || "Direct Contact")}
                        </h2>
                        {contact?.businessName && (
                          <p className="mt-1 text-xs font-medium text-stone-500">
                            {contact.businessName}
                          </p>
                        )}
                        <dl className="mt-6 space-y-4 text-sm">
                          {contact?.primaryPhone && (
                            <div className="flex items-start gap-3">
                              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                              <div>
                                <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">
                                  Phone
                                </dt>
                                <dd className="mt-0.5 font-medium tabular-nums">
                                  {contact.primaryPhone}
                                  {contact.alternatePhone
                                    ? ` / ${contact.alternatePhone}`
                                    : ""}
                                </dd>
                              </div>
                            </div>
                          )}
                          {contact?.whatsappNumber && (
                            <div className="flex items-start gap-3">
                              <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                              <div>
                                <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">
                                  WhatsApp
                                </dt>
                                <dd className="mt-0.5 font-medium tabular-nums">
                                  {contact.whatsappNumber}
                                </dd>
                              </div>
                            </div>
                          )}
                          {contact?.email && (
                            <div className="flex items-start gap-3">
                              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                              <div>
                                <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">
                                  Email
                                </dt>
                                <dd className="mt-0.5 font-medium">
                                  {contact.email}
                                </dd>
                              </div>
                            </div>
                          )}
                          {contact?.officeAddress && (
                            <div className="flex items-start gap-3">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                              <div>
                                <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">
                                  Office Address
                                </dt>
                                <dd className="mt-0.5 text-stone-700">
                                  {contact.officeAddress}
                                  {contact.city || contact.state
                                    ? `, ${[contact.city, contact.state]
                                        .filter(Boolean)
                                        .join(", ")}`
                                    : ""}
                                </dd>
                                {contact.googleMapsUrl && (
                                  <a
                                    href={contact.googleMapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-1 inline-block text-xs font-medium text-forest-700 underline"
                                  >
                                    View on Google Maps
                                  </a>
                                )}
                              </div>
                            </div>
                          )}
                          {contact?.businessHours && (
                            <div className="flex items-start gap-3">
                              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                              <div>
                                <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">
                                  Business Hours
                                </dt>
                                <dd className="mt-0.5 text-stone-700">
                                  {contact.businessHours}
                                </dd>
                              </div>
                            </div>
                          )}
                        </dl>
                      </div>
                    </aside>
                  </div>
                </div>
              </section>
            );
          }

          default:
            return null;
        }
      })}
    </>
  );
}
