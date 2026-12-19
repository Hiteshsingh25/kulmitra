"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, ImageIcon, Loader2, Plus, Trash2 } from "lucide-react";
import {
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  toggleAdminCategoryStatus,
  updateAdminCategory,
} from "@/lib/api-client";
import { CategoryItem } from "@/types/marketplace";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [icon, setIcon] = useState("Building2");
  const [sortOrder, setSortOrder] = useState("10");
  const [supportsBedrooms, setSupportsBedrooms] = useState(true);
  const [supportsBathrooms, setSupportsBathrooms] = useState(true);
  const [supportsFurnishing, setSupportsFurnishing] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminCategories();
      setCategories(res.data.categories);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load categories."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setImageUrl("");
    setIcon("Building2");
    setSortOrder("10");
    setSupportsBedrooms(true);
    setSupportsBathrooms(true);
    setSupportsFurnishing(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        icon: icon.trim() || "Building2",
        sortOrder: Number(sortOrder) || 0,
        supportsBedrooms,
        supportsBathrooms,
        supportsFurnishing,
      };
      if (editingId) {
        await updateAdminCategory(editingId, payload);
      } else {
        await createAdminCategory(payload);
      }
      resetForm();
      await loadCategories();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (cat: CategoryItem) => {
    setEditingId(cat._id);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || "");
    setImageUrl(cat.imageUrl || "");
    setIcon(cat.icon || "Building2");
    setSortOrder(String(cat.sortOrder));
    setSupportsBedrooms(cat.supportsBedrooms);
    setSupportsBathrooms(cat.supportsBathrooms);
    setSupportsFurnishing(cat.supportsFurnishing);
  };

  const handleDelete = async (cat: CategoryItem) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setErrorMsg(null);
    try {
      await deleteAdminCategory(cat._id);
      if (editingId === cat._id) resetForm();
      await loadCategories();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const handleToggle = async (cat: CategoryItem) => {
    try {
      await toggleAdminCategoryStatus(cat._id, !cat.isActive);
      await loadCategories();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Status update failed.");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Create / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 self-start rounded-md border border-stone-200 bg-white p-6 lg:col-span-4"
      >
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          {editingId ? "Edit Category" : "Add Category"}
        </h2>

        <div>
          <label
            htmlFor="cat-name"
            className="block text-xs font-medium text-stone-700"
          >
            Category Name *
          </label>
          <input
            id="cat-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Studio Apartment"
            className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="cat-slug"
              className="block text-xs font-medium text-stone-700"
            >
              Slug
            </label>
            <input
              id="cat-slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="auto-from-name"
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
            />
          </div>
          <div>
            <label
              htmlFor="cat-order"
              className="block text-xs font-medium text-stone-700"
            >
              Sort Order
            </label>
            <input
              id="cat-order"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="cat-desc"
            className="block text-xs font-medium text-stone-700"
          >
            Description
          </label>
          <textarea
            id="cat-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-700">
            Category Image
          </label>
          <div className="mt-1 flex gap-2">
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="/images/... or /uploads/media/..."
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

        <div>
          <label className="block text-xs font-medium text-stone-700">
            Icon Identifier
          </label>
          <select
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
          >
            <option value="Building2">Building2</option>
            <option value="Compass">Compass</option>
            <option value="Layers">Layers</option>
            <option value="Handshake">Handshake</option>
            <option value="FileText">FileText</option>
          </select>
        </div>

        <div className="space-y-2 text-xs text-stone-700">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={supportsBedrooms}
              onChange={(e) => setSupportsBedrooms(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300"
            />
            <span>Supports Bedrooms field</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={supportsBathrooms}
              onChange={(e) => setSupportsBathrooms(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300"
            />
            <span>Supports Bathrooms field</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={supportsFurnishing}
              onChange={(e) => setSupportsFurnishing(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300"
            />
            <span>Supports Furnishing status</span>
          </label>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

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
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Category"
                  : "Create Category"}
            </span>
          </button>
        </div>
      </form>

      {/* Categories Table */}
      <div className="overflow-hidden rounded-md border border-stone-200 bg-white lg:col-span-8">
        {loading ? (
          <div className="flex items-center justify-center py-14 text-sm text-stone-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Loading categories...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-600">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Name &amp; Slug</th>
                  <th className="px-4 py-3">Attributes</th>
                  <th className="px-4 py-3">Listings</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {categories.map((cat) => (
                  <tr key={cat._id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 tabular-nums text-stone-600">
                      {cat.sortOrder}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-900">{cat.name}</p>
                      <p className="text-[11px] text-stone-500">{cat.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-stone-600">
                      {[
                        cat.supportsBedrooms && "Beds",
                        cat.supportsBathrooms && "Baths",
                        cat.supportsFurnishing && "Furnishing",
                      ]
                        .filter(Boolean)
                        .join(", ") || "Basic"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-700">
                      {cat.propertyCount ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                          cat.isActive
                            ? "border-forest-200 bg-forest-50 text-forest-800"
                            : "border-stone-300 bg-stone-100 text-stone-600"
                        }`}
                      >
                        {cat.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(cat)}
                          className="rounded border border-stone-300 bg-white px-2.5 py-1 font-medium text-stone-800 hover:bg-stone-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle(cat)}
                          className="rounded border border-stone-300 bg-white px-2.5 py-1 font-medium text-stone-700 hover:bg-stone-100"
                        >
                          {cat.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          title="Delete unused category"
                          className="rounded border border-red-200 bg-white p-1 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <MediaPickerModal
        open={pickerOpen}
        acceptType="image"
        title="Select Category Image"
        onClose={() => setPickerOpen(false)}
        onSelect={(asset) => {
          setImageUrl(asset.url);
          setPickerOpen(false);
        }}
      />
    </div>
  );
}
