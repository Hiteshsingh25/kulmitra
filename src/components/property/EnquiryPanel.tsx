"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  PhoneCall,
  Search,
} from "lucide-react";
import { PropertyChatWidget } from "@/components/property/PropertyChatWidget";
import {
  fetchCurrentUser,
  submitPropertyEnquiry,
  trackCallbackRequest,
} from "@/lib/api-client";
import {
  CALLBACK_STATUS_META,
  CALLBACK_TIME_SLOT_LABELS,
  formatDateLabel,
} from "@/lib/formatters";
import { SUPPORTED_COUNTRY_CODES, validateMobileNumber } from "@/lib/phone";
import {
  CallbackEnquiryItem,
  CallbackTimeSlot,
  UserProfile,
} from "@/types/marketplace";

interface EnquiryPanelProps {
  propertyId: string;
  propertySlug?: string;
  shareToken?: string;
  sourceLabel: "KulMitra" | "User Listing";
}

function splitMobileForInput(mobile?: string | null): {
  countryCode: string;
  national: string;
} {
  if (!mobile) return { countryCode: "+91", national: "" };
  const match = SUPPORTED_COUNTRY_CODES.find((c) => mobile.startsWith(c.code));
  if (match) {
    return {
      countryCode: match.code,
      national: mobile.slice(match.code.length).replace(/\D/g, ""),
    };
  }
  return { countryCode: "+91", national: mobile.replace(/\D/g, "") };
}

export function EnquiryPanel({
  propertyId,
  propertySlug = "",
  shareToken,
  sourceLabel,
}: EnquiryPanelProps) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [intent, setIntent] = useState<"callback" | "contact" | "track">(
    "callback"
  );
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [preferredTimeSlot, setPreferredTimeSlot] =
    useState<CallbackTimeSlot>("anytime");
  const [preferredDate, setPreferredDate] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [lastRefCode, setLastRefCode] = useState<string | null>(null);

  // Callback tracking state
  const [trackCode, setTrackCode] = useState("");
  const [trackCountryCode, setTrackCountryCode] = useState("+91");
  const [trackMobile, setTrackMobile] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackedResult, setTrackedResult] =
    useState<CallbackEnquiryItem | null>(null);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((u) => {
        if (!active) return;
        setUser(u);
        if (u.name) setName((prev) => prev || u.name);
        if (u.email) setEmail((prev) => prev || u.email || "");
        if (u.mobile) {
          const parsed = splitMobileForInput(u.mobile);
          setCountryCode(parsed.countryCode);
          setMobileNumber((prev) => prev || parsed.national);
          setTrackCountryCode(parsed.countryCode);
          setTrackMobile((prev) => prev || parsed.national);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const todayIso = new Date().toISOString().split("T")[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (intent === "track") return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setLastRefCode(null);

    if (name.trim().length < 2) {
      setErrorMsg("Please enter your full name (at least 2 characters).");
      return;
    }

    const mobileErr = validateMobileNumber(mobileNumber, countryCode);
    if (mobileErr) {
      setErrorMsg(mobileErr);
      return;
    }

    setSubmitting(true);
    try {
      const normalizedMobile = `${countryCode}${mobileNumber.replace(/\D/g, "")}`;
      const res = await submitPropertyEnquiry({
        propertyId,
        customerName: name.trim(),
        mobile: normalizedMobile,
        email: email.trim() || undefined,
        message: message.trim() || undefined,
        contactIntent: intent,
        preferredTimeSlot: intent === "callback" ? preferredTimeSlot : undefined,
        preferredDate:
          intent === "callback" && preferredDate ? preferredDate : undefined,
        shareToken,
      });

      setSuccessMsg(res.message);
      setLastRefCode(res.data.enquiryCode);
      setTrackCode(res.data.enquiryCode);
      setTrackCountryCode(countryCode);
      setTrackMobile(mobileNumber.replace(/\D/g, ""));
      setMessage("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to submit your enquiry right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    setTrackedResult(null);

    if (!trackCode.trim()) {
      setTrackError("Please enter your callback reference code (e.g., KM-ENQ-123456).");
      return;
    }

    const mobileErr = validateMobileNumber(trackMobile, trackCountryCode);
    if (mobileErr) {
      setTrackError(mobileErr);
      return;
    }

    setTracking(true);
    try {
      const normalizedMobile = `${trackCountryCode}${trackMobile.replace(/\D/g, "")}`;
      const res = await trackCallbackRequest({
        enquiryCode: trackCode.trim(),
        mobile: normalizedMobile,
      });
      setTrackedResult(res.data.enquiry);
    } catch (err) {
      setTrackError(
        err instanceof Error
          ? err.message
          : "No matching callback request found."
      );
    } finally {
      setTracking(false);
    }
  };

  return (
    <div className="space-y-5">
      <aside
        aria-label="Property enquiry and callback form"
        className="rounded-md border border-stone-200 bg-white p-6"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
          Enquire via KulMitra
        </p>
        <h2 className="mt-1.5 font-serif text-2xl font-semibold text-stone-900">
          Interested in this property?
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          Callbacks and enquiries for this {sourceLabel.toLowerCase()} are
          coordinated by the KulMitra team. Private owner contact numbers are
          never exposed publicly.
        </p>

        <div
          className="mt-5 grid grid-cols-3 gap-1.5 rounded bg-stone-100 p-1"
          role="tablist"
          aria-label="Enquiry type"
        >
          <button
            type="button"
            role="tab"
            aria-selected={intent === "callback"}
            onClick={() => {
              setIntent("callback");
              setErrorMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1 rounded px-2 py-2 text-[11px] font-medium transition-colors ${
              intent === "callback"
                ? "bg-white text-stone-900 shadow-sm"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Callback</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={intent === "contact"}
            onClick={() => {
              setIntent("contact");
              setErrorMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1 rounded px-2 py-2 text-[11px] font-medium transition-colors ${
              intent === "contact"
                ? "bg-white text-stone-900 shadow-sm"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Enquiry</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={intent === "track"}
            onClick={() => {
              setIntent("track");
              setTrackError(null);
            }}
            className={`inline-flex items-center justify-center gap-1 rounded px-2 py-2 text-[11px] font-medium transition-colors ${
              intent === "track"
                ? "bg-white text-stone-900 shadow-sm"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Track</span>
          </button>
        </div>

        {intent === "track" ? (
          <form onSubmit={handleTrackSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="track-code"
                className="block text-xs font-medium text-stone-700"
              >
                Reference Code <span className="text-terracotta-600">*</span>
              </label>
              <input
                id="track-code"
                type="text"
                required
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="e.g. KM-ENQ-123456"
                className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm uppercase text-stone-900 placeholder:normal-case placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="track-mobile"
                className="block text-xs font-medium text-stone-700"
              >
                Registered Mobile Number{" "}
                <span className="text-terracotta-600">*</span>
              </label>
              <div className="mt-1.5 flex gap-2">
                <select
                  aria-label="Country code"
                  value={trackCountryCode}
                  onChange={(e) => setTrackCountryCode(e.target.value)}
                  className="w-24 shrink-0 rounded border border-stone-300 bg-stone-50/50 px-2 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
                >
                  {SUPPORTED_COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
                <input
                  id="track-mobile"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={trackMobile}
                  onChange={(e) => setTrackMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
                />
              </div>
            </div>

            {trackError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{trackError}</span>
              </div>
            )}

            {trackedResult && (
              <div className="rounded border border-stone-200 bg-stone-50 p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-stone-900 tabular-nums">
                    {trackedResult.enquiryCode}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                      CALLBACK_STATUS_META[trackedResult.callbackStatus]
                        ?.className || CALLBACK_STATUS_META.requested.className
                    }`}
                  >
                    {CALLBACK_STATUS_META[trackedResult.callbackStatus]?.label ||
                      trackedResult.callbackStatus}
                  </span>
                </div>
                {trackedResult.propertySnapshot?.title && (
                  <p className="text-stone-700">
                    <strong>Property:</strong>{" "}
                    {trackedResult.propertySnapshot.title}
                  </p>
                )}
                <p className="text-stone-600">
                  <strong>Preferred Slot:</strong>{" "}
                  {CALLBACK_TIME_SLOT_LABELS[trackedResult.preferredTimeSlot] ||
                    trackedResult.preferredTimeSlot}
                  {trackedResult.preferredDate
                    ? ` (${formatDateLabel(trackedResult.preferredDate)})`
                    : ""}
                </p>
                {trackedResult.scheduledCallbackAt && (
                  <p className="text-forest-800 font-medium">
                    <strong>Scheduled Call:</strong>{" "}
                    {new Date(
                      trackedResult.scheduledCallbackAt
                    ).toLocaleString("en-IN")}
                  </p>
                )}
                {trackedResult.callbackStatusNote && (
                  <p className="text-stone-700">
                    <strong>Update:</strong> {trackedResult.callbackStatusNote}
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={tracking}
              className="inline-flex w-full items-center justify-center gap-2 rounded bg-stone-900 px-5 py-3 text-sm font-medium text-stone-50 transition-colors hover:bg-stone-800 disabled:opacity-60"
            >
              {tracking && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>{tracking ? "Checking..." : "Check Callback Status"}</span>
            </button>

            {user && (
              <p className="text-center text-[11px] text-stone-500">
                Or view all your requests in{" "}
                <Link
                  href="/dashboard/callbacks"
                  className="font-semibold text-forest-700 hover:underline"
                >
                  My Callbacks
                </Link>
              </p>
            )}
          </form>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="enquiry-name"
                className="block text-xs font-medium text-stone-700"
              >
                Your Name <span className="text-terracotta-600">*</span>
              </label>
              <input
                id="enquiry-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="enquiry-mobile"
                className="block text-xs font-medium text-stone-700"
              >
                Mobile Number <span className="text-terracotta-600">*</span>
              </label>
              <div className="mt-1.5 flex gap-2">
                <select
                  aria-label="Country code"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="w-24 shrink-0 rounded border border-stone-300 bg-stone-50/50 px-2 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
                >
                  {SUPPORTED_COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
                <input
                  id="enquiry-mobile"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
                />
              </div>
            </div>

            {intent === "callback" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="callback-time-slot"
                    className="flex items-center gap-1 text-xs font-medium text-stone-700"
                  >
                    <Clock className="h-3 w-3 text-stone-400" aria-hidden="true" />
                    <span>Preferred Time</span>
                  </label>
                  <select
                    id="callback-time-slot"
                    value={preferredTimeSlot}
                    onChange={(e) =>
                      setPreferredTimeSlot(e.target.value as CallbackTimeSlot)
                    }
                    className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-2.5 py-2.5 text-xs text-stone-900 focus:border-forest-700 focus:bg-white"
                  >
                    {(
                      Object.keys(CALLBACK_TIME_SLOT_LABELS) as CallbackTimeSlot[]
                    ).map((slot) => (
                      <option key={slot} value={slot}>
                        {CALLBACK_TIME_SLOT_LABELS[slot]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="callback-date"
                    className="flex items-center gap-1 text-xs font-medium text-stone-700"
                  >
                    <Calendar
                      className="h-3 w-3 text-stone-400"
                      aria-hidden="true"
                    />
                    <span>Preferred Date</span>
                  </label>
                  <input
                    id="callback-date"
                    type="date"
                    min={todayIso}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-2.5 py-2 text-xs text-stone-900 focus:border-forest-700 focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="enquiry-email"
                className="block text-xs font-medium text-stone-700"
              >
                Email{" "}
                <span className="font-normal text-stone-500">(Optional)</span>
              </label>
              <input
                id="enquiry-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="enquiry-message"
                className="block text-xs font-medium text-stone-700"
              >
                Message{" "}
                <span className="font-normal text-stone-500">(Optional)</span>
              </label>
              <textarea
                id="enquiry-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  intent === "callback"
                    ? "Questions about pricing, site visit, or availability..."
                    : "Share what you would like to know about this property..."
                }
                className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="space-y-2 rounded border border-forest-200 bg-forest-50 p-3 text-xs text-forest-800"
              >
                <div className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{successMsg}</span>
                </div>
                {lastRefCode && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIntent("track")}
                      className="font-semibold text-forest-800 underline underline-offset-2"
                    >
                      Track status ({lastRefCode})
                    </button>
                    {user && (
                      <Link
                        href="/dashboard/callbacks"
                        className="font-semibold text-forest-800 underline underline-offset-2"
                      >
                        View in My Callbacks
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded bg-forest-700 px-5 py-3 text-sm font-medium text-stone-50 transition-colors hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {submitting
                  ? "Submitting..."
                  : intent === "callback"
                    ? "Request a Callback"
                    : "Send Enquiry"}
              </span>
            </button>
          </form>
        )}
      </aside>

      <PropertyChatWidget
        propertyId={propertyId}
        propertySlug={propertySlug}
        shareToken={shareToken}
        sourceLabel={sourceLabel}
      />
    </div>
  );
}
