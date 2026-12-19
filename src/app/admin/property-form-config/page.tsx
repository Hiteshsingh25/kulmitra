"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
} from "lucide-react";
import {
  createAdminPropertyFormConfig,
  fetchAdminCategories,
  fetchAdminPropertyFormConfigs,
  updateAdminPropertyFormConfig,
} from "@/lib/api-client";
import {
  CategoryItem,
  PropertyFormConfigDoc,
  PropertyFormFieldRule,
  PropertyPurpose,
} from "@/types/marketplace";

const IMAGE_FORMATS = ["image/jpeg", "image/png", "image/webp"] as const;

export default function AdminPropertyFormConfigPage() {
  const [configs, setConfigs] = useState<PropertyFormConfigDoc[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [draft, setDraft] = useState<PropertyFormConfigDoc | null>(null);

  const [newPurpose, setNewPurpose] = useState<PropertyPurpose>("sell");
  const [newCategoryId, setNewCategoryId] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [cfgs, catRes] = await Promise.all([
        fetchAdminPropertyFormConfigs(),
        fetchAdminCategories(),
      ]);
      setConfigs(cfgs);
      setCategories(catRes.data.categories);
      if (!newCategoryId && catRes.data.categories.length > 0) {
        setNewCategoryId(catRes.data.categories[0]._id);
      }
      setSelectedId((prev) =>
        cfgs.some((c) => c._id === prev) ? prev : cfgs[0]?._id || ""
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load property form configurations."
      );
    } finally {
      setLoading(false);
    }
  }, [newCategoryId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const selectedConfig = useMemo(
    () => configs.find((c) => c._id === selectedId) || null,
    [configs, selectedId]
  );

  useEffect(() => {
    if (selectedConfig) {
      setDraft({
        ...selectedConfig,
        fields: selectedConfig.fields
          .slice()
          .sort((a, b) => (a.order || 0) - (b.order || 0)),
        imageRules: { ...selectedConfig.imageRules },
      });
    } else {
      setDraft(null);
    }
  }, [selectedConfig]);

  const handleCreateOverride = async () => {
    if (!newCategoryId) return;
    setCreating(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await createAdminPropertyFormConfig({
        purpose: newPurpose,
        categoryId: newCategoryId,
      });
      await loadAll();
      setSelectedId(res.data.config._id);
      setSuccessMsg(`Created or selected override "${res.data.config.label}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create override.");
    } finally {
      setCreating(false);
    }
  };

  const updateField = (idx: number, patch: Partial<PropertyFormFieldRule>) => {
    if (!draft) return;
    const next = draft.fields.slice();
    next[idx] = { ...next[idx], ...patch };
    setDraft({ ...draft, fields: next });
  };

  const moveField = (idx: number, delta: -1 | 1) => {
    if (!draft) return;
    const target = idx + delta;
    if (target < 0 || target >= draft.fields.length) return;
    const next = draft.fields.slice();
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setDraft({
      ...draft,
      fields: next.map((f, i) => ({ ...f, order: i + 1 })),
    });
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await updateAdminPropertyFormConfig(draft._id, {
        label: draft.label,
        fields: draft.fields,
        imageRules: draft.imageRules,
      });
      setConfigs((prev) =>
        prev.map((c) => (c._id === res.data.config._id ? res.data.config : c))
      );
      setSuccessMsg(
        `Saved configuration "${res.data.config.label}". Enforced immediately on both Add Property UI and backend API.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save configuration.");
    } finally {
      setSaving(false);
    }
  };

  if (loading && !draft) {
    return (
      <div className="flex items-center justify-center py-20 text-stone-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading Property Listing Configuration...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
            Website Management · Property Listing Form
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-stone-900">
            Property Listing Configuration
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Control enabled fields, requiredness, labels, min/max validation, dropdown options,
            and image upload rules by Sell/Rent and Property Category. Backend enforces all rules.
          </p>
        </div>
        {draft && (
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-md bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Configuration
          </button>
        )}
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

      {/* Profile Selector + Create Override */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-stone-200 bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {configs.map((cfg) => (
            <button
              key={cfg._id}
              type="button"
              onClick={() => setSelectedId(cfg._id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedId === cfg._id
                  ? "bg-forest-700 text-white"
                  : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={newPurpose}
            onChange={(e) => setNewPurpose(e.target.value as PropertyPurpose)}
            className="rounded border border-stone-300 px-2.5 py-1.5 text-xs"
          >
            <option value="sell">Sell</option>
            <option value="rent">Rent</option>
          </select>
          <select
            value={newCategoryId}
            onChange={(e) => setNewCategoryId(e.target.value)}
            className="rounded border border-stone-300 px-2.5 py-1.5 text-xs"
          >
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={creating || !newCategoryId}
            onClick={handleCreateOverride}
            className="inline-flex items-center gap-1 rounded border border-forest-700 bg-forest-50 px-3 py-1.5 text-xs font-semibold text-forest-800 hover:bg-forest-100 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Category Override
          </button>
        </div>
      </div>

      {draft && (
        <>
          {/* Image Rules */}
          <div className="rounded-lg border border-stone-200 bg-white p-5">
            <h2 className="font-serif text-xl font-semibold text-stone-900">
              Image Upload Rules — {draft.label}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700">Minimum Images</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={draft.imageRules.minImages}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      imageRules: {
                        ...draft.imageRules,
                        minImages: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Maximum Images</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={draft.imageRules.maxImages}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      imageRules: {
                        ...draft.imageRules,
                        maxImages: Number(e.target.value) || 10,
                      },
                    })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Max File Size (MB)
                </label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={draft.imageRules.maxFileSizeMb}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      imageRules: {
                        ...draft.imageRules,
                        maxFileSizeMb: Number(e.target.value) || 5,
                      },
                    })
                  }
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Recommended Dimensions
                </label>
                <input
                  type="text"
                  value={draft.imageRules.recommendedDimensions}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      imageRules: {
                        ...draft.imageRules,
                        recommendedDimensions: e.target.value,
                      },
                    })
                  }
                  placeholder="1600x900"
                  className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-stone-700">
              <span>Allowed Formats:</span>
              {IMAGE_FORMATS.map((fmt) => {
                const checked = draft.imageRules.allowedFormats.includes(fmt);
                return (
                  <label key={fmt} className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...draft.imageRules.allowedFormats, fmt]
                          : draft.imageRules.allowedFormats.filter((x) => x !== fmt);
                        if (next.length === 0) return;
                        setDraft({
                          ...draft,
                          imageRules: { ...draft.imageRules, allowedFormats: next },
                        });
                      }}
                      className="h-4 w-4 rounded border-stone-300 text-forest-700"
                    />
                    {fmt.replace("image/", "").toUpperCase()}
                  </label>
                );
              })}
            </div>
          </div>

          {/* Fields Configuration Table */}
          <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-600">
                <tr>
                  <th className="px-3 py-3">Order</th>
                  <th className="px-3 py-3">Field Key</th>
                  <th className="px-3 py-3">Enabled</th>
                  <th className="px-3 py-3">Required</th>
                  <th className="px-3 py-3">Label</th>
                  <th className="px-3 py-3">Placeholder</th>
                  <th className="px-3 py-3">Min Value</th>
                  <th className="px-3 py-3">Max Value</th>
                  <th className="px-3 py-3">Options (comma-sep)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {draft.fields.map((field, idx) => (
                  <tr key={field.key} className="hover:bg-stone-50/60">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveField(idx, -1)}
                          className="rounded p-1 text-stone-500 hover:bg-stone-200 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.fields.length - 1}
                          onClick={() => moveField(idx, 1)}
                          className="rounded p-1 text-stone-500 hover:bg-stone-200 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] font-semibold text-stone-800">
                      {field.key}
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={field.enabled}
                        onChange={(e) =>
                          updateField(idx, {
                            enabled: e.target.checked,
                            required: e.target.checked ? field.required : false,
                          })
                        }
                        className="h-4 w-4 rounded border-stone-300 text-forest-700"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        disabled={!field.enabled}
                        checked={field.required}
                        onChange={(e) => updateField(idx, { required: e.target.checked })}
                        className="h-4 w-4 rounded border-stone-300 text-forest-700 disabled:opacity-40"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => updateField(idx, { label: e.target.value })}
                        className="w-36 rounded border border-stone-300 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={field.placeholder || ""}
                        onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                        className="w-40 rounded border border-stone-300 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="number"
                        value={field.minValue ?? ""}
                        onChange={(e) =>
                          updateField(idx, {
                            minValue: e.target.value === "" ? undefined : Number(e.target.value),
                          })
                        }
                        className="w-20 rounded border border-stone-300 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="number"
                        value={field.maxValue ?? ""}
                        onChange={(e) =>
                          updateField(idx, {
                            maxValue: e.target.value === "" ? undefined : Number(e.target.value),
                          })
                        }
                        className="w-24 rounded border border-stone-300 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={(field.options || []).join(", ")}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const opts = raw
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean);
                          updateField(idx, { options: opts });
                        }}
                        placeholder="opt1, opt2..."
                        className="w-44 rounded border border-stone-300 px-2 py-1 text-xs"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

