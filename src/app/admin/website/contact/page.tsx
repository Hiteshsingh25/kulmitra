"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import {
  fetchAdminWebsiteSettings,
  updateAdminWebsiteSettings,
} from "@/lib/api-client";
import { WebsiteSettingsDoc } from "@/types/marketplace";

export default function AdminWebsiteContactPage() {
  const [contact, setContact] = useState<WebsiteSettingsDoc["contact"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminWebsiteSettings()
      .then((s) => setContact(s.contact))
      .catch((err) =>
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load contact information."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await updateAdminWebsiteSettings({ contact });
      setContact(updated.data.settings.contact);
      setSuccessMsg(
        "Contact details updated across the public Header, Footer, Contact Us page, and Property CTA blocks."
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save contact information."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading || !contact) {
    return (
      <div className="flex items-center justify-center py-20 text-stone-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading Contact Details...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
            Website Management · Contact Details
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-stone-900">
            Contact Information Management
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Single source of truth for KulMitra office phones, WhatsApp, email, address, hours,
            and social media URLs.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-md bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Contact Details
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 rounded-lg border border-stone-200 bg-white p-6 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-stone-700">Business Name</label>
          <input
            type="text"
            required
            value={contact.businessName}
            onChange={(e) => setContact({ ...contact, businessName: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">Email Address</label>
          <input
            type="email"
            value={contact.email}
            onChange={(e) => setContact({ ...contact, email: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">
            Primary Mobile Number
          </label>
          <input
            type="text"
            value={contact.primaryPhone}
            onChange={(e) => setContact({ ...contact, primaryPhone: e.target.value })}
            placeholder="+91 98290 XXXXX"
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">
            Alternate Mobile Number
          </label>
          <input
            type="text"
            value={contact.alternatePhone}
            onChange={(e) => setContact({ ...contact, alternatePhone: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">WhatsApp Number</label>
          <input
            type="text"
            value={contact.whatsappNumber}
            onChange={(e) => setContact({ ...contact, whatsappNumber: e.target.value })}
            placeholder="+91 98290 XXXXX"
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">Business Hours</label>
          <input
            type="text"
            value={contact.businessHours}
            onChange={(e) => setContact({ ...contact, businessHours: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-stone-700">Office Address</label>
          <input
            type="text"
            value={contact.officeAddress}
            onChange={(e) => setContact({ ...contact, officeAddress: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">City</label>
          <input
            type="text"
            value={contact.city}
            onChange={(e) => setContact({ ...contact, city: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">State</label>
          <input
            type="text"
            value={contact.state}
            onChange={(e) => setContact({ ...contact, state: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-stone-700">Google Maps Link</label>
          <input
            type="url"
            value={contact.googleMapsUrl}
            onChange={(e) => setContact({ ...contact, googleMapsUrl: e.target.value })}
            placeholder="https://maps.google.com/..."
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="rounded-lg border border-stone-200 bg-white p-6">
        <h2 className="mb-4 font-serif text-xl font-semibold text-stone-900">
          Social Media Links
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(["facebook", "instagram", "linkedin", "youtube", "x"] as const).map((platform) => (
            <div key={platform}>
              <label className="block text-xs font-semibold capitalize text-stone-700">
                {platform === "x" ? "X (Twitter)" : platform} URL
              </label>
              <input
                type="url"
                value={contact.socialLinks?.[platform] || ""}
                onChange={(e) =>
                  setContact({
                    ...contact,
                    socialLinks: {
                      ...contact.socialLinks,
                      [platform]: e.target.value,
                    },
                  })
                }
                placeholder={`https://${platform}.com/...`}
                className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
