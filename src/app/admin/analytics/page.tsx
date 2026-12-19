"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { fetchAdminAnalytics } from "@/lib/api-client";

function BreakdownCard({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; count: number }[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="rounded-md border border-stone-200 bg-white p-5">
      <h2 className="font-serif text-xl font-semibold text-stone-900">
        {title}
      </h2>
      {rows.length === 0 ? (
        <p className="mt-4 text-xs text-stone-500">No records yet.</p>
      ) : (
        <div className="mt-4 space-y-2.5 text-xs">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center gap-3">
              <span className="w-32 shrink-0 truncate capitalize text-stone-700">
                {row.label.replace("_", " ")}
              </span>
              <div className="h-2.5 flex-1 overflow-hidden rounded bg-stone-100">
                <div
                  className="h-full rounded bg-forest-700"
                  style={{ width: `${Math.round((row.count / max) * 100)}%` }}
                />
              </div>
              <span className="w-8 text-right font-semibold tabular-nums text-stone-900">
                {row.count}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<Awaited<
    ReturnType<typeof fetchAdminAnalytics>
  > | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminAnalytics()
      .then(setData)
      .catch((err) =>
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load analytics."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-stone-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Running analytics aggregations...</span>
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="rounded border border-red-200 bg-red-50 p-4 text-xs text-red-800">
        <AlertCircle className="mr-1.5 inline h-4 w-4" aria-hidden="true" />
        {errorMsg || "Analytics unavailable."}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          Listing Distribution
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
          <BreakdownCard
            title="By Source (KulMitra vs User)"
            rows={data.listings.bySource}
          />
          <BreakdownCard
            title="By Purpose (Sell vs Rent)"
            rows={data.listings.byPurpose}
          />
          <BreakdownCard title="By Status" rows={data.listings.byStatus} />
          <BreakdownCard title="By Category" rows={data.listings.byCategory} />
        </div>
      </div>

      <div>
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          Location Breakdown (Property Locations vs User Registration City)
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <BreakdownCard
            title="Properties by City"
            rows={data.locations.byPropertyCity.map((c) => ({
              label: c.city,
              count: c.count,
            }))}
          />
          <BreakdownCard
            title="Properties by Locality"
            rows={data.locations.byPropertyLocality.map((l) => ({
              label: `${l.locality}, ${l.city}`,
              count: l.count,
            }))}
          />
          <BreakdownCard
            title="Users by Profile City"
            rows={data.locations.byUserRegistrationCity.map((u) => ({
              label: u.city,
              count: u.count,
            }))}
          />
        </div>
      </div>

      <div>
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          Enquiry Breakdown
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <BreakdownCard title="By Status" rows={data.enquiries.byStatus} />
          <BreakdownCard title="By Type" rows={data.enquiries.byType} />
          <BreakdownCard
            title="By Property Source"
            rows={data.enquiries.bySource}
          />
          <BreakdownCard
            title="By Property Purpose"
            rows={data.enquiries.byPurpose}
          />
        </div>
      </div>
    </div>
  );
}
