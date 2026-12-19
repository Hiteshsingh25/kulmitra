import React from "react";
import { Compass, Handshake, Layers, FileText } from "lucide-react";

const PILLARS = [
  {
    icon: Layers,
    title: "Options across budgets and needs",
    description:
      "Compare plots, flats, villas, and independent houses across residential localities in one structured discovery experience.",
  },
  {
    icon: Compass,
    title: "Guidance from enquiry to visit",
    description:
      "Reach out through KulMitra for structured property details, scheduling site visits, and clarifying next steps.",
  },
  {
    icon: Handshake,
    title: "Direct reach to listers",
    description:
      "Explore properties contributed by individual owners, local brokers, and residential builders in a single platform.",
  },
  {
    icon: FileText,
    title: "Clear property presentation",
    description:
      "Key specifications—area, configuration, furnishing, and listing source—are presented clearly without inflated claims.",
  },
];

export function WhyKulMitra() {
  return (
    <section
      aria-labelledby="why-kulmitr-heading"
      className="border-t border-stone-200 bg-white py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
              Why KulMitra
            </p>
            <h2
              id="why-kulmitr-heading"
              className="mt-2 font-serif text-3xl font-semibold leading-tight text-stone-900 sm:text-4xl"
            >
              A straightforward approach to real estate discovery
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-stone-600">
              KulMitra brings brokerage support and property discovery together
              so buyers and renters can evaluate options calmly and connect
              without friction.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-8">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-md border border-stone-200 bg-stone-50/70 p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded border border-stone-200 bg-white text-forest-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-serif text-xl font-semibold text-stone-900">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
