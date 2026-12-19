import React from "react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Placeholder Terms of Use for KulMitra Real Estate Phase 1.",
};

export default function TermsPage() {
  return (
    <div className="bg-stone-50 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-3xl rounded-md border border-stone-200 bg-white p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
          Legal Placeholder
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-stone-900 sm:text-4xl">
          Terms of Use
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-stone-600">
          This is a Phase 1 placeholder page. Complete terms governing platform
          usage, brokerage services, and owner, broker, and builder listings
          will be published before live launch.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-stone-600">
          Listings displayed in Phase 1 are illustrative sample records for
          discovery preview and should not be treated as live property offers.
        </p>
        <div className="mt-8">
          <Link
            href="/"
            className="text-sm font-medium text-forest-700 underline underline-offset-4"
          >
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
