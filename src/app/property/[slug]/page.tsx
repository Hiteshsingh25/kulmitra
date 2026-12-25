import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  Calendar,
  Check,
  MapPin,
  Maximize2,
  Sofa,
  Tag,
} from "lucide-react";
import { fetchPublicPropertyBySlug } from "@/lib/api-client";
import {
  formatArea,
  formatDateLabel,
  formatIndianCurrency,
  formatPublicPropertyPrice,
  FURNISHING_LABELS,
  PURPOSE_LABELS,
} from "@/lib/formatters";
import { PropertyGallery } from "@/components/property/PropertyGallery";
import { EnquiryPanel } from "@/components/property/EnquiryPanel";
import { PropertyGrid } from "@/components/property/PropertyGrid";

export const dynamic = "force-dynamic";

interface PropertyDetailsPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PropertyDetailsPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { property } = await fetchPublicPropertyBySlug(slug);
    const location = [property.location.locality, property.location.city]
      .filter(Boolean)
      .join(", ");
    return {
      title: `${property.title} — ${location}`,
      description: property.description,
      openGraph: {
        title: `${property.title} | KulMitra`,
        description: property.description,
        images: property.images[0]?.url ? [property.images[0].url] : undefined,
      },
    };
  } catch {
    return { title: "Property Not Found" };
  }
}

export default async function PropertyDetailsPage({
  params,
}: PropertyDetailsPageProps) {
  const { slug } = await params;

  let data;
  try {
    data = await fetchPublicPropertyBySlug(slug);
  } catch {
    notFound();
  }

  const { property, similar } = data;
  const locationParts = [
    property.location.locality,
    property.location.city,
    property.location.state,
  ].filter(Boolean);
  const fullLocation = locationParts.join(", ");
  const priceDisplay = formatPublicPropertyPrice(property);
  const areaDisplay = formatArea(property.areaValue, property.areaUnit);
  const availableLabel = formatDateLabel(property.availableFrom);
  const publishedLabel = formatDateLabel(property.publishedAt);
  const backHref = property.purpose === "rent" ? "/rent" : "/buy";
  const backLabel =
    property.purpose === "rent"
      ? "Back to For Rent listings"
      : "Back to For Buy listings";

  const keyFacts: {
    label: string;
    value: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      label: "Property Type",
      value: property.propertyTypeLabel,
      icon: Building2,
    },
    {
      label: "Listing Source",
      value: property.sourceLabel,
      icon: Tag,
    },
  ];

  if (areaDisplay) {
    keyFacts.push({
      label: "Area",
      value: areaDisplay,
      icon: Maximize2,
    });
  }
  if (typeof property.bedrooms === "number") {
    keyFacts.push({
      label: "Bedrooms",
      value: `${property.bedrooms}`,
      icon: BedDouble,
    });
  }
  if (typeof property.bathrooms === "number") {
    keyFacts.push({
      label: "Bathrooms",
      value: `${property.bathrooms}`,
      icon: Bath,
    });
  }
  if (property.furnishing) {
    keyFacts.push({
      label: "Furnishing",
      value: FURNISHING_LABELS[property.furnishing],
      icon: Sofa,
    });
  }
  if (availableLabel) {
    keyFacts.push({
      label: "Availability",
      value: availableLabel,
      icon: Calendar,
    });
  }

  return (
    <div className="bg-stone-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 text-sm font-medium text-stone-700 transition-colors hover:text-forest-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>

          {publishedLabel && (
            <span className="text-xs text-stone-500">
              Published {publishedLabel}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-8 lg:col-span-8">
            <PropertyGallery
              imageUrls={property.images.map((i) => i.url)}
              title={property.title}
              location={fullLocation}
            />

            <div className="rounded-md border border-stone-200 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-forest-700 px-2.5 py-1 text-xs font-medium text-stone-50">
                  {PURPOSE_LABELS[property.purpose]}
                </span>
                <span className="rounded border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-700">
                  {property.sourceLabel}
                </span>
              </div>

              <div className="mt-4 flex flex-col justify-between gap-4 border-b border-stone-100 pb-6 sm:flex-row sm:items-start">
                <div>
                  <h1 className="font-serif text-3xl font-semibold leading-tight text-stone-900 sm:text-4xl">
                    {property.title}
                  </h1>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-stone-600">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-stone-400"
                      aria-hidden="true"
                    />
                    <span>
                      {property.location.addressLine
                        ? `${property.location.addressLine}, ${fullLocation}`
                        : fullLocation}
                    </span>
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                    {property.purpose === "rent" ? "Monthly Rent" : "Sale Price"}
                  </p>
                  <p className="mt-1 font-sans text-2xl font-semibold text-stone-900 tabular-nums sm:text-3xl">
                    {priceDisplay}
                  </p>
                  {property.purpose === "rent" &&
                    typeof property.securityDeposit === "number" && (
                      <p className="mt-1 text-xs text-stone-500 tabular-nums">
                        Security Deposit:{" "}
                        {formatIndianCurrency(property.securityDeposit)}
                      </p>
                    )}
                </div>
              </div>

              <div className="mt-6">
                <h2 className="font-serif text-2xl font-semibold text-stone-900">
                  Property Overview
                </h2>
                <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {keyFacts.map((fact) => {
                    const Icon = fact.icon;
                    return (
                      <div
                        key={fact.label}
                        className="rounded border border-stone-200 bg-stone-50/70 p-3.5"
                      >
                        <dt className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                          <Icon
                            className="h-3.5 w-3.5 text-stone-400"
                            aria-hidden="true"
                          />
                          <span>{fact.label}</span>
                        </dt>
                        <dd className="mt-1.5 text-sm font-semibold text-stone-900 tabular-nums">
                          {fact.value}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>

              <div className="mt-8 border-t border-stone-100 pt-6">
                <h2 className="font-serif text-2xl font-semibold text-stone-900">
                  Description
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-stone-700 sm:text-base">
                  {property.description}
                </p>
              </div>

              {property.amenities.length > 0 && (
                <div className="mt-8 border-t border-stone-100 pt-6">
                  <h2 className="font-serif text-2xl font-semibold text-stone-900">
                    Amenities &amp; Features
                  </h2>
                  <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {property.amenities.map((amenity) => (
                      <li
                        key={amenity}
                        className="flex items-center gap-2.5 text-sm text-stone-700"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest-50 text-forest-700">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span>{amenity}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <EnquiryPanel
                propertyId={property.id}
                propertySlug={property.slug}
                sourceLabel={property.sourceLabel}
              />
            </div>
          </div>
        </div>

        {similar.length > 0 && (
          <section
            aria-labelledby="related-properties-heading"
            className="mt-16 border-t border-stone-200 pt-12"
          >
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
                  Continue Exploring
                </p>
                <h2
                  id="related-properties-heading"
                  className="mt-1.5 font-serif text-3xl font-semibold text-stone-900"
                >
                  Similar{" "}
                  {property.purpose === "rent"
                    ? "rental properties"
                    : "properties for sale"}
                </h2>
              </div>
              <Link
                href={backHref}
                className="text-sm font-medium text-forest-700 underline-offset-4 hover:underline"
              >
                View all
              </Link>
            </div>
            <PropertyGrid properties={similar} />
          </section>
        )}
      </div>
    </div>
  );
}
