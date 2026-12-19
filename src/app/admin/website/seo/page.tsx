"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ImageIcon, Loader2, Save } from "lucide-react";
import {
  fetchAdminWebsiteSettings,
  updateAdminWebsiteSettings,
} from "@/lib/api-client";
import { WebsiteSettingsDoc } from "@/types/marketplace";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";

export default function AdminWebsiteSeoPage() {
  const [seoDefaults, setSeoDefaults] = useState<WebsiteSettingsDoc["seoDefaults"] | null>(
    null
  );
  const [mediaLimits, setMediaLimits] = useState<WebsiteSettingsDoc["mediaLimits"] | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    fetchAdminWebsiteSettings()
      .then((s) => {
        setSeoDefaults(s.seoDefaults);
        setMediaLimits(s.mediaLimits);
      })
      .catch((err) =>
        setErrorMsg(err instanceof Error ? err.message : "Failed to load SEO settings.")
      )
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seoDefaults || !mediaLimits) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await updateAdminWebsiteSettings({ seoDefaults, mediaLimits });
      setSeoDefaults(updated.data.settings.seoDefaults);
      setMediaLimits(updated.data.settings.mediaLimits);
      setSuccessMsg("Default SEO & Media Upload Limits saved.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save SEO settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !seoDefaults || !mediaLimits) {
    return (
      <div className="flex items-center justify-center py-20 text-stone-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading SEO & Media Settings...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
            Website Management · SEO & Media Limits
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-stone-900">
            SEO Settings & Upload Guardrails
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Configure global fallback SEO metadata and backend media validation limits. For
            page-specific SEO (Home, Buy, Rent, Services, About, Contact), open{" "}
            <Link href="/admin/website/pages" className="font-medium text-forest-700 underline">
              Page & Homepage CMS
            </Link>
            .
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-md bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Settings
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

      <div className="space-y-4 rounded-lg border border-stone-200 bg-white p-6">
        <h2 className="font-serif text-xl font-semibold text-stone-900">Global SEO Defaults</h2>
        <div>
          <label className="block text-xs font-semibold text-stone-700">Default SEO Title</label>
          <input
            type="text"
            value={seoDefaults.defaultTitle}
            onChange={(e) =>
              setSeoDefaults({ ...seoDefaults, defaultTitle: e.target.value })
            }
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">
            Default Meta Description
          </label>
          <textarea
            rows={3}
            value={seoDefaults.defaultDescription}
            onChange={(e) =>
              setSeoDefaults({ ...seoDefaults, defaultDescription: e.target.value })
            }
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Default Open Graph Image
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={seoDefaults.ogImageUrl}
                onChange={(e) =>
                  setSeoDefaults({ ...seoDefaults, ogImageUrl: e.target.value })
                }
                className="flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Media
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Canonical Base URL
            </label>
            <input
              type="url"
              value={seoDefaults.canonicalBaseUrl}
              onChange={(e) =>
                setSeoDefaults({ ...seoDefaults, canonicalBaseUrl: e.target.value })
              }
              placeholder="https://kulmitra.com"
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-lg border border-stone-200 bg-white p-6">
        <h2 className="font-serif text-xl font-semibold text-stone-900">
          Media Upload Validation Limits
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">Max Image Size (MB)</label>
            <input
              type="number"
              min={1}
              max={25}
              value={mediaLimits.imageMaxSizeMb}
              onChange={(e) =>
                setMediaLimits({ ...mediaLimits, imageMaxSizeMb: Number(e.target.value) || 5 })
              }
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">Min Image Width (px)</label>
            <input
              type="number"
              min={200}
              max={4000}
              value={mediaLimits.imageMinWidthPx}
              onChange={(e) =>
                setMediaLimits({ ...mediaLimits, imageMinWidthPx: Number(e.target.value) || 800 })
              }
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">Max Video Size (MB)</label>
            <input
              type="number"
              min={1}
              max={100}
              value={mediaLimits.videoMaxSizeMb}
              onChange={(e) =>
                setMediaLimits({ ...mediaLimits, videoMaxSizeMb: Number(e.target.value) || 30 })
              }
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Max Video Duration (sec)
            </label>
            <input
              type="number"
              min={5}
              max={180}
              value={mediaLimits.videoMaxDurationSec}
              onChange={(e) =>
                setMediaLimits({
                  ...mediaLimits,
                  videoMaxDurationSec: Number(e.target.value) || 30,
                })
              }
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      <MediaPickerModal
        open={pickerOpen}
        acceptType="image"
        title="Select Default Open Graph Image"
        onClose={() => setPickerOpen(false)}
        onSelect={(asset) => {
          setSeoDefaults({ ...seoDefaults, ogImageUrl: asset.url });
          setPickerOpen(false);
        }}
      />
    </form>
  );
}
