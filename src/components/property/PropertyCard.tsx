import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  MapPin,
  Maximize2,
} from "lucide-react";
import { PublicProperty } from "@/types/marketplace";
import {
  formatArea,
  formatDateLabel,
  formatIndianCurrency,
  formatPublicPropertyPrice,
  FURNISHING_LABELS,
  PURPOSE_LABELS,
} from "@/lib/formatters";

interface PropertyCardProps {
  property: PublicProperty;
  priority?: boolean;
}

export function PropertyCard({ property, priority = false }: PropertyCardProps) {
  const priceDisplay = formatPublicPropertyPrice(property);
  const locationDisplay = [property.location.locality, property.location.city]
    .filter(Boolean)
    .join(", ");
  const areaDisplay = formatArea(property.areaValue, property.areaUnit, {
    areaMode: property.areaMode,
    areaValueMin: property.areaValueMin,
    areaValueMax: property.areaValueMax,
  });
  const primaryImage = property.primaryImage || property.images[0];
  const availabilityLabel = formatDateLabel(property.availableFrom);

  return (
    <article className="group flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white transition-shadow duration-200 hover:shadow-md">
      <Link
        href={`/property/${property.slug}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-stone-100"
      >
        {primaryImage?.url ? (
          <Image
            src={primaryImage.url}
            alt={primaryImage.alt || `${property.title} in ${locationDisplay}`}
            priority={priority}
            width={700}
            height={438}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-stone-100 text-stone-400">
            <Building2 className="h-8 w-8" aria-hidden="true" />
            <span className="text-xs font-medium">No photo uploaded</span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded bg-stone-900/85 px-2.5 py-1 text-[11px] font-medium tracking-wide text-stone-50">
            {PURPOSE_LABELS[property.purpose]}
          </span>
          <span
            className={`rounded border px-2.5 py-1 text-[11px] font-medium ${
              property.source === "kulmitr"
                ? "border-forest-700/20 bg-forest-50/95 text-forest-800"
                : "border-stone-200/80 bg-stone-50/95 text-stone-800"
            }`}
          >
            {property.sourceLabel}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-sans text-lg font-semibold text-stone-900 tabular-nums">
            {priceDisplay}
          </p>
          <span className="text-xs font-medium text-forest-700">
            {property.propertyTypeLabel}
          </span>
        </div>

        <h3 className="mt-2 font-serif text-[1.35rem] font-semibold leading-snug text-stone-900">
          <Link
            href={`/property/${property.slug}`}
            className="transition-colors hover:text-forest-700"
          >
            {property.title}
          </Link>
        </h3>

        {locationDisplay && (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-stone-600">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-stone-400"
              aria-hidden="true"
            />
            <span>{locationDisplay}</span>
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-stone-100 pt-3.5 text-xs text-stone-600">
          {areaDisplay && (
            <span className="inline-flex items-center gap-1.5">
              <Maximize2 className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
              <span className="tabular-nums">{areaDisplay}</span>
            </span>
          )}
          {typeof property.bedrooms === "number" && (
            <span className="inline-flex items-center gap-1.5">
              <BedDouble className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
              <span>
                {property.bedrooms} {property.bedrooms === 1 ? "Bed" : "Beds"}
              </span>
            </span>
          )}
          {typeof property.bathrooms === "number" && (
            <span className="inline-flex items-center gap-1.5">
              <Bath className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
              <span>
                {property.bathrooms}{" "}
                {property.bathrooms === 1 ? "Bath" : "Baths"}
              </span>
            </span>
          )}
        </div>

        {property.purpose === "rent" &&
          (property.furnishing ||
            availabilityLabel ||
            typeof property.securityDeposit === "number") && (
            <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-500">
              {property.furnishing && (
                <span>{FURNISHING_LABELS[property.furnishing]}</span>
              )}
              {typeof property.securityDeposit === "number" && (
                <span>
                  Deposit: {formatIndianCurrency(property.securityDeposit)}
                </span>
              )}
              {availabilityLabel && <span>Available: {availabilityLabel}</span>}
            </div>
          )}

        <div className="mt-auto pt-4">
          <Link
            href={`/property/${property.slug}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm font-medium text-stone-900 transition-colors hover:border-forest-700 hover:bg-forest-700 hover:text-stone-50"
          >
            <span>View Details</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
