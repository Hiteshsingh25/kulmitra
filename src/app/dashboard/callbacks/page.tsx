"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  Clock,
  ExternalLink,
  Loader2,
  PhoneCall,
} from "lucide-react";
import { cancelMyCallback, fetchMyCallbacks } from "@/lib/api-client";
import {
  CALLBACK_STATUS_META,
  CALLBACK_TIME_SLOT_LABELS,
  formatDateLabel,
} from "@/lib/formatters";
import { CallbackEnquiryItem, CallbackStatus } from "@/types/marketplace";

const STATUS_TABS: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "requested", label: "Requested" },
  { value: "scheduled", label: "Scheduled" },
  { value: "completed", label: "Completed" },
  { value: "missed", label: "Missed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function DashboardCallbacksPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [callbacks, setCallbacks] = useState<CallbackEnquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadCallbacks = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchMyCallbacks({
        callbackStatus: statusFilter !== "all" ? statusFilter : undefined,
        limit: 50,
      });
      setCallbacks(res.data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to load your callback requests."
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadCallbacks();
  }, [loadCallbacks]);

  const handleCancel = async (item: CallbackEnquiryItem) => {
    if (!item._id) return;
    if (
      !window.confirm(
        `Cancel callback request ${item.enquiryCode}?`
      )
    ) {
      return;
    }

    setBusyId(item._id);
    setErrorMsg(null);
    try {
      await cancelMyCallback(item._id);
      await loadCallbacks();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to cancel callback."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            My Callback Requests
          </h2>
          <p className="mt-1 text-xs text-stone-600">
            Track the status of your callback and property enquiry requests
            submitted with your registered mobile number.
          </p>
        </div>

        <Link
          href="/buy"
          className="inline-flex items-center justify-center rounded bg-forest-700 px-4 py-2 text-xs font-medium text-stone-50 hover:bg-forest-800"
        >
          Browse Properties
        </Link>
      </div>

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

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded border border-red-200 bg-red-50 p-4 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-md border border-stone-200 bg-white py-16 text-sm text-stone-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading callback requests...</span>
        </div>
      ) : callbacks.length === 0 ? (
        <div className="rounded-md border border-stone-200 bg-white px-6 py-14 text-center">
          <PhoneCall
            className="mx-auto h-10 w-10 text-stone-400"
            aria-hidden="true"
          />
          <h3 className="mt-4 font-serif text-2xl font-semibold text-stone-900">
            No callback requests found
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
            Use &ldquo;Request a Callback&rdquo; on any property detail page to
            schedule a call with KulMitra.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {callbacks.map((cb) => {
            const statusMeta =
              CALLBACK_STATUS_META[cb.callbackStatus as CallbackStatus] ||
              CALLBACK_STATUS_META.requested;
            const canCancel =
              cb.contactIntent === "callback" &&
              (cb.callbackStatus === "requested" ||
                cb.callbackStatus === "scheduled");

            return (
              <div
                key={cb._id || cb.enquiryCode}
                className="flex flex-col justify-between gap-4 rounded-md border border-stone-200 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-stone-900 tabular-nums">
                      {cb.enquiryCode}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                    <span className="rounded border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] capitalize text-stone-600">
                      {cb.contactIntent}
                    </span>
                  </div>

                  {cb.propertySnapshot?.title && (
                    <p className="font-serif text-lg font-semibold text-stone-900">
                      {cb.propertySnapshot.title}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
                      <span>
                        {CALLBACK_TIME_SLOT_LABELS[cb.preferredTimeSlot] ||
                          cb.preferredTimeSlot}
                      </span>
                    </span>
                    {cb.preferredDate && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar
                          className="h-3.5 w-3.5 text-stone-400"
                          aria-hidden="true"
                        />
                        <span>Preferred: {formatDateLabel(cb.preferredDate)}</span>
                      </span>
                    )}
                    <span>Requested {formatDateLabel(cb.createdAt)}</span>
                  </div>

                  {cb.scheduledCallbackAt && (
                    <p className="text-xs font-medium text-forest-800">
                      Scheduled for:{" "}
                      {new Date(cb.scheduledCallbackAt).toLocaleString("en-IN")}
                    </p>
                  )}

                  {cb.callbackStatusNote && (
                    <p className="text-xs text-stone-700">
                      <strong>Note:</strong> {cb.callbackStatusNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {cb.propertySnapshot?.slug && (
                    <Link
                      href={`/property/${cb.propertySnapshot.slug}`}
                      className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100"
                    >
                      <span>View Property</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  )}
                  {canCancel && cb._id && (
                    <button
                      type="button"
                      disabled={busyId === cb._id}
                      onClick={() => handleCancel(cb)}
                      className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      {busyId === cb._id ? "Cancelling..." : "Cancel Callback"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
