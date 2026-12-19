"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { submitContactRequest } from "@/lib/api-client";
import { validateMobileNumber } from "@/lib/phone";
import { HeroLeadFormConfig } from "@/types/marketplace";

interface HeroLeadFormProps {
  config: HeroLeadFormConfig;
  isPreview?: boolean;
  borderRadiusClass?: string;
}

export function HeroLeadForm({
  config,
  isPreview = false,
  borderRadiusClass = "rounded-md",
}: HeroLeadFormProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!config?.enabled) return null;

  const activeFields = (config.fields || [])
    .filter((f) => f.enabled)
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const widthClass =
    config.width === "sm"
      ? "max-w-sm"
      : config.width === "lg"
        ? "max-w-xl"
        : "max-w-md";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (isPreview) {
      setSuccessMsg(
        config.successMessage ||
          "Preview mode: Form submissions route to KulMitra Enquiries once published."
      );
      return;
    }

    for (const f of activeFields) {
      const val = (values[f.key] || "").trim();
      if (f.required && !val) {
        setErrorMsg(`${f.label} is required.`);
        return;
      }
    }

    const nameVal = (values.name || "").trim() || "Website Visitor";
    const mobileVal = (values.mobile || "").trim();
    if (mobileVal) {
      const err = validateMobileNumber(mobileVal, "+91");
      if (err) {
        setErrorMsg(err);
        return;
      }
    } else {
      setErrorMsg("Mobile number is required so our team can contact you.");
      return;
    }

    setSubmitting(true);
    try {
      const reqText = (values.propertyRequirement || "").trim();
      const locText = (values.preferredLocation || "").trim();
      const msgText = (values.message || "").trim();
      const intent = reqText.toLowerCase().includes("rent")
        ? "renting"
        : reqText.toLowerCase().includes("buy")
          ? "buying"
          : "general";

      await submitContactRequest({
        customerName: nameVal,
        mobile: mobileVal.startsWith("+")
          ? mobileVal
          : `+91${mobileVal.replace(/\D/g, "")}`,
        email: (values.email || "").trim() || undefined,
        contactIntent: intent,
        propertyRequirement: reqText || undefined,
        preferredLocation: locText || undefined,
        message: msgText || "Submitted via Homepage Hero Lead Form",
      });

      setSuccessMsg(
        config.successMessage ||
          "Thank you. Your enquiry has been received by the KulMitra team."
      );
      setValues({});
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to submit your enquiry right now."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`w-full ${widthClass} ${borderRadiusClass} border border-stone-200 bg-white p-5 text-stone-900 shadow-md sm:p-6`}
    >
      {config.title && (
        <h2 className="font-serif text-xl font-semibold text-stone-900 sm:text-2xl">
          {config.title}
        </h2>
      )}
      {config.description && (
        <p className="mt-1 text-xs leading-relaxed text-stone-600">
          {config.description}
        </p>
      )}

      <div className="mt-4 space-y-3">
        {activeFields.map((field) => (
          <div key={field.key}>
            <label
              htmlFor={`hero-lead-${field.key}`}
              className="block text-xs font-medium text-stone-700"
            >
              {field.label}{" "}
              {field.required && <span className="text-terracotta-600">*</span>}
            </label>
            {field.key === "message" ? (
              <textarea
                id={`hero-lead-${field.key}`}
                rows={2}
                required={field.required}
                value={values[field.key] || ""}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                placeholder={field.placeholder}
                className="mt-1 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2 text-xs text-stone-900 focus:border-forest-700 focus:bg-white"
              />
            ) : (
              <input
                id={`hero-lead-${field.key}`}
                type={
                  field.key === "email"
                    ? "email"
                    : field.key === "mobile"
                      ? "tel"
                      : "text"
                }
                required={field.required}
                value={values[field.key] || ""}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                placeholder={field.placeholder}
                className="mt-1 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2 text-xs text-stone-900 focus:border-forest-700 focus:bg-white"
              />
            )}
          </div>
        ))}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="mt-3 flex items-start gap-2 rounded border border-forest-200 bg-forest-50 p-2.5 text-xs text-forest-800"
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded bg-forest-700 px-4 py-2.5 text-xs font-semibold text-stone-50 transition-colors hover:bg-forest-800 disabled:opacity-60"
      >
        {submitting && (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        )}
        <span>{submitting ? "Submitting..." : config.submitButtonText || "Submit"}</span>
      </button>
    </form>
  );
}
