"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  Calendar,
  Car,
  Check,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  Film,
  Layers,
  MapPin,
  Maximize2,
  Phone,
  ShieldCheck,
  Sofa,
  Sparkles,
  Tag,
  UserCheck,
} from "lucide-react";
import {
  formatArea,
  formatDateLabel,
  formatIndianCurrency,
  formatPublicPropertyPrice,
  FURNISHING_LABELS,
  LISTER_ROLE_LABELS,
  PURPOSE_LABELS,
} from "@/lib/formatters";
import {
  PublicProperty,
  SharedListerContact,
  SharedProperty,
} from "@/types/marketplace";
import { PropertyGallery } from "@/components/property/PropertyGallery";
import { EnquiryPanel } from "@/components/property/EnquiryPanel";
import { PropertyGrid } from "@/components/property/PropertyGrid";

interface PropertyDetailViewProps {
  property: PublicProperty | SharedProperty;
  similar?: PublicProperty[];
  backHref: string;
  backLabel: string;
  isShareView?: boolean;
}

function resolveEmbedVideoUrl(rawUrl: string): {
  type: "youtube" | "vimeo" | "video" | "external";
  embedUrl: string;
} {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      if (id) {
        return {
          type: "youtube",
          embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`,
        };
      }
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = u.searchParams.get("v");
      if (v) {
        return {
          type: "youtube",
          embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}`,
        };
      }
      if (u.pathname.startsWith("/shorts/") || u.pathname.startsWith("/embed/")) {
        const id = u.pathname.split("/")[2];
        if (id) {
          return {
            type: "youtube",
            embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`,
          };
        }
      }
    }
    if (host === "vimeo.com") {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      if (id && /^\d+$/.test(id)) {
        return {
          type: "vimeo",
          embedUrl: `https://player.vimeo.com/video/${encodeURIComponent(id)}`,
        };
      }
    }
    if (/\.(mp4|webm)(\?|$)/i.test(u.pathname)) {
      return { type: "video", embedUrl: rawUrl };
    }
    return { type: "external", embedUrl: rawUrl };
  } catch {
    return { type: "external", embedUrl: rawUrl };
  }
}

function CopyCurrentLinkButton() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const href = typeof window !== "undefined" ? window.location.href : "";
    if (!href) return;
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
          <span>Link Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Copy Share Link</span>
        </>
      )}
    </button>
  );
}

export function PropertyDetailView({
  property,
  similar = [],
  backHref,
  backLabel,
  isShareView = false,
}: PropertyDetailViewProps) {
  const sharedProp = isShareView ? (property as SharedProperty) : null;
  const listerContact: SharedListerContact | null =
    sharedProp?.listerContact || null;

  const locationParts = [
    property.location.locality,
    property.location.city,
    property.location.state,
  ].filter(Boolean);
  const fullLocation = locationParts.join(", ");
  const priceDisplay = formatPublicPropertyPrice(property);
  const areaDisplay = formatArea(property.areaValue, property.areaUnit, {
    areaMode: property.areaMode,
    areaValueMin: property.areaValueMin,
    areaValueMax: property.areaValueMax,
  });
  const availableLabel = formatDateLabel(property.availableFrom);
  const publishedLabel = formatDateLabel(property.publishedAt);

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

  if (property.listerRole && property.source === "user") {
    keyFacts.push({
      label: "Posted By",
      value: LISTER_ROLE_LABELS[property.listerRole],
      icon: UserCheck,
    });
  }
  if (property.projectName) {
    keyFacts.push({
      label: "Project / Society",
      value: property.projectName,
      icon: Building2,
    });
  }
  if (property.configuration) {
    keyFacts.push({
      label: "Configuration",
      value: property.configuration,
      icon: Layers,
    });
  }
  if (areaDisplay) {
    keyFacts.push({
      label: property.areaMode === "range" ? "Size Range" : "Area",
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
  if (property.possessionStatus) {
    keyFacts.push({
      label: "Possession",
      value: property.possessionStatus,
      icon: Calendar,
    });
  }
  if (property.facing) {
    keyFacts.push({
      label: "Facing",
      value: property.facing,
      icon: Compass,
    });
  }
  if (property.floorNumber || typeof property.totalFloors === "number") {
    const floorDisplay =
      property.floorNumber && typeof property.totalFloors === "number"
        ? `${property.floorNumber} of ${property.totalFloors}`
        : property.floorNumber
          ? property.floorNumber
          : `${property.totalFloors} floors`;
    keyFacts.push({
      label: "Floor",
      value: floorDisplay,
      icon: Layers,
    });
  }
  if (property.parkingSpaces) {
    keyFacts.push({
      label: "Parking",
      value: property.parkingSpaces,
      icon: Car,
    });
  }
  if (property.propertyAge) {
    keyFacts.push({
      label: "Property Age",
      value: property.propertyAge,
      icon: Calendar,
    });
  }
  if (property.reraId) {
    keyFacts.push({
      label: "RERA ID",
      value: property.reraId,
      icon: ShieldCheck,
    });
  }
  if (availableLabel) {
    keyFacts.push({
      label: "Availability",
      value: availableLabel,
      icon: Calendar,
    });
  }

  const videos = property.videos || [];
  const highlights = property.highlights || [];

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

          <div className="flex flex-wrap items-center gap-3">
            {isShareView && <CopyCurrentLinkButton />}
            {publishedLabel && (
              <span className="text-xs text-stone-500">
                {isShareView ? "Updated" : "Published"} {publishedLabel}
              </span>
            )}
          </div>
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
                {property.listerRole && property.source === "user" && (
                  <span className="rounded border border-terracotta-500/30 bg-terracotta-50 px-2.5 py-1 text-xs font-medium text-terracotta-700">
                    {LISTER_ROLE_LABELS[property.listerRole]}
                  </span>
                )}
                {isShareView && (
                  <span className="rounded border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-900">
                    Shared Property Card
                  </span>
                )}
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
                    {property.purpose === "rent"
                      ? property.priceMode === "range"
                        ? "Monthly Rent Range"
                        : "Monthly Rent"
                      : property.priceMode === "range"
                        ? "Price Range"
                        : "Sale Price"}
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
                {property.brochureUrl && (
                  <div className="mt-4">
                    <a
                      href={property.brochureUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded border border-forest-700 bg-forest-50 px-4 py-2 text-xs font-semibold text-forest-800 hover:bg-forest-100"
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>View Brochure / Floor Plan</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>

              {highlights.length > 0 && (
                <div className="mt-8 border-t border-stone-100 pt-6">
                  <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-stone-900">
                    <Sparkles
                      className="h-5 w-5 text-terracotta-600"
                      aria-hidden="true"
                    />
                    <span>Key Highlights</span>
                  </h2>
                  <ul className="mt-4 space-y-2">
                    {highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-stone-700"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-terracotta-50 text-terracotta-700">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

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

              {videos.length > 0 && (
                <div className="mt-8 border-t border-stone-100 pt-6">
                  <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-stone-900">
                    <Film className="h-5 w-5 text-forest-700" aria-hidden="true" />
                    <span>Property Videos</span>
                  </h2>
                  <div className="mt-4 grid grid-cols-1 gap-5">
                    {videos.map((vid, idx) => {
                      const resolved =
                        vid.kind === "upload"
                          ? { type: "video" as const, embedUrl: vid.url }
                          : resolveEmbedVideoUrl(vid.url);
                      return (
                        <div
                          key={vid.url + idx}
                          className="overflow-hidden rounded-md border border-stone-200 bg-stone-50"
                        >
                          {vid.title && (
                            <p className="border-b border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-800">
                              {vid.title}
                            </p>
                          )}
                          {resolved.type === "video" ? (
                            <video
                              src={resolved.embedUrl}
                              controls
                              playsInline
                              preload="metadata"
                              className="aspect-video w-full bg-stone-900"
                            />
                          ) : resolved.type === "youtube" ||
                            resolved.type === "vimeo" ? (
                            <iframe
                              src={resolved.embedUrl}
                              title={vid.title || `Property video ${idx + 1}`}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              className="aspect-video w-full border-0"
                            />
                          ) : (
                            <div className="flex items-center justify-between p-4">
                              <span className="truncate text-xs text-stone-700">
                                {vid.url}
                              </span>
                              <a
                                href={vid.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex shrink-0 items-center gap-1 rounded bg-forest-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-forest-800"
                              >
                                <span>Watch Video</span>
                                <ExternalLink
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </a>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="space-y-5 lg:sticky lg:top-24">
              {listerContact && (
                <div className="rounded-md border border-forest-200 bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
                    Shared By {LISTER_ROLE_LABELS[listerContact.listerRole]}
                  </p>
                  <h2 className="mt-1 font-serif text-xl font-semibold text-stone-900">
                    {listerContact.displayName}
                  </h2>
                  {listerContact.companyOrProject && (
                    <p className="mt-0.5 text-xs text-stone-600">
                      {listerContact.companyOrProject}
                    </p>
                  )}
                  {listerContact.phone && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <a
                        href={`tel:${listerContact.phone}`}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded bg-forest-700 px-3.5 py-2.5 text-xs font-semibold text-stone-50 hover:bg-forest-800"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="tabular-nums">
                          {listerContact.phone}
                        </span>
                      </a>
                      <a
                        href={`https://wa.me/${listerContact.phone.replace(
                          /\D/g,
                          ""
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                      >
                        <span>WhatsApp</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              <EnquiryPanel
                propertyId={property.id}
                propertySlug={property.slug}
                shareToken={sharedProp?.shareToken}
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
