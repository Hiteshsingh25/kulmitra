import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="bg-stone-50 px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-xl rounded-md border border-stone-200 bg-white p-8 text-center sm:p-12">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta-600">
          Page Not Found
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-stone-900 sm:text-4xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-stone-600">
          The property or page you are looking for may have moved or is not
          available in the current Phase 1 catalogue.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded bg-forest-700 px-5 py-2.5 text-sm font-medium text-stone-50 hover:bg-forest-800"
          >
            Go to Home
          </Link>
          <Link
            href="/buy"
            className="rounded border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-900 hover:bg-stone-100"
          >
            Browse Buy Listings
          </Link>
          <Link
            href="/rent"
            className="rounded border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-900 hover:bg-stone-100"
          >
            Browse Rent Listings
          </Link>
        </div>
      </div>
    </section>
  );
}
