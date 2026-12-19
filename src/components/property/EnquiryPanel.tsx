"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MessageSquare,
  PhoneCall,
} from "lucide-react";
import { submitPropertyEnquiry } from "@/lib/api-client";
import { SUPPORTED_COUNTRY_CODES, validateMobileNumber } from "@/lib/phone";

interface EnquiryPanelProps {
  propertyId: string;
  sourceLabel: "KulMitra" | "User Listing";
}

export function EnquiryPanel({
  propertyId,
  sourceLabel,
}: EnquiryPanelProps) {
  const [intent, setIntent] = useState<"callback" | "contact">("callback");
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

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
      });

      setSuccessMsg(res.message);
      setName("");
      setMobileNumber("");
      setEmail("");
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

  return (
    <aside
      aria-label="Property enquiry form"
      className="rounded-md border border-stone-200 bg-white p-6"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
        Enquire via KulMitra
      </p>
      <h2 className="mt-1.5 font-serif text-2xl font-semibold text-stone-900">
        Interested in this property?
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
        Enquiries for this {sourceLabel.toLowerCase()} are coordinated by the
        KulMitra team. Private owner contact numbers are not exposed publicly.
      </p>

      <div
        className="mt-5 grid grid-cols-2 gap-2 rounded bg-stone-100 p-1"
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
          className={`inline-flex items-center justify-center gap-1.5 rounded px-3 py-2 text-xs font-medium transition-colors ${
            intent === "callback"
              ? "bg-white text-stone-900 shadow-sm"
              : "text-stone-600 hover:text-stone-900"
          }`}
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Request a Callback</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={intent === "contact"}
          onClick={() => {
            setIntent("contact");
            setErrorMsg(null);
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded px-3 py-2 text-xs font-medium transition-colors ${
            intent === "contact"
              ? "bg-white text-stone-900 shadow-sm"
              : "text-stone-600 hover:text-stone-900"
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Send Message</span>
        </button>
      </div>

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

        <div>
          <label
            htmlFor="enquiry-email"
            className="block text-xs font-medium text-stone-700"
          >
            Email <span className="font-normal text-stone-500">(Optional)</span>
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
                ? "Preferred time to call or questions about a site visit..."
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
            className="flex items-start gap-2 rounded border border-forest-200 bg-forest-50 p-3 text-xs text-forest-800"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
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
    </aside>
  );
}
