import React from "react";
import Link from "next/link";
import { Building2 } from "lucide-react";
import { PublicProperty } from "@/types/marketplace";
import { PropertyCard } from "./PropertyCard";

interface PropertyGridProps {
  properties: PublicProperty[];
  emptyTitle?: string;
  emptyDescription?: string;
  onResetFilters?: () => void;
  showListCta?: boolean;
}

export function PropertyGrid({
  properties,
  emptyTitle = "No matching properties found",
  emptyDescription = "Try adjusting your city, locality, budget, or category filters to explore more published listings.",
  onResetFilters,
  showListCta = false,
}: PropertyGridProps) {
  if (properties.length === 0) {
    return (
      <div className="rounded-md border border-stone-200 bg-white px-6 py-14 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-stone-500">
          <Building2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-serif text-2xl font-semibold text-stone-900">
          {emptyTitle}
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
          {emptyDescription}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center rounded bg-forest-700 px-5 py-2.5 text-sm font-medium text-stone-50 transition-colors hover:bg-forest-800"
            >
              Reset all filters
            </button>
          )}
          {showListCta && (
            <Link
              href="/dashboard/properties/new"
              className="inline-flex items-center rounded border border-stone-300 bg-stone-50 px-5 py-2.5 text-sm font-medium text-stone-900 transition-colors hover:bg-stone-100"
            >
              List a Property
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
      {properties.map((property, index) => (
        <PropertyCard
          key={property.id}
          property={property}
          priority={index < 3}
        />
      ))}
    </div>
  );
}
