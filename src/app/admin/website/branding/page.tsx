"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { AlertCircle, CheckCircle2, ImageIcon, Loader2, Save } from "lucide-react";
import {
  fetchAdminWebsiteSettings,
  updateAdminWebsiteSettings,
} from "@/lib/api-client";
import { WebsiteSettingsDoc } from "@/types/marketplace";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";

export default function AdminWebsiteBrandingPage() {
  const [branding, setBranding] = useState<WebsiteSettingsDoc["branding"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<"logoUrl" | "faviconUrl" | null>(null);

  useEffect(() => {
    fetchAdminWebsiteSettings()
      .then((settings) => setBranding(settings.branding))
      .catch((err) =>
        setErrorMsg(err instanceof Error ? err.message : "Failed to load branding settings.")
      )
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branding) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await updateAdminWebsiteSettings({ branding });
      setBranding(updated.data.settings.branding);
      setSuccessMsg("Branding settings saved and applied across the KulMitra website.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update branding settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !branding) {
    return (
      <div className="flex items-center justify-center py-20 text-stone-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading Branding Settings...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
            Website Management · Branding
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-stone-900">
            Branding & Visual Identity
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Manage the KulMitra logo, favicon, brand color palette, and supported typography.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-md bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Branding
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
          <label className="block text-xs font-semibold text-stone-700">Website Name</label>
          <input
            type="text"
            required
            value={branding.websiteName}
            onChange={(e) => setBranding({ ...branding, websiteName: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">Tagline</label>
          <input
            type="text"
            value={branding.tagline}
            onChange={(e) => setBranding({ ...branding, tagline: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        {/* Logo */}
        <div>
          <label className="block text-xs font-semibold text-stone-700">Website Logo</label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              value={branding.logoUrl}
              onChange={(e) => setBranding({ ...branding, logoUrl: e.target.value })}
              placeholder="Optional uploaded logo URL (uses KulMitra monogram if empty)"
              className="flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => setPickerTarget("logoUrl")}
              className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Media
            </button>
          </div>
          {branding.logoUrl && (
            <div className="mt-2 flex items-center gap-3 rounded border border-stone-200 bg-stone-50 p-2">
              <Image
                src={branding.logoUrl}
                alt="Website logo preview"
                width={120}
                height={36}
                className="h-9 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setBranding({ ...branding, logoUrl: "" })}
                className="text-xs text-red-600 hover:underline"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Favicon */}
        <div>
          <label className="block text-xs font-semibold text-stone-700">Favicon URL</label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              value={branding.faviconUrl}
              onChange={(e) => setBranding({ ...branding, faviconUrl: e.target.value })}
              placeholder="/favicon.ico or uploaded image URL"
              className="flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => setPickerTarget("faviconUrl")}
              className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Media
            </button>
          </div>
        </div>
      </div>

      {/* Colors & Fonts */}
      <div className="grid grid-cols-1 gap-5 rounded-lg border border-stone-200 bg-white p-6 sm:grid-cols-3">
        {[
          { key: "primaryColor" as const, label: "Primary Color (Forest)" },
          { key: "secondaryColor" as const, label: "Secondary Surface" },
          { key: "accentColor" as const, label: "Accent Color (Terracotta)" },
        ].map((item) => (
          <div key={item.key}>
            <label className="block text-xs font-semibold text-stone-700">{item.label}</label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="color"
                value={branding[item.key]}
                onChange={(e) => setBranding({ ...branding, [item.key]: e.target.value })}
                className="h-9 w-12 cursor-pointer rounded border border-stone-300"
              />
              <input
                type="text"
                value={branding[item.key]}
                onChange={(e) => setBranding({ ...branding, [item.key]: e.target.value })}
                className="flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        ))}

        <div>
          <label className="block text-xs font-semibold text-stone-700">Heading Font</label>
          <select
            value={branding.headingFont}
            onChange={(e) =>
              setBranding({
                ...branding,
                headingFont: e.target.value as WebsiteSettingsDoc["branding"]["headingFont"],
              })
            }
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          >
            <option value="cormorant">Cormorant Garamond (Editorial Serif)</option>
            <option value="jakarta">Plus Jakarta Sans</option>
            <option value="serif">System Serif</option>
            <option value="sans">System Sans</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700">Body Font</label>
          <select
            value={branding.bodyFont}
            onChange={(e) =>
              setBranding({
                ...branding,
                bodyFont: e.target.value as WebsiteSettingsDoc["branding"]["bodyFont"],
              })
            }
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          >
            <option value="jakarta">Plus Jakarta Sans</option>
            <option value="cormorant">Cormorant Garamond</option>
            <option value="sans">System Sans</option>
          </select>
        </div>
      </div>

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        acceptType="image"
        title={pickerTarget === "faviconUrl" ? "Select Favicon Image" : "Select Website Logo"}
        onClose={() => setPickerTarget(null)}
        onSelect={(asset) => {
          if (pickerTarget) {
            setBranding({ ...branding, [pickerTarget]: asset.url });
          }
          setPickerTarget(null);
        }}
      />
    </form>
  );
}
