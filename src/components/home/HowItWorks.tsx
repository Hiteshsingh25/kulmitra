import React from "react";

const STEPS = [
  {
    step: "01",
    title: "Discover",
    description:
      "Browse properties for buying or renting based on your preferred location, budget, and property type.",
  },
  {
    step: "02",
    title: "Connect",
    description:
      "Send an enquiry or request a callback directly from any property page with your questions or visit availability.",
  },
  {
    step: "03",
    title: "Move Forward",
    description:
      "Coordinate property viewings and next steps with the relevant owner, broker, builder, or KulMitra representative.",
  },
];

export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="border-t border-stone-200 bg-stone-100/70 py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
            How It Works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-2 font-serif text-3xl font-semibold text-stone-900 sm:text-4xl"
          >
            From shortlist to site visit in three steps
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-md border border-stone-200 bg-white p-6 sm:p-7"
            >
              <span className="font-serif text-3xl font-semibold text-terracotta-600 tabular-nums">
                {item.step}
              </span>
              <h3 className="mt-3 font-serif text-2xl font-semibold text-stone-900">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
