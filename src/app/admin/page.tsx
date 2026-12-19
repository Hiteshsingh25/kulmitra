"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, RotateCcw } from "lucide-react";
import {
  fetchAdminActivity,
  fetchAdminOverview,
  fetchAdminTrends,
  fetchCities,
} from "@/lib/api-client";
import { formatDateLabel } from "@/lib/formatters";
import { CityItem } from "@/types/marketplace";

interface OverviewKpis {
  totalUsers: number;
  newUsersInPeriod: number;
  totalProperties: number;
  kulmitrProperties: number;
  userProperties: number;
  buyCount: number;
  rentCount: number;
  pendingCount: number;
  publishedCount: number;
  soldCount: number;
  rentedCount: number;
  totalEnquiries: number;
  openEnquiries: number;
}

function BarSeriesCard({
  title,
  items,
  emptyLabel,
}: {
  title: string;
  items: { date: string; count: number }[];
  emptyLabel: string;
}) {
  const maxVal = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="rounded-md border border-stone-200 bg-white p-5">
      <h3 className="font-serif text-xl font-semibold text-stone-900">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="mt-6 text-xs text-stone-500">{emptyLabel}</p>
      ) : (
        <div className="mt-5 space-y-2.5">
          {items.slice(-10).map((item) => (
            <div key={item.date} className="flex items-center gap-3 text-xs">
              <span className="w-24 shrink-0 text-stone-600 tabular-nums">
                {item.date}
              </span>
              <div className="h-2.5 flex-1 overflow-hidden rounded bg-stone-100">
                <div
                  className="h-full rounded bg-forest-700"
                  style={{ width: `${Math.round((item.count / maxVal) * 100)}%` }}
                />
              </div>
              <span className="w-8 text-right font-semibold text-stone-900 tabular-nums">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [cities, setCities] = useState<CityItem[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [cityId, setCityId] = useState("all");
  const [source, setSource] = useState("all");

  const [kpis, setKpis] = useState<OverviewKpis | null>(null);
  const [trends, setTrends] = useState<{
    registrations: { date: string; count: number }[];
    listings: { date: string; count: number }[];
    enquiries: { date: string; count: number }[];
  } | null>(null);
  const [activity, setActivity] = useState<
    {
      _id: string;
      actorType: string;
      action: string;
      entityType: string;
      createdAt: string;
    }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchCities()
      .then(setCities)
      .catch(() => {});
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = {
        from: from || undefined,
        to: to || undefined,
        cityId: cityId !== "all" ? cityId : undefined,
        source: source !== "all" ? source : undefined,
      };
      const [ov, tr, act] = await Promise.all([
        fetchAdminOverview(params),
        fetchAdminTrends({ from: from || undefined, to: to || undefined }),
        fetchAdminActivity(12),
      ]);
      setKpis(ov.data.kpis);
      setTrends(tr.data);
      setActivity(act.data.activity);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [from, to, cityId, source]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const resetFilters = () => {
    setFrom("");
    setTo("");
    setCityId("all");
    setSource("all");
  };

  const kpiCards = kpis
    ? [
        { label: "Total Users", value: kpis.totalUsers },
        { label: "New Users (Period)", value: kpis.newUsersInPeriod },
        { label: "Total Properties", value: kpis.totalProperties },
        { label: "KulMitra Properties", value: kpis.kulmitrProperties },
        { label: "User-Submitted", value: kpis.userProperties },
        { label: "For Buy", value: kpis.buyCount },
        { label: "For Rent", value: kpis.rentCount },
        { label: "Pending Approval", value: kpis.pendingCount, highlight: kpis.pendingCount > 0 },
        { label: "Published", value: kpis.publishedCount },
        { label: "Sold", value: kpis.soldCount },
        { label: "Rented", value: kpis.rentedCount },
        { label: "Total Enquiries", value: kpis.totalEnquiries },
        { label: "Open Enquiries", value: kpis.openEnquiries },
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-md border border-stone-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label
            htmlFor="dash-from"
            className="block text-xs font-medium text-stone-600"
          >
            From Date
          </label>
          <input
            id="dash-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
          />
        </div>
        <div>
          <label
            htmlFor="dash-to"
            className="block text-xs font-medium text-stone-600"
          >
            To Date
          </label>
          <input
            id="dash-to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
          />
        </div>
        <div>
          <label
            htmlFor="dash-city"
            className="block text-xs font-medium text-stone-600"
          >
            Property City
          </label>
          <select
            id="dash-city"
            value={cityId}
            onChange={(e) => setCityId(e.target.value)}
            className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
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
            htmlFor="dash-source"
            className="block text-xs font-medium text-stone-600"
          >
            Listing Source
          </label>
          <select
            id="dash-source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
          >
            <option value="all">All Sources</option>
            <option value="kulmitr">KulMitra</option>
            <option value="user">User Listing</option>
          </select>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-stone-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Computing database metrics...</span>
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {kpiCards.map((card) => (
              <div
                key={card.label}
                className={`rounded-md border p-4 ${
                  card.highlight
                    ? "border-terracotta-500/40 bg-terracotta-50/70"
                    : "border-stone-200 bg-white"
                }`}
              >
                <p className="text-xs font-medium text-stone-500">
                  {card.label}
                </p>
                <p className="mt-1 font-serif text-2xl font-semibold text-stone-900 tabular-nums">
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-3">
            <Link
              href="/admin/properties/new"
              className="rounded bg-forest-700 px-4 py-2 text-xs font-semibold text-stone-50 hover:bg-forest-800"
            >
              + Add KulMitra Property
            </Link>
            <Link
              href="/admin/properties?status=pending"
              className="rounded border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100"
            >
              Review Pending Queue ({kpis?.pendingCount ?? 0})
            </Link>
            <Link
              href="/admin/enquiries?status=new"
              className="rounded border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100"
            >
              View Open Enquiries ({kpis?.openEnquiries ?? 0})
            </Link>
          </div>

          {/* Trend Charts from DB Aggregations */}
          {trends && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <BarSeriesCard
                title="User Registrations"
                items={trends.registrations}
                emptyLabel="No user registrations recorded in this period."
              />
              <BarSeriesCard
                title="Listings Created"
                items={trends.listings}
                emptyLabel="No listings created in this period."
              />
              <BarSeriesCard
                title="Enquiries Received"
                items={trends.enquiries}
                emptyLabel="No enquiries received in this period."
              />
            </div>
          )}

          {/* Recent Activity Feed */}
          <div className="rounded-md border border-stone-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-stone-900">
                Recent Platform Activity
              </h2>
              <Link
                href="/admin/audit-logs"
                className="text-xs font-medium text-forest-700 hover:underline"
              >
                Full audit log
              </Link>
            </div>
            {activity.length === 0 ? (
              <p className="text-xs text-stone-500">
                No audit activity recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-stone-100">
                {activity.map((log) => (
                  <div
                    key={log._id}
                    className="flex flex-col justify-between gap-1 py-2.5 text-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <span className="font-semibold text-stone-900">
                        {log.action}
                      </span>{" "}
                      <span className="text-stone-500">
                        ({log.entityType}) by {log.actorType}
                      </span>
                    </div>
                    <span className="text-stone-500 tabular-nums">
                      {formatDateLabel(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
