"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Loader2, Search, X } from "lucide-react";
import {
  addAdminEnquiryNote,
  fetchAdminEnquiries,
  updateAdminEnquiryCallback,
  updateAdminEnquiryStatus,
} from "@/lib/api-client";
import {
  CALLBACK_STATUS_META,
  CALLBACK_TIME_SLOT_LABELS,
  formatDateLabel,
} from "@/lib/formatters";
import {
  CallbackStatus,
  CallbackTimeSlot,
  EnquiryStatus,
  PaginationMeta,
} from "@/types/marketplace";

interface EnquiryRow {
  _id: string;
  enquiryCode: string;
  enquiryType: "property" | "contact";
  contactIntent: string;
  customerName: string;
  mobile: string;
  email?: string;
  message?: string;
  preferredTimeSlot?: CallbackTimeSlot;
  preferredDate?: string;
  callbackStatus?: CallbackStatus;
  scheduledCallbackAt?: string | null;
  callbackStatusNote?: string;
  status: EnquiryStatus;
  propertyId?: string;
  propertySnapshot?: {
    title?: string;
    slug?: string;
    purpose?: string;
    source?: string;
    city?: string;
    locality?: string;
  };
  internalNotes: {
    _id: string;
    note: string;
    createdAt: string;
  }[];
  createdAt: string;
}

const STATUS_BADGE: Record<EnquiryStatus, string> = {
  new: "border-terracotta-500/40 bg-terracotta-50 text-terracotta-700",
  contacted: "border-forest-200 bg-forest-50 text-forest-800",
  follow_up: "border-amber-200 bg-amber-50 text-amber-900",
  closed: "border-stone-300 bg-stone-100 text-stone-700",
  spam: "border-red-200 bg-red-50 text-red-800",
};

function AdminEnquiriesInner() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState(searchParams.get("status") || "all");
  const [enquiryType, setEnquiryType] = useState("all");
  const [purpose, setPurpose] = useState("all");
  const [source, setSource] = useState("all");
  const [contactIntent, setContactIntent] = useState("all");
  const [callbackStatusFilter, setCallbackStatusFilter] = useState("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selected, setSelected] = useState<EnquiryRow | null>(null);
  const [noteText, setNoteText] = useState("");
  const [cbStatusDraft, setCbStatusDraft] = useState<CallbackStatus>("requested");
  const [cbScheduleDraft, setCbScheduleDraft] = useState("");
  const [cbNoteDraft, setCbNoteDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminEnquiries({
        status: status !== "all" ? status : undefined,
        enquiryType: enquiryType !== "all" ? enquiryType : undefined,
        purpose: purpose !== "all" ? purpose : undefined,
        source: source !== "all" ? source : undefined,
        contactIntent: contactIntent !== "all" ? contactIntent : undefined,
        callbackStatus:
          callbackStatusFilter !== "all" ? callbackStatusFilter : undefined,
        q: q.trim() || undefined,
        page,
        limit: 20,
      });
      setEnquiries(res.data);
      setPagination(res.pagination);
      if (selected) {
        const refreshed = res.data.find((e) => e._id === selected._id);
        if (refreshed) setSelected(refreshed);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load enquiries."
      );
    } finally {
      setLoading(false);
    }
  }, [
    status,
    enquiryType,
    purpose,
    source,
    contactIntent,
    callbackStatusFilter,
    q,
    page,
    selected,
  ]);

  useEffect(() => {
    loadEnquiries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, enquiryType, purpose, source, contactIntent, callbackStatusFilter, q, page]);

  useEffect(() => {
    if (!selected) return;
    setCbStatusDraft(selected.callbackStatus || "requested");
    setCbScheduleDraft(
      selected.scheduledCallbackAt
        ? new Date(selected.scheduledCallbackAt).toISOString().slice(0, 16)
        : ""
    );
    setCbNoteDraft(selected.callbackStatusNote || "");
  }, [selected]);

  const handleStatusChange = async (id: string, nextStatus: EnquiryStatus) => {
    setSaving(true);
    try {
      await updateAdminEnquiryStatus(id, nextStatus);
      await loadEnquiries();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Status update failed."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !noteText.trim()) return;
    setSaving(true);
    try {
      await addAdminEnquiryNote(selected._id, noteText.trim());
      setNoteText("");
      await loadEnquiries();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to add note.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateCallback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await updateAdminEnquiryCallback(selected._id, {
        callbackStatus: cbStatusDraft,
        scheduledCallbackAt: cbScheduleDraft
          ? new Date(cbScheduleDraft).toISOString()
          : null,
        callbackStatusNote: cbNoteDraft.trim(),
      });
      await loadEnquiries();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update callback status."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-md border border-stone-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative">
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
            placeholder="Search ID, name, mobile..."
            className="w-full rounded border border-stone-300 py-2 pr-3 pl-9 text-xs text-stone-900"
          />
        </div>
        <select
          aria-label="Enquiry status filter"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="follow_up">Follow Up</option>
          <option value="closed">Closed</option>
          <option value="spam">Spam</option>
        </select>
        <select
          aria-label="Enquiry type filter"
          value={enquiryType}
          onChange={(e) => {
            setEnquiryType(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Types</option>
          <option value="property">Property Enquiries</option>
          <option value="contact">Contact Requests</option>
        </select>
        <select
          aria-label="Property source filter"
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Property Sources</option>
          <option value="kulmitr">KulMitra</option>
          <option value="user">User Listing</option>
        </select>
        <select
          aria-label="Property purpose filter"
          value={purpose}
          onChange={(e) => {
            setPurpose(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Purposes</option>
          <option value="sell">Sell</option>
          <option value="rent">Rent</option>
        </select>
        <select
          aria-label="Intent and callback filter"
          value={
            callbackStatusFilter !== "all"
              ? `cb:${callbackStatusFilter}`
              : contactIntent
          }
          onChange={(e) => {
            const val = e.target.value;
            if (val.startsWith("cb:")) {
              setContactIntent("callback");
              setCallbackStatusFilter(val.slice(3));
            } else {
              setContactIntent(val);
              setCallbackStatusFilter("all");
            }
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Intents / Callbacks</option>
          <option value="callback">Callbacks Only</option>
          <option value="cb:requested">Callback: Requested</option>
          <option value="cb:scheduled">Callback: Scheduled</option>
          <option value="cb:completed">Callback: Completed</option>
          <option value="cb:missed">Callback: Missed</option>
          <option value="cb:cancelled">Callback: Cancelled</option>
        </select>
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

      {/* Table */}
      <div className="overflow-hidden rounded-md border border-stone-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-14 text-sm text-stone-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Loading enquiries...</span>
          </div>
        ) : enquiries.length === 0 ? (
          <p className="py-12 text-center text-sm text-stone-500">
            No enquiries match your filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-600">
                <tr>
                  <th className="px-4 py-3">Enquiry ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Property / Context</th>
                  <th className="px-4 py-3">Source &amp; Purpose</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {enquiries.map((enq) => (
                  <tr key={enq._id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 font-semibold tabular-nums text-stone-900">
                      {enq.enquiryCode}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-stone-900">
                        {enq.customerName}
                      </p>
                      <p className="text-stone-600 tabular-nums">
                        {enq.mobile}
                        {enq.email ? ` • ${enq.email}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {enq.propertySnapshot?.title ? (
                        <>
                          <p className="font-medium text-stone-900">
                            {enq.propertySnapshot.title}
                          </p>
                          <p className="text-stone-500">
                            {enq.propertySnapshot.locality},{" "}
                            {enq.propertySnapshot.city}
                          </p>
                        </>
                      ) : (
                        <span className="capitalize text-stone-600">
                          Contact ({enq.contactIntent})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 capitalize text-stone-700">
                      <p>
                        {enq.propertySnapshot?.source
                          ? `${enq.propertySnapshot.source} / ${enq.propertySnapshot.purpose}`
                          : "General"}
                      </p>
                      {enq.contactIntent === "callback" && (
                        <span
                          className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            CALLBACK_STATUS_META[
                              enq.callbackStatus || "requested"
                            ]?.className
                          }`}
                        >
                          CB:{" "}
                          {
                            CALLBACK_STATUS_META[
                              enq.callbackStatus || "requested"
                            ]?.label
                          }
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Status for ${enq.enquiryCode}`}
                        disabled={saving}
                        value={enq.status}
                        onChange={(e) =>
                          handleStatusChange(
                            enq._id,
                            e.target.value as EnquiryStatus
                          )
                        }
                        className={`rounded border px-2 py-1 text-[11px] font-medium ${
                          STATUS_BADGE[enq.status]
                        }`}
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="follow_up">Follow Up</option>
                        <option value="closed">Closed</option>
                        <option value="spam">Spam</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-600">
                      {formatDateLabel(enq.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(enq)}
                        className="rounded border border-stone-300 bg-white px-2.5 py-1 font-medium text-stone-800 hover:bg-stone-100"
                      >
                        View / Notes ({enq.internalNotes?.length || 0})
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-stone-600">
          <span>
            Page {pagination.page} of {pagination.totalPages}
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

      {/* Detail & Internal Notes Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-md border border-stone-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <div>
                <p className="text-xs font-semibold text-forest-700">
                  {selected.enquiryCode}
                </p>
                <h2 className="font-serif text-2xl font-semibold text-stone-900">
                  {selected.customerName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                className="rounded p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="rounded border border-stone-200 bg-stone-50 p-4 space-y-1.5">
                <p>
                  <strong>Mobile:</strong>{" "}
                  <span className="tabular-nums">{selected.mobile}</span>
                </p>
                <p>
                  <strong>Email:</strong> {selected.email || "—"}
                </p>
                <p>
                  <strong>Intent:</strong>{" "}
                  <span className="capitalize">{selected.contactIntent}</span>
                </p>
                {selected.propertySnapshot?.title && (
                  <p>
                    <strong>Property:</strong> {selected.propertySnapshot.title} (
                    {selected.propertySnapshot.locality},{" "}
                    {selected.propertySnapshot.city})
                  </p>
                )}
                {selected.preferredTimeSlot && (
                  <p>
                    <strong>Preferred Callback Window:</strong>{" "}
                    {CALLBACK_TIME_SLOT_LABELS[selected.preferredTimeSlot] ||
                      selected.preferredTimeSlot}
                    {selected.preferredDate
                      ? ` • ${formatDateLabel(selected.preferredDate)}`
                      : ""}
                  </p>
                )}
                <p className="pt-1 text-stone-700">
                  <strong>Message:</strong>{" "}
                  {selected.message || "No message entered."}
                </p>
              </div>

              {selected.contactIntent === "callback" && (
                <form
                  onSubmit={handleUpdateCallback}
                  className="rounded border border-stone-200 bg-white p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg font-semibold text-stone-900">
                      Callback Schedule &amp; Status
                    </h3>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                        CALLBACK_STATUS_META[
                          selected.callbackStatus || "requested"
                        ]?.className
                      }`}
                    >
                      {
                        CALLBACK_STATUS_META[
                          selected.callbackStatus || "requested"
                        ]?.label
                      }
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-medium text-stone-700">
                        Callback Status
                      </label>
                      <select
                        value={cbStatusDraft}
                        onChange={(e) =>
                          setCbStatusDraft(e.target.value as CallbackStatus)
                        }
                        className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-2 text-xs text-stone-900"
                      >
                        <option value="requested">Requested</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="completed">Completed</option>
                        <option value="missed">Missed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-stone-700">
                        Scheduled Date &amp; Time
                      </label>
                      <input
                        type="datetime-local"
                        value={cbScheduleDraft}
                        onChange={(e) => setCbScheduleDraft(e.target.value)}
                        className="mt-1 w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-stone-700">
                      Customer-Visible Callback Update Note
                    </label>
                    <input
                      type="text"
                      value={cbNoteDraft}
                      onChange={(e) => setCbNoteDraft(e.target.value)}
                      placeholder="e.g. Representative will call at 4:30 PM"
                      maxLength={500}
                      className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded bg-stone-900 px-4 py-2 text-xs font-medium text-stone-50 hover:bg-stone-800 disabled:opacity-60"
                    >
                      Save Callback Update
                    </button>
                  </div>
                </form>
              )}

              <div>
                <h3 className="font-serif text-lg font-semibold text-stone-900">
                  Internal Admin Notes
                </h3>
                <div className="mt-2 space-y-2">
                  {selected.internalNotes.length === 0 ? (
                    <p className="text-stone-500">No internal notes yet.</p>
                  ) : (
                    selected.internalNotes.map((n) => (
                      <div
                        key={n._id}
                        className="rounded border border-stone-200 bg-stone-50/60 p-3"
                      >
                        <p className="text-stone-800">{n.note}</p>
                        <p className="mt-1 text-[10px] text-stone-500">
                          {formatDateLabel(n.createdAt)}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddNote} className="mt-4 space-y-2">
                  <textarea
                    required
                    rows={2}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add internal follow-up note (never exposed publicly)..."
                    className="w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded bg-forest-700 px-4 py-2 text-xs font-medium text-stone-50 hover:bg-forest-800 disabled:opacity-60"
                    >
                      Add Note
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminEnquiriesPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-stone-500">Loading...</div>}>
      <AdminEnquiriesInner />
    </Suspense>
  );
}
