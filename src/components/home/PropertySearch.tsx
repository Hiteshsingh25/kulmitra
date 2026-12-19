"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { CategoryItem, CityItem } from "@/types/marketplace";

interface PropertySearchProps {
  cities: CityItem[];
  categories: CategoryItem[];
}

export function PropertySearch({ cities, categories }: PropertySearchProps) {
  const router = useRouter();
  const [purpose, setPurpose] = useState<"sell" | "rent">("sell");
  const [categorySlug, setCategorySlug] = useState<string>("all");
  const [cityId, setCityId] = useState<string>("all");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const basePath = purpose === "rent" ? "/rent" : "/buy";
    const params = new URLSearchParams();
    if (categorySlug !== "all") {
      params.set("category", categorySlug);
    }
    if (cityId !== "all") {
      params.set("cityId", cityId);
    }
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Property search"
      className="rounded-md border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="mb-4 flex items-center gap-2 border-b border-stone-100 pb-3">
        <span className="mr-2 text-xs font-medium uppercase tracking-wider text-stone-500">
          I want to:
        </span>
        <div
          role="radiogroup"
          aria-label="Listing purpose"
          className="inline-flex rounded bg-stone-100 p-1"
        >
          <button
            type="button"
            role="radio"
            aria-checked={purpose === "sell"}
            onClick={() => setPurpose("sell")}
            className={`rounded px-4 py-1.5 text-xs font-semibold transition-colors ${
              purpose === "sell"
                ? "bg-forest-700 text-stone-50"
                : "text-stone-700 hover:text-stone-900"
            }`}
          >
            Buy
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={purpose === "rent"}
            onClick={() => {
              setPurpose("rent");
              if (categorySlug === "plot") {
                setCategorySlug("all");
              }
            }}
            className={`rounded px-4 py-1.5 text-xs font-semibold transition-colors ${
              purpose === "rent"
                ? "bg-forest-700 text-stone-50"
                : "text-stone-700 hover:text-stone-900"
            }`}
          >
            Rent
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-4">
          <label
            htmlFor="hero-property-type"
            className="block text-xs font-medium text-stone-600"
          >
            Property Type
          </label>
          <select
            id="hero-property-type"
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
          >
            <option value="all">All Property Types</option>
            {categories
              .filter((c) => !(purpose === "rent" && c.slug === "plot"))
              .map((cat) => (
                <option key={cat._id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
          </select>
        </div>

        <div className="lg:col-span-5">
          <label
            htmlFor="hero-location"
            className="block text-xs font-medium text-stone-600"
          >
            Preferred City
          </label>
          <select
            id="hero-location"
            value={cityId}
            onChange={(e) => setCityId(e.target.value)}
            className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
          >
            <option value="all">All Cities</option>
            {cities.map((city) => (
              <option key={city._id} value={city._id}>
                {city.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded bg-forest-700 px-5 py-2.5 text-sm font-medium text-stone-50 transition-colors hover:bg-forest-800"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </button>
        </div>
      </div>
    </form>
  );
}
