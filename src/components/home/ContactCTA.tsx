import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function ContactCTA() {
  return (
    <section
      aria-labelledby="contact-cta-heading"
      className="border-t border-stone-200 bg-forest-800 py-16 text-stone-50 lg:py-20"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
        <div className="max-w-2xl">
          <h2
            id="contact-cta-heading"
            className="font-serif text-3xl font-semibold text-stone-50 sm:text-4xl"
          >
            Looking for the right property?
          </h2>
          <p className="mt-3 text-base leading-relaxed text-stone-200">
            Tell us what you need. Our team can help you explore suitable
            options.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded bg-stone-50 px-6 py-3.5 text-sm font-semibold text-forest-900 transition-colors hover:bg-stone-200"
          >
            <span>Contact KulMitra</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
