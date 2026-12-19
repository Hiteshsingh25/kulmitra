"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  fetchCategories,
  fetchCities,
  fetchLocalities,
  fetchPublicProperties,
} from "@/lib/api-client";
import {
  CategoryItem,
  CityItem,
  LocalityItem,
  PaginationMeta,
  PropertyPurpose,
  PropertySource,
  PublicProperty,
} from "@/types/marketplace";
import { PropertyGrid } from "./PropertyGrid";

interface PropertyCatalogClientProps {
  purpose: PropertyPurpose;
  initialQuery?: string;
  initialCityId?: string;
  initialCategorySlugOrId?: string;
}

const BUY_BUDGET_OPTIONS = [
  { label: "Any Budget", min: undefined, max: undefined },
  { label: "Up to ₹1 Cr", min: undefined, max: 10000000 },
  { label: "₹1 Cr – ₹2 Cr", min: 10000000, max: 20000000 },
  { label: "₹2 Cr – ₹3.5 Cr", min: 20000000, max: 35000000 },
  { label: "Above ₹3.5 Cr", min: 35000000, max: undefined },
];

const RENT_BUDGET_OPTIONS = [
  { label: "Any Monthly Rent", min: undefined, max: undefined },
  { label: "Up to ₹35,000", min: undefined, max: 35000 },
  { label: "₹35,000 – ₹60,000", min: 35000, max: 60000 },
  { label: "₹60,000 – ₹1,00,000", min: 60000, max: 100000 },
  { label: "Above ₹1,00,000", min: 100000, max: undefined },
];

const AREA_OPTIONS = [
  { label: "Any Area", min: undefined },
  { label: "1,000+ sq. ft.", min: 1000 },
  { label: "1,800+ sq. ft.", min: 1800 },
  { label: "2,500+ sq. ft.", min: 2500 },
];

export function PropertyCatalogClient({
  purpose,
  initialQuery = "",
  initialCityId = "all",
  initialCategorySlugOrId = "all",
}: PropertyCatalogClientProps) {
  const isRent = purpose === "rent";

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);
  const [localities, setLocalities] = useState<LocalityItem[]>([]);

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [cityId, setCityId] = useState(initialCityId || "all");
  const [localityId, setLocalityId] = useState("all");
  const [categoryId, setCategoryId] = useState("all");
  const [source, setSource] = useState<PropertySource | "all">("all");
  const [budgetIndex, setBudgetIndex] = useState(0);
  const [bedrooms, setBedrooms] = useState<string>("all");
  const [minAreaIndex, setMinAreaIndex] = useState(0);
  const [sort, setSort] = useState<"newest" | "price_asc" | "price_desc">("newest");
  const [page, setPage] = useState(1);

  const [properties, setProperties] = useState<PublicProperty[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(queryInput);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  // Load categories & cities once
  useEffect(() => {
    let active = true;
    Promise.all([fetchCategories(), fetchCities()])
      .then(([cats, cts]) => {
        if (!active) return;
        setCategories(cats);
        setCities(cts);
        if (initialCategorySlugOrId && initialCategorySlugOrId !== "all") {
          const match = cats.find(
            (c) =>
              c._id === initialCategorySlugOrId ||
              c.slug === initialCategorySlugOrId
          );
          if (match) setCategoryId(match._id);
        }
      })
      .catch(() => {
        // Non-fatal; catalog fetch handles primary error state
      });
    return () => {
      active = false;
    };
  }, [initialCategorySlugOrId]);

  // Load localities when cityId changes
  useEffect(() => {
    let active = true;
    if (cityId === "all") {
      setLocalities([]);
      setLocalityId("all");
      return;
    }
    fetchLocalities(cityId)
      .then((locs) => {
        if (active) setLocalities(locs);
      })
      .catch(() => {
        if (active) setLocalities([]);
      });
    return () => {
      active = false;
    };
  }, [cityId]);

  const budgetOptions = isRent ? RENT_BUDGET_OPTIONS : BUY_BUDGET_OPTIONS;
  const selectedBudget = budgetOptions[budgetIndex] || budgetOptions[0];
  const selectedArea = AREA_OPTIONS[minAreaIndex] || AREA_OPTIONS[0];

  const loadProperties = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchPublicProperties({
        purpose,
        q: debouncedQuery.trim() || undefined,
        cityId: cityId !== "all" ? cityId : undefined,
        localityId: localityId !== "all" ? localityId : undefined,
        categoryId: categoryId !== "all" ? categoryId : undefined,
        source: source !== "all" ? source : undefined,
        minPrice: selectedBudget.min,
        maxPrice: selectedBudget.max,
        minArea: selectedArea.min,
        bedrooms: bedrooms !== "all" ? Number(bedrooms) : undefined,
        sort,
        page,
        limit: 12,
      });
      setProperties(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to load properties right now."
      );
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, [
    purpose,
    debouncedQuery,
    cityId,
    localityId,
    categoryId,
    source,
    selectedBudget,
    selectedArea,
    bedrooms,
    sort,
    page,
  ]);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const activeFilterCount = [
    queryInput.trim() !== "",
    cityId !== "all",
    localityId !== "all",
    categoryId !== "all",
    source !== "all",
    budgetIndex !== 0,
    bedrooms !== "all",
    minAreaIndex !== 0,
  ].filter(Boolean).length;

  const resetFilters = () => {
    setQueryInput("");
    setDebouncedQuery("");
    setCityId("all");
    setLocalityId("all");
    setCategoryId("all");
    setSource("all");
    setBudgetIndex(0);
    setBedrooms("all");
    setMinAreaIndex(0);
    setSort("newest");
    setPage(1);
  };

  const renderFilterFields = () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label
          htmlFor="catalog-search"
          className="block text-xs font-medium uppercase tracking-wider text-stone-600"
        >
          Search
        </label>
        <div className="relative mt-1.5">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
            aria-hidden="true"
          />
          <input
            id="catalog-search"
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Title, city, locality..."
            className="w-full rounded border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="catalog-city"
          className="block text-xs font-medium uppercase tracking-wider text-stone-600"
        >
          City
        </label>
        <select
          id="catalog-city"
          value={cityId}
          onChange={(e) => {
            setCityId(e.target.value);
            setLocalityId("all");
            setPage(1);
          }}
          className="mt-1.5 w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700"
        >
          <option value="all">All Cities</option>
          {cities.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="catalog-locality"
          className="block text-xs font-medium uppercase tracking-wider text-stone-600"
        >
          Locality
        </label>
        <select
          id="catalog-locality"
          value={localityId}
          disabled={cityId === "all"}
          onChange={(e) => {
            setLocalityId(e.target.value);
            setPage(1);
          }}
          className="mt-1.5 w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 disabled:bg-stone-100 disabled:text-stone-500"
        >
          <option value="all">
            {cityId === "all" ? "Select city first" : "All Localities"}
          </option>
          {localities.map((loc) => (
            <option key={loc._id} value={loc._id}>
              {loc.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="catalog-category"
          className="block text-xs font-medium uppercase tracking-wider text-stone-600"
        >
          Property Type
        </label>
        <select
          id="catalog-category"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="mt-1.5 w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="catalog-budget"
          className="block text-xs font-medium uppercase tracking-wider text-stone-600"
        >
          {isRent ? "Monthly Rent" : "Budget Range"}
        </label>
        <select
          id="catalog-budget"
          value={budgetIndex}
          onChange={(e) => {
            setBudgetIndex(Number(e.target.value));
            setPage(1);
          }}
          className="mt-1.5 w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700"
        >
          {budgetOptions.map((opt, idx) => (
            <option key={opt.label} value={idx}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="catalog-bedrooms"
          className="block text-xs font-medium uppercase tracking-wider text-stone-600"
        >
          Bedrooms
        </label>
        <select
          id="catalog-bedrooms"
          value={bedrooms}
          onChange={(e) => {
            setBedrooms(e.target.value);
            setPage(1);
          }}
          className="mt-1.5 w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700"
        >
          <option value="all">Any Bedrooms</option>
          <option value="1">1 BHK</option>
          <option value="2">2 BHK</option>
          <option value="3">3 BHK</option>
          <option value="4">4+ BHK</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="catalog-area"
          className="block text-xs font-medium uppercase tracking-wider text-stone-600"
        >
          Minimum Area
        </label>
        <select
          id="catalog-area"
          value={minAreaIndex}
          onChange={(e) => {
            setMinAreaIndex(Number(e.target.value));
            setPage(1);
          }}
          className="mt-1.5 w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700"
        >
          {AREA_OPTIONS.map((opt, idx) => (
            <option key={opt.label} value={idx}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="catalog-source"
          className="block text-xs font-medium uppercase tracking-wider text-stone-600"
        >
          Listing Source
        </label>
        <select
          id="catalog-source"
          value={source}
          onChange={(e) => {
            setSource(e.target.value as PropertySource | "all");
            setPage(1);
          }}
          className="mt-1.5 w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700"
        >
          <option value="all">All Sources</option>
          <option value="kulmitr">KulMitra</option>
          <option value="user">User Listing</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Mobile Filter Toggle */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
          aria-expanded={mobileFiltersOpen}
          className="inline-flex items-center gap-2 rounded border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-900 hover:bg-stone-100"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </span>
        </button>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-sm font-medium text-forest-700 underline-offset-2 hover:underline"
          >
            Reset all
          </button>
        )}
      </div>

      {/* Desktop Filters */}
      <section
        aria-label="Property filters"
        className="hidden rounded-md border border-stone-200 bg-stone-100/70 p-6 lg:block"
      >
        {renderFilterFields()}
        {activeFilterCount > 0 && (
          <div className="mt-4 flex justify-end border-t border-stone-200 pt-4">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-700 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear all filters</span>
            </button>
          </div>
        )}
      </section>

      {/* Mobile Collapsible Filters */}
      {mobileFiltersOpen && (
        <section
          aria-label="Mobile property filters"
          className="rounded-md border border-stone-200 bg-stone-100/80 p-4 lg:hidden"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-sans text-sm font-semibold text-stone-900">
              Filter Listings
            </h2>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              aria-label="Close filters"
              className="rounded p-1 text-stone-500 hover:bg-stone-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {renderFilterFields()}
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="flex-1 rounded bg-forest-700 px-4 py-2.5 text-sm font-medium text-stone-50"
            >
              Apply Filters
            </button>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800"
              >
                Reset
              </button>
            )}
          </div>
        </section>
      )}

      {/* Results Header */}
      <div className="flex flex-col items-start justify-between gap-4 border-b border-stone-200 pb-4 sm:flex-row sm:items-center">
        <p className="text-sm font-medium text-stone-800">
          Showing{" "}
          <span className="font-semibold text-stone-900 tabular-nums">
            {pagination.total}
          </span>{" "}
          published {pagination.total === 1 ? "property" : "properties"}{" "}
          {isRent ? "for rent" : "for sale"}
        </p>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <label
            htmlFor="catalog-sort"
            className="text-xs font-medium uppercase tracking-wider text-stone-600"
          >
            Sort by
          </label>
          <select
            id="catalog-sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as "newest" | "price_asc" | "price_desc");
              setPage(1);
            }}
            className="rounded border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-forest-700"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">
              {isRent ? "Rent: Low to High" : "Price: Low to High"}
            </option>
            <option value="price_desc">
              {isRent ? "Rent: High to Low" : "Price: High to Low"}
            </option>
          </select>
        </div>
      </div>

      {/* Loading / Error / Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[380px] animate-pulse rounded-md border border-stone-200 bg-white p-4"
            >
              <div className="h-44 rounded bg-stone-200" />
              <div className="mt-4 h-5 w-1/3 rounded bg-stone-200" />
              <div className="mt-3 h-6 w-4/5 rounded bg-stone-200" />
              <div className="mt-2 h-4 w-1/2 rounded bg-stone-100" />
            </div>
          ))}
        </div>
      ) : errorMsg ? (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 p-6 text-center"
        >
          <AlertCircle className="mx-auto h-6 w-6 text-red-700" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-red-900">{errorMsg}</p>
          <button
            type="button"
            onClick={loadProperties}
            className="mt-4 rounded bg-stone-900 px-4 py-2 text-xs font-medium text-stone-50 hover:bg-stone-800"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <PropertyGrid
            properties={properties}
            emptyTitle={
              activeFilterCount > 0
                ? "No matching properties found"
                : `No published ${isRent ? "rental" : "sale"} listings yet`
            }
            emptyDescription={
              activeFilterCount > 0
                ? "Try clearing or widening your search filters to see more available listings."
                : "New listings from KulMitra and registered owners appear here once published."
            }
            onResetFilters={activeFilterCount > 0 ? resetFilters : undefined}
            showListCta={activeFilterCount === 0}
          />

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <nav
              aria-label="Listings pagination"
              className="flex items-center justify-between border-t border-stone-200 pt-6"
            >
              <p className="text-xs text-stone-600 tabular-nums">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
