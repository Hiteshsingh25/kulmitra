"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  Building2,
  Check,
  Copy,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteMyProperty,
  fetchMyProperties,
  fetchUserDashboardCounts,
  generatePropertyShareLink,
  updatePropertyShareSettings,
} from "@/lib/api-client";
import { ShareLinkPanel } from "@/components/property/ShareLinkPanel";
import {
  formatDateLabel,
  formatOwnedPropertyPrice,
  LISTER_ROLE_LABELS,
  PROPERTY_STATUS_META,
  PURPOSE_LABELS,
} from "@/lib/formatters";
import {
  OwnedProperty,
  PropertyStatus,
  UserDashboardCounts,
} from "@/types/marketplace";

const STATUS_TABS: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unlisted", label: "Share Link Only" },
  { value: "pending", label: "Pending" },
  { value: "published", label: "Published" },
  { value: "rejected", label: "Rejected" },
  { value: "inactive", label: "Inactive" },
  { value: "sold", label: "Sold" },
  { value: "rented", label: "Rented" },
];

export default function UserDashboardPage() {
  const [counts, setCounts] = useState<UserDashboardCounts | null>(null);
  const [properties, setProperties] = useState<OwnedProperty[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareModalProp, setShareModalProp] = useState<OwnedProperty | null>(
    null
  );
  const [shareBusy, setShareBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [c, list] = await Promise.all([
        fetchUserDashboardCounts(),
        fetchMyProperties({
          status: statusFilter !== "all" ? statusFilter : undefined,
          limit: 50,
        }),
      ]);
      setCounts(c);
      setProperties(list.data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to load your properties."
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async (prop: OwnedProperty) => {
    const confirmed = window.confirm(
      `Remove "${prop.title}" from your listings? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(prop._id);
    try {
      await deleteMyProperty(prop._id);
      await loadData();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to delete listing."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const summaryCards: { label: string; value: number }[] = counts
    ? [
        { label: "Total Listings", value: counts.total },
        { label: "Share Only", value: counts.unlisted || 0 },
        { label: "Pending", value: counts.pending },
        { label: "Published", value: counts.published },
        { label: "Rejected", value: counts.rejected },
        { label: "Inactive", value: counts.inactive },
        { label: "Sold", value: counts.sold },
        { label: "Rented", value: counts.rented },
      ]
    : [];

  const handleQuickCopyShare = async (prop: OwnedProperty) => {
    setErrorMsg(null);
    let token = prop.shareToken;
    if (!token || prop.shareEnabled === false) {
      setShareBusy(true);
      try {
        const res = await generatePropertyShareLink(prop._id, false);
        token = res.data.shareToken;
        setProperties((prev) =>
          prev.map((p) =>
            p._id === prop._id
              ? { ...p, shareToken: token, shareEnabled: true }
              : p
          )
        );
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to generate share link."
        );
        setShareBusy(false);
        return;
      } finally {
        setShareBusy(false);
      }
    }

    const fullUrl = `${window.location.origin}/share/${token}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(prop._id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setShareModalProp({ ...prop, shareToken: token, shareEnabled: true });
    }
  };

  const handleOpenShareModal = async (prop: OwnedProperty) => {
    if (!prop.shareToken) {
      setShareBusy(true);
      try {
        const res = await generatePropertyShareLink(prop._id, false);
        const updated = {
          ...prop,
          shareToken: res.data.shareToken,
          shareEnabled: res.data.shareEnabled,
        };
        setProperties((prev) =>
          prev.map((p) => (p._id === prop._id ? updated : p))
        );
        setShareModalProp(updated);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to generate share link."
        );
      } finally {
        setShareBusy(false);
      }
      return;
    }
    setShareModalProp(prop);
  };

  const handleUpdateShareSetting = async (
    payload: {
      shareEnabled?: boolean;
      showListerContactOnShare?: boolean;
      regenerateToken?: boolean;
    }
  ) => {
    if (!shareModalProp) return;
    setShareBusy(true);
    setErrorMsg(null);
    try {
      const res = await updatePropertyShareSettings(shareModalProp._id, payload);
      const updated = res.data.property;
      setShareModalProp(updated);
      setProperties((prev) =>
        prev.map((p) => (p._id === updated._id ? updated : p))
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to update share settings."
      );
    } finally {
      setShareBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Summary KPIs */}
      {counts && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {summaryCards.map((card) => (
            <div
              key={card.label}
              className="rounded-md border border-stone-200 bg-white p-4"
            >
              <p className="text-xs font-medium text-stone-500">{card.label}</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-stone-900 tabular-nums">
                {card.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Filter Tabs & Add CTA */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab.value
                  ? "bg-stone-900 text-stone-50"
                  : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link
          href="/dashboard/properties/new"
          className="inline-flex items-center justify-center gap-1.5 rounded bg-forest-700 px-4 py-2.5 text-sm font-medium text-stone-50 hover:bg-forest-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Property</span>
        </Link>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-stone-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading your listings...</span>
        </div>
      ) : properties.length === 0 ? (
        <div className="rounded-md border border-stone-200 bg-white px-6 py-14 text-center">
          <Building2
            className="mx-auto h-10 w-10 text-stone-400"
            aria-hidden="true"
          />
          <h2 className="mt-4 font-serif text-2xl font-semibold text-stone-900">
            No properties in this view
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
            Submit a property for sale or rent. New submissions appear under
            Pending until reviewed by the KulMitra Super Admin.
          </p>
          <Link
            href="/dashboard/properties/new"
            className="mt-6 inline-flex items-center gap-2 rounded bg-forest-700 px-5 py-2.5 text-sm font-medium text-stone-50 hover:bg-forest-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Submit Your First Property</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {properties.map((prop) => {
            const statusMeta =
              PROPERTY_STATUS_META[prop.status as PropertyStatus] ||
              PROPERTY_STATUS_META.pending;
            const thumb = prop.images?.[0]?.url;
            const location = [
              prop.locationSnapshot?.locality,
              prop.locationSnapshot?.city,
            ]
              .filter(Boolean)
              .join(", ");

            return (
              <article
                key={prop._id}
                className="flex flex-col justify-between gap-5 rounded-md border border-stone-200 bg-white p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="relative h-28 w-full shrink-0 overflow-hidden rounded border border-stone-200 bg-stone-100 sm:w-40">
                    {thumb ? (
                      <Image
                        src={thumb}
                        alt={prop.title}
                        width={240}
                        height={150}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-stone-400">
                        <Building2 className="h-6 w-6" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded border px-2 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                      <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700">
                        {PURPOSE_LABELS[prop.purpose]}
                      </span>
                      {prop.listerRole && (
                        <span className="rounded border border-terracotta-500/30 bg-terracotta-50 px-2 py-0.5 text-[11px] font-medium text-terracotta-700">
                          {LISTER_ROLE_LABELS[prop.listerRole]}
                        </span>
                      )}
                      <span className="text-xs text-stone-500">
                        Updated {formatDateLabel(prop.updatedAt)}
                      </span>
                    </div>

                    <h2 className="mt-1.5 font-serif text-xl font-semibold text-stone-900">
                      {prop.status === "published" ? (
                        <Link
                          href={`/property/${prop.slug}`}
                          className="hover:text-forest-700"
                        >
                          {prop.title}
                        </Link>
                      ) : (
                        prop.title
                      )}
                    </h2>

                    <p className="mt-1 text-sm font-semibold text-stone-800 tabular-nums">
                      {formatOwnedPropertyPrice(prop)}{" "}
                      <span className="font-normal text-stone-500">
                        &bull; {location}
                      </span>
                    </p>

                    {prop.status === "rejected" && prop.rejectionReason && (
                      <p className="mt-2 rounded border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-800">
                        <strong>Moderation note:</strong> {prop.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-center">
                  {prop.status !== "rejected" && prop.status !== "inactive" && (
                    <>
                      <button
                        type="button"
                        disabled={shareBusy}
                        onClick={() => handleQuickCopyShare(prop)}
                        className="inline-flex items-center gap-1.5 rounded border border-forest-700 bg-forest-50 px-3 py-2 text-xs font-semibold text-forest-800 hover:bg-forest-100 disabled:opacity-50"
                      >
                        {copiedId === prop._id ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={shareBusy}
                        onClick={() => handleOpenShareModal(prop)}
                        className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100 disabled:opacity-50"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Share</span>
                      </button>
                    </>
                  )}
                  {prop.status !== "sold" && prop.status !== "rented" && (
                    <Link
                      href={`/dashboard/properties/${prop._id}/edit`}
                      className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    disabled={deletingId === prop._id}
                    onClick={() => handleDelete(prop)}
                    className="inline-flex items-center gap-1.5 rounded border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {deletingId === prop._id ? "Deleting..." : "Delete"}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Share Settings Modal */}
      {shareModalProp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-md border border-stone-200 bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
                  Property Share Settings
                </p>
                <h2 className="mt-0.5 font-serif text-xl font-semibold text-stone-900">
                  {shareModalProp.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShareModalProp(null)}
                aria-label="Close share modal"
                className="rounded p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {shareModalProp.shareToken &&
            shareModalProp.shareEnabled !== false ? (
              <ShareLinkPanel
                shareToken={shareModalProp.shareToken}
                propertyTitle={shareModalProp.title}
                listOnMarketplace={shareModalProp.listOnMarketplace !== false}
              />
            ) : (
              <div className="rounded border border-stone-200 bg-stone-50 p-4 text-xs text-stone-600">
                Share link is currently disabled for this property.
              </div>
            )}

            <div className="space-y-3 rounded border border-stone-200 bg-stone-50/70 p-4 text-xs">
              <label className="flex items-center justify-between gap-3">
                <span className="font-medium text-stone-800">
                  Enable shareable link (`/share/...`)
                </span>
                <input
                  type="checkbox"
                  disabled={shareBusy}
                  checked={shareModalProp.shareEnabled !== false}
                  onChange={(e) =>
                    handleUpdateShareSetting({ shareEnabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-stone-300 text-forest-700"
                />
              </label>

              <label className="flex items-center justify-between gap-3">
                <span className="font-medium text-stone-800">
                  Show my contact card on shared link page
                </span>
                <input
                  type="checkbox"
                  disabled={shareBusy}
                  checked={Boolean(shareModalProp.showListerContactOnShare)}
                  onChange={(e) =>
                    handleUpdateShareSetting({
                      showListerContactOnShare: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-stone-300 text-forest-700"
                />
              </label>

              <div className="flex items-center justify-between pt-2 border-t border-stone-200">
                <span className="text-stone-500">
                  Need to revoke the old link and create a new URL?
                </span>
                <button
                  type="button"
                  disabled={shareBusy}
                  onClick={() =>
                    handleUpdateShareSetting({
                      regenerateToken: true,
                      shareEnabled: true,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-3 py-1.5 font-medium text-stone-800 hover:bg-stone-100 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Regenerate Link</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
