"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  ImageIcon,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createAdminService,
  deleteAdminService,
  fetchAdminServices,
  updateAdminService,
} from "@/lib/api-client";
import { ServiceItem } from "@/types/marketplace";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";

const ICON_OPTIONS = ["Compass", "Building2", "Handshake", "FileText", "Layers"];

export default function AdminServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [icon, setIcon] = useState("Compass");
  const [ctaLabel, setCtaLabel] = useState("Enquire Now");
  const [ctaHref, setCtaHref] = useState("/contact");
  const [sortOrder, setSortOrder] = useState("10");
  const [isActive, setIsActive] = useState(true);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchAdminServices();
      setServices(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load services.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setDescription("");
    setImageUrl("");
    setIcon("Compass");
    setCtaLabel("Enquire Now");
    setCtaHref("/contact");
    setSortOrder("10");
    setIsActive(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || undefined,
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        icon,
        ctaLabel: ctaLabel.trim() || "Enquire Now",
        ctaHref: ctaHref.trim() || "/contact",
        sortOrder: Number(sortOrder) || 0,
        isActive,
      };
      if (editingId) {
        await updateAdminService(editingId, payload);
        setSuccessMsg("Service updated.");
      } else {
        await createAdminService(payload);
        setSuccessMsg("Service created.");
      }
      resetForm();
      await loadServices();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save service.");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (svc: ServiceItem) => {
    setEditingId(svc._id);
    setTitle(svc.title);
    setSlug(svc.slug);
    setDescription(svc.description);
    setImageUrl(svc.imageUrl || "");
    setIcon(svc.icon || "Compass");
    setCtaLabel(svc.ctaLabel || "Enquire Now");
    setCtaHref(svc.ctaHref || "/contact");
    setSortOrder(String(svc.sortOrder ?? 0));
    setIsActive(svc.isActive);
  };

  const handleToggle = async (svc: ServiceItem) => {
    setErrorMsg(null);
    try {
      await updateAdminService(svc._id, { isActive: !svc.isActive });
      await loadServices();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Status update failed.");
    }
  };

  const handleDelete = async (svc: ServiceItem) => {
    if (!window.confirm(`Delete service "${svc.title}"?`)) return;
    setErrorMsg(null);
    try {
      await deleteAdminService(svc._id);
      if (editingId === svc._id) resetForm();
      await loadServices();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete service.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
          Website Management · Services
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-stone-900">
          Services Management
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Manage real estate services actually offered by KulMitra. Active services appear live on
          the Services page and enabled homepage service sections.
        </p>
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

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 self-start rounded-lg border border-stone-200 bg-white p-6 lg:col-span-5"
        >
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            {editingId ? "Edit Service" : "Add Service"}
          </h2>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Service Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Property Advisory & Site Visits"
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700">Slug</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-from-title"
                className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Display Order</label>
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Description *</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the scope of this service..."
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Service Image</label>
            <div className="mt-1 flex gap-2">
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Optional image URL"
                className="flex-1 rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
              />
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-1 rounded border border-stone-300 bg-stone-50 px-2.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Media
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700">Icon</label>
              <select
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-xs text-stone-900"
              >
                {ICON_OPTIONS.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">CTA Label</label>
              <input
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-xs text-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">CTA Link</label>
              <input
                value={ctaHref}
                onChange={(e) => setCtaHref(e.target.value)}
                className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-xs text-stone-900"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 text-forest-700"
            />
            Active on public website
          </label>

          <div className="flex gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded border border-stone-300 px-3 py-2 text-xs font-medium text-stone-800"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded bg-forest-700 px-4 py-2.5 text-xs font-semibold text-stone-50 hover:bg-forest-800 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              {saving ? "Saving..." : editingId ? "Update Service" : "Add Service"}
            </button>
          </div>
        </form>

        <div className="overflow-hidden rounded-lg border border-stone-200 bg-white lg:col-span-7">
          {loading ? (
            <div className="flex items-center justify-center py-14 text-sm text-stone-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading services...
            </div>
          ) : services.length === 0 ? (
            <div className="p-10 text-center text-sm text-stone-500">
              No services published yet. Add only services genuinely offered by KulMitra using the
              form on the left.
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {services.map((svc) => (
                <div key={svc._id} className="flex items-start justify-between gap-4 p-4">
                  <div className="flex items-start gap-3">
                    {svc.imageUrl ? (
                      <Image
                        src={svc.imageUrl}
                        alt={svc.title}
                        width={64}
                        height={64}
                        className="h-14 w-14 shrink-0 rounded object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded bg-stone-100 text-[11px] font-medium text-stone-500">
                        {svc.icon || "Service"}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-stone-900">{svc.title}</h3>
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                            svc.isActive
                              ? "border-forest-200 bg-forest-50 text-forest-800"
                              : "border-stone-300 bg-stone-100 text-stone-600"
                          }`}
                        >
                          {svc.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-600">{svc.description}</p>
                      <p className="mt-1 text-[11px] text-stone-400">
                        Order: {svc.sortOrder} · Slug: {svc.slug} · CTA: {svc.ctaLabel} (
                        {svc.ctaHref})
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(svc)}
                      className="rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-800 hover:bg-stone-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggle(svc)}
                      className="rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                    >
                      {svc.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(svc)}
                      className="rounded border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      title="Delete service"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <MediaPickerModal
        open={pickerOpen}
        acceptType="image"
        title="Select Service Image"
        onClose={() => setPickerOpen(false)}
        onSelect={(asset) => {
          setImageUrl(asset.url);
          setPickerOpen(false);
        }}
      />
    </div>
  );
}

