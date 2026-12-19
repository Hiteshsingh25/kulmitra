"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Building2,
  Check,
  Edit3,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  adminPropertyAction,
  deleteAdminProperty,
  featureAdminProperty,
  fetchAdminCategories,
  fetchAdminProperties,
  fetchCities,
} from "@/lib/api-client";
import {
  formatDateLabel,
  formatOwnedPropertyPrice,
  PROPERTY_STATUS_META,
  PURPOSE_LABELS,
} from "@/lib/formatters";
import {
  CategoryItem,
  CityItem,
  OwnedProperty,
  PaginationMeta,
  PropertyStatus,
} from "@/types/marketplace";

type AdminPropRow = OwnedProperty & {
  ownerUserId?: { _id: string; name?: string; mobile: string; accountStatus: string };
};

function AdminPropertiesInner() {
  const searchParams = useSearchParams();
  const [source, setSource] = useState(searchParams.get("source") || "all");
  const [purpose, setPurpose] = useState(searchParams.get("purpose") || "all");
  const [status, setStatus] = useState(searchParams.get("status") || "all");
  const [categoryId, setCategoryId] = useState("all");
  const [cityId, setCityId] = useState("all");
  const [q, setQ] = useState("");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);
  const [properties, setProperties] = useState<AdminPropRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<AdminPropRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    Promise.all([fetchAdminCategories(), fetchCities()])
      .then(([catRes, cityList]) => {
        setCategories(catRes.data.categories);
        setCities(cityList);
      })
      .catch(() => {});
  }, []);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminProperties({
        source: source !== "all" ? source : undefined,
        purpose: purpose !== "all" ? purpose : undefined,
        status: status !== "all" ? status : undefined,
        categoryId: categoryId !== "all" ? categoryId : undefined,
        cityId: cityId !== "all" ? cityId : undefined,
        q: q.trim() || undefined,
        includeDeleted,
        page,
        limit: 20,
      });
      setProperties(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load properties."
      );
    } finally {
      setLoading(false);
    }
  }, [source, purpose, status, categoryId, cityId, q, includeDeleted, page]);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const handleAction = async (
    prop: AdminPropRow,
    action:
      | "approve"
      | "publish"
      | "unpublish"
      | "mark-sold"
      | "mark-rented"
      | "restore"
  ) => {
    setBusyId(prop._id);
    setErrorMsg(null);
    try {
      await adminPropertyAction(prop._id, action);
      await loadProperties();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget._id);
    setErrorMsg(null);
    try {
      await adminPropertyAction(rejectTarget._id, "reject", {
        reason: rejectReason.trim(),
      });
      setRejectTarget(null);
      setRejectReason("");
      await loadProperties();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Rejection failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleFeatureToggle = async (prop: AdminPropRow) => {
    setBusyId(prop._id);
    setErrorMsg(null);
    try {
      await featureAdminProperty(prop._id, {
        featured: !prop.featured,
        featuredOrder: prop.featuredOrder || 0,
      });
      await loadProperties();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update featured state."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (prop: AdminPropRow) => {
    if (!window.confirm(`Soft-delete "${prop.title}"?`)) return;
    setBusyId(prop._id);
    setErrorMsg(null);
    try {
      await deleteAdminProperty(prop._id);
      await loadProperties();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Segment Tabs + Create KulMitra Button */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSource("all");
              setStatus("all");
              setPage(1);
            }}
            className={`rounded px-3 py-1.5 text-xs font-semibold ${
              source === "all" && status === "all"
                ? "bg-stone-900 text-stone-50"
                : "border border-stone-200 bg-white text-stone-700"
            }`}
          >
            All Properties
          </button>
          <button
            type="button"
            onClick={() => {
              setSource("all");
              setStatus("pending");
              setPage(1);
            }}
            className={`rounded px-3 py-1.5 text-xs font-semibold ${
              status === "pending"
                ? "bg-terracotta-600 text-stone-50"
                : "border border-stone-200 bg-white text-stone-700"
            }`}
          >
            Pending Moderation Queue
          </button>
          <button
            type="button"
            onClick={() => {
              setSource("kulmitr");
              setStatus("all");
              setPage(1);
            }}
            className={`rounded px-3 py-1.5 text-xs font-semibold ${
              source === "kulmitr"
                ? "bg-forest-700 text-stone-50"
                : "border border-stone-200 bg-white text-stone-700"
            }`}
          >
            KulMitra Inventory
          </button>
        </div>

        <Link
          href="/admin/properties/new"
          className="inline-flex items-center justify-center gap-1.5 rounded bg-forest-700 px-4 py-2 text-xs font-semibold text-stone-50 hover:bg-forest-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add KulMitra Property</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-md border border-stone-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, city, locality..."
            className="w-full rounded border border-stone-300 py-2 pr-3 pl-9 text-xs text-stone-900"
          />
        </div>
        <select
          aria-label="Source filter"
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Sources</option>
          <option value="kulmitr">KulMitra</option>
          <option value="user">User Listing</option>
        </select>
        <select
          aria-label="Purpose filter"
          value={purpose}
          onChange={(e) => {
            setPurpose(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Purposes</option>
          <option value="sell">Sell (For Buy)</option>
          <option value="rent">Rent (For Rent)</option>
        </select>
        <select
          aria-label="Status filter"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="published">Published</option>
          <option value="rejected">Rejected</option>
          <option value="inactive">Inactive</option>
          <option value="sold">Sold</option>
          <option value="rented">Rented</option>
        </select>
        <select
          aria-label="Category filter"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="City filter"
          value={cityId}
          onChange={(e) => {
            setCityId(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Cities</option>
          {cities.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-xs text-stone-700 lg:col-span-2">
          <input
            type="checkbox"
            checked={includeDeleted}
            onChange={(e) => {
              setIncludeDeleted(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded border-stone-300"
          />
          <span>Include soft-deleted records</span>
        </label>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Properties Table */}
      <div className="overflow-hidden rounded-md border border-stone-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-14 text-sm text-stone-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Loading properties...</span>
          </div>
        ) : properties.length === 0 ? (
          <p className="py-12 text-center text-sm text-stone-500">
            No properties match the selected filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-600">
                <tr>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Purpose &amp; Type</th>
                  <th className="px-4 py-3">Price / Rent</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Source / Owner</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {properties.map((p) => {
                  const statusMeta =
                    PROPERTY_STATUS_META[p.status as PropertyStatus] ||
                    PROPERTY_STATUS_META.pending;
                  const thumb = p.images?.[0]?.url;
                  const isDeleted = Boolean(p.deletedAt);

                  return (
                    <tr
                      key={p._id}
                      className={isDeleted ? "bg-red-50/30 opacity-75" : "hover:bg-stone-50/70"}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded border border-stone-200 bg-stone-100">
                            {thumb ? (
                              <Image
                                src={thumb}
                                alt={p.title}
                                width={80}
                                height={60}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-stone-400">
                                <Building2 className="h-4 w-4" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-stone-900">
                              {p.title}
                            </p>
                            <p className="text-[11px] text-stone-500">
                              Created {formatDateLabel(p.createdAt)}
                              {isDeleted ? " • Soft-deleted" : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-stone-800">
                          {PURPOSE_LABELS[p.purpose]}
                        </span>
                        <p className="text-stone-500">{p.propertyTypeLabel}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums text-stone-900">
                        {formatOwnedPropertyPrice(p)}
                      </td>
                      <td className="px-4 py-3 text-stone-700">
                        {p.locationSnapshot?.locality},{" "}
                        {p.locationSnapshot?.city}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                            p.source === "kulmitr"
                              ? "bg-forest-50 text-forest-800"
                              : "bg-stone-100 text-stone-800"
                          }`}
                        >
                          {p.source === "kulmitr" ? "KulMitra" : "User"}
                        </span>
                        {p.ownerUserId && (
                          <p className="mt-0.5 text-[11px] text-stone-500 tabular-nums">
                            {p.ownerUserId.name || p.ownerUserId.mobile}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                        {p.featured && (
                          <span className="mt-1 block text-[11px] font-semibold text-terracotta-600">
                            Featured #{p.featuredOrder}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {isDeleted ? (
                            <button
                              type="button"
                              disabled={busyId === p._id}
                              onClick={() => handleAction(p, "restore")}
                              className="rounded border border-stone-300 bg-white px-2.5 py-1 font-medium text-stone-800 hover:bg-stone-100"
                            >
                              Restore
                            </button>
                          ) : (
                            <>
                              {(p.status === "pending" ||
                                p.status === "rejected" ||
                                p.status === "inactive") && (
                                <button
                                  type="button"
                                  disabled={busyId === p._id}
                                  onClick={() =>
                                    handleAction(
                                      p,
                                      p.status === "pending"
                                        ? "approve"
                                        : "publish"
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-forest-200 bg-forest-50 px-2.5 py-1 font-medium text-forest-800 hover:bg-forest-100"
                                >
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                  <span>
                                    {p.status === "pending"
                                      ? "Approve"
                                      : "Publish"}
                                  </span>
                                </button>
                              )}

                              {(p.status === "pending" ||
                                p.status === "published") && (
                                <button
                                  type="button"
                                  disabled={busyId === p._id}
                                  onClick={() => {
                                    setRejectTarget(p);
                                    setRejectReason(p.rejectionReason || "");
                                  }}
                                  className="rounded border border-red-200 bg-white px-2.5 py-1 font-medium text-red-700 hover:bg-red-50"
                                >
                                  Reject
                                </button>
                              )}

                              {p.status === "published" && (
                                <>
                                  <button
                                    type="button"
                                    disabled={busyId === p._id}
                                    onClick={() => handleFeatureToggle(p)}
                                    className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-medium ${
                                      p.featured
                                        ? "border-terracotta-500 bg-terracotta-50 text-terracotta-700"
                                        : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
                                    }`}
                                  >
                                    <Star className="h-3 w-3" aria-hidden="true" />
                                    <span>
                                      {p.featured ? "Featured" : "Feature"}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyId === p._id}
                                    onClick={() => handleAction(p, "unpublish")}
                                    className="rounded border border-stone-300 bg-white px-2.5 py-1 font-medium text-stone-700 hover:bg-stone-100"
                                  >
                                    Unpublish
                                  </button>
                                  {p.purpose === "sell" ? (
                                    <button
                                      type="button"
                                      disabled={busyId === p._id}
                                      onClick={() => handleAction(p, "mark-sold")}
                                      className="rounded border border-stone-300 bg-white px-2.5 py-1 font-medium text-stone-800 hover:bg-stone-100"
                                    >
                                      Mark Sold
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={busyId === p._id}
                                      onClick={() =>
                                        handleAction(p, "mark-rented")
                                      }
                                      className="rounded border border-stone-300 bg-white px-2.5 py-1 font-medium text-stone-800 hover:bg-stone-100"
                                    >
                                      Mark Rented
                                    </button>
                                  )}
                                </>
                              )}

                              <Link
                                href={`/admin/properties/${p._id}/edit`}
                                className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2.5 py-1 font-medium text-stone-800 hover:bg-stone-100"
                              >
                                <Edit3 className="h-3 w-3" aria-hidden="true" />
                                <span>Edit</span>
                              </Link>

                              <button
                                type="button"
                                disabled={busyId === p._id}
                                onClick={() => handleDelete(p)}
                                aria-label={`Delete ${p.title}`}
                                className="rounded border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-stone-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
            properties)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-stone-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-stone-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4">
          <form
            onSubmit={handleRejectSubmit}
            className="w-full max-w-md rounded-md border border-stone-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-stone-900">
                Reject Listing
              </h2>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                aria-label="Close modal"
                className="rounded p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-xs text-stone-600">
              Provide a clear moderation reason for{" "}
              <strong>{rejectTarget.title}</strong>. This message is visible to
              the listing owner.
            </p>
            <textarea
              required
              minLength={5}
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain what needs to be updated before approval..."
              className="mt-4 w-full rounded border border-stone-300 px-3 py-2 text-sm text-stone-900"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded border border-stone-300 px-4 py-2 text-xs font-medium text-stone-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === rejectTarget._id}
                className="rounded bg-red-700 px-4 py-2 text-xs font-medium text-white hover:bg-red-800"
              >
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AdminPropertiesPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-stone-500">Loading...</div>}>
      <AdminPropertiesInner />
    </Suspense>
  );
}
