import React from "react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Placeholder Privacy Policy for KulMitra Real Estate Phase 1.",
};

export default function PrivacyPage() {
  return (
    <div className="bg-stone-50 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-3xl rounded-md border border-stone-200 bg-white p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
          Legal Placeholder
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-stone-900 sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-stone-600">
          This is a Phase 1 placeholder page. Full privacy documentation
          covering enquiry handling, mobile number verification, and user data
          retention will be published prior to live backend launch.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-stone-600">
          During Phase 1 preview, enquiry forms and mobile authentication run
          with development adapters and do not transmit data to an external CRM
          or SMS provider.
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
