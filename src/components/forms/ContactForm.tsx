"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { submitContactRequest } from "@/lib/api-client";
import { SUPPORTED_COUNTRY_CODES, validateMobileNumber } from "@/lib/phone";

const ENQUIRY_TYPES: {
  value: "buying" | "renting" | "selling" | "general";
  label: string;
}[] = [
  { value: "buying", label: "Buying a property" },
  { value: "renting", label: "Renting a property" },
  { value: "selling", label: "Selling / listing a property" },
  { value: "general", label: "General enquiry" },
];

export function ContactForm() {
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [intent, setIntent] = useState<
    "buying" | "renting" | "selling" | "general"
  >("buying");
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

    if (message.trim().length < 5) {
      setErrorMsg("Please enter a brief message (at least 5 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitContactRequest({
        customerName: name.trim(),
        mobile: `${countryCode}${mobileNumber.replace(/\D/g, "")}`,
        email: email.trim() || undefined,
        contactIntent: intent,
        message: message.trim(),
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
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-md border border-stone-200 bg-white p-6 sm:p-8"
    >
      <h2 className="font-serif text-2xl font-semibold text-stone-900">
        Send us a message
      </h2>
      <p className="mt-1.5 text-sm text-stone-600">
        Share what you are looking for and our team will follow up with relevant
        next steps.
      </p>

      <div className="mt-6 space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-name"
              className="block text-xs font-medium text-stone-700"
            >
              Full Name <span className="text-terracotta-600">*</span>
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="contact-enquiry-type"
              className="block text-xs font-medium text-stone-700"
            >
              Enquiry Type <span className="text-terracotta-600">*</span>
            </label>
            <select
              id="contact-enquiry-type"
              value={intent}
              onChange={(e) =>
                setIntent(
                  e.target.value as "buying" | "renting" | "selling" | "general"
                )
              }
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            >
              {ENQUIRY_TYPES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-mobile"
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
                id="contact-mobile"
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
              htmlFor="contact-email"
              className="block text-xs font-medium text-stone-700"
            >
              Email Address{" "}
              <span className="font-normal text-stone-500">(Optional)</span>
            </label>
            <input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="contact-message"
            className="block text-xs font-medium text-stone-700"
          >
            Message <span className="text-terracotta-600">*</span>
          </label>
          <textarea
            id="contact-message"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share your preferred city, property type, budget range, or question..."
            className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="flex items-start gap-2 rounded border border-forest-200 bg-forest-50 p-3.5 text-sm text-forest-800"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded bg-forest-700 px-6 py-3 text-sm font-medium text-stone-50 transition-colors hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{submitting ? "Submitting..." : "Submit Enquiry"}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
