"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  fetchAdminWebsiteSettings,
  updateAdminWebsiteSettings,
} from "@/lib/api-client";
import { NavLinkItem, WebsiteSettingsDoc } from "@/types/marketplace";

export default function AdminWebsiteNavigationPage() {
  const [header, setHeader] = useState<WebsiteSettingsDoc["header"] | null>(null);
  const [footer, setFooter] = useState<WebsiteSettingsDoc["footer"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminWebsiteSettings()
      .then((settings) => {
        setHeader(settings.header);
        setFooter(settings.footer);
      })
      .catch((err) =>
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load header & footer settings."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!header || !footer) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await updateAdminWebsiteSettings({ header, footer });
      setHeader(updated.data.settings.header);
      setFooter(updated.data.settings.footer);
      setSuccessMsg("Header and footer configuration saved.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save navigation settings."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading || !header || !footer) {
    return (
      <div className="flex items-center justify-center py-20 text-stone-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading Header & Footer Settings...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-5xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
            Website Management · Header & Footer
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-stone-900">
            Header & Footer Settings
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Customize navigation links, order, header CTA button, sticky behavior, and footer layout.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-md bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Header & Footer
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

      {/* Header Configuration */}
      <section className="space-y-5 rounded-lg border border-stone-200 bg-white p-6">
        <h2 className="font-serif text-xl font-semibold text-stone-900">Header Configuration</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex items-center gap-2 rounded border border-stone-200 px-3 py-2 text-xs font-medium text-stone-800">
            <input
              type="checkbox"
              checked={header.showLogo}
              onChange={(e) => setHeader({ ...header, showLogo: e.target.checked })}
              className="h-4 w-4 rounded border-stone-300 text-forest-700"
            />
            Show Logo in Header
          </label>
          <label className="flex items-center gap-2 rounded border border-stone-200 px-3 py-2 text-xs font-medium text-stone-800">
            <input
              type="checkbox"
              checked={header.sticky}
              onChange={(e) => setHeader({ ...header, sticky: e.target.checked })}
              className="h-4 w-4 rounded border-stone-300 text-forest-700"
            />
            Sticky Top Navigation
          </label>
          <label className="flex items-center gap-2 rounded border border-stone-200 px-3 py-2 text-xs font-medium text-stone-800">
            <input
              type="checkbox"
              checked={header.showCta}
              onChange={(e) => setHeader({ ...header, showCta: e.target.checked })}
              className="h-4 w-4 rounded border-stone-300 text-forest-700"
            />
            Show Header CTA Button
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">Header Background</label>
            <div className="mt-1 flex gap-2">
              <input
                type="color"
                value={header.backgroundColor}
                onChange={(e) => setHeader({ ...header, backgroundColor: e.target.value })}
                className="h-9 w-10 cursor-pointer rounded border border-stone-300"
              />
              <input
                type="text"
                value={header.backgroundColor}
                onChange={(e) => setHeader({ ...header, backgroundColor: e.target.value })}
                className="flex-1 rounded-md border border-stone-300 px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">Header Text Color</label>
            <div className="mt-1 flex gap-2">
              <input
                type="color"
                value={header.textColor}
                onChange={(e) => setHeader({ ...header, textColor: e.target.value })}
                className="h-9 w-10 cursor-pointer rounded border border-stone-300"
              />
              <input
                type="text"
                value={header.textColor}
                onChange={(e) => setHeader({ ...header, textColor: e.target.value })}
                className="flex-1 rounded-md border border-stone-300 px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">CTA Label</label>
            <input
              type="text"
              value={header.ctaLabel}
              onChange={(e) => setHeader({ ...header, ctaLabel: e.target.value })}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">CTA Link</label>
            <input
              type="text"
              value={header.ctaHref}
              onChange={(e) => setHeader({ ...header, ctaHref: e.target.value })}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>

        <NavLinksEditor
          title="Header Navigation Links"
          links={header.navItems}
          onChange={(navItems) => setHeader({ ...header, navItems })}
        />
      </section>

      {/* Footer Configuration */}
      <section className="space-y-5 rounded-lg border border-stone-200 bg-white p-6">
        <h2 className="font-serif text-xl font-semibold text-stone-900">Footer Configuration</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex items-center gap-2 rounded border border-stone-200 px-3 py-2 text-xs font-medium text-stone-800">
            <input
              type="checkbox"
              checked={footer.showLogo}
              onChange={(e) => setFooter({ ...footer, showLogo: e.target.checked })}
              className="h-4 w-4 rounded border-stone-300 text-forest-700"
            />
            Show Logo in Footer
          </label>
          <div>
            <label className="block text-xs font-semibold text-stone-700">Footer Background</label>
            <div className="mt-1 flex gap-2">
              <input
                type="color"
                value={footer.backgroundColor}
                onChange={(e) => setFooter({ ...footer, backgroundColor: e.target.value })}
                className="h-9 w-10 cursor-pointer rounded border border-stone-300"
              />
              <input
                type="text"
                value={footer.backgroundColor}
                onChange={(e) => setFooter({ ...footer, backgroundColor: e.target.value })}
                className="flex-1 rounded-md border border-stone-300 px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">Footer Text Color</label>
            <div className="mt-1 flex gap-2">
              <input
                type="color"
                value={footer.textColor}
                onChange={(e) => setFooter({ ...footer, textColor: e.target.value })}
                className="h-9 w-10 cursor-pointer rounded border border-stone-300"
              />
              <input
                type="text"
                value={footer.textColor}
                onChange={(e) => setFooter({ ...footer, textColor: e.target.value })}
                className="flex-1 rounded-md border border-stone-300 px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700">Footer Description</label>
          <textarea
            rows={2}
            value={footer.description}
            onChange={(e) => setFooter({ ...footer, description: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700">Copyright Text</label>
          <input
            type="text"
            value={footer.copyrightText}
            onChange={(e) => setFooter({ ...footer, copyrightText: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <NavLinksEditor
          title="Footer Quick Links Column"
          links={footer.quickLinks}
          onChange={(quickLinks) => setFooter({ ...footer, quickLinks })}
        />

        <NavLinksEditor
          title="Footer Explore Links Column"
          links={footer.exploreLinks}
          onChange={(exploreLinks) => setFooter({ ...footer, exploreLinks })}
        />
      </section>
    </form>
  );
}

function NavLinksEditor({
  title,
  links,
  onChange,
}: {
  title: string;
  links: NavLinkItem[];
  onChange: (next: NavLinkItem[]) => void;
}) {
  const ordered = links.slice().sort((a, b) => (a.order || 0) - (b.order || 0));

  const move = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= ordered.length) return;
    const next = ordered.slice();
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onChange(next.map((l, i) => ({ ...l, order: i + 1 })));
  };

  return (
    <div className="space-y-2 border-t border-stone-100 pt-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">{title}</p>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...ordered,
              {
                id: `link-${Date.now()}`,
                label: "New Link",
                href: "/",
                order: ordered.length + 1,
                enabled: true,
              },
            ])
          }
          className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Link
        </button>
      </div>

      <div className="space-y-2">
        {ordered.map((link, idx) => (
          <div
            key={link.id || idx}
            className="flex flex-wrap items-center gap-2 rounded border border-stone-200 bg-stone-50 p-2"
          >
            <input
              type="checkbox"
              checked={link.enabled}
              onChange={(e) => {
                const next = ordered.slice();
                next[idx] = { ...next[idx], enabled: e.target.checked };
                onChange(next);
              }}
              className="h-4 w-4 rounded border-stone-300 text-forest-700"
              title="Show/Hide link"
            />
            <input
              type="text"
              value={link.label}
              onChange={(e) => {
                const next = ordered.slice();
                next[idx] = { ...next[idx], label: e.target.value };
                onChange(next);
              }}
              placeholder="Label"
              className="w-40 flex-1 rounded border border-stone-300 bg-white px-2.5 py-1 text-xs"
            />
            <input
              type="text"
              value={link.href}
              onChange={(e) => {
                const next = ordered.slice();
                next[idx] = { ...next[idx], href: e.target.value };
                onChange(next);
              }}
              placeholder="/path"
              className="w-44 flex-1 rounded border border-stone-300 bg-white px-2.5 py-1 text-xs"
            />
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => move(idx, -1)}
              className="rounded p-1 text-stone-500 hover:bg-stone-200 disabled:opacity-30"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={idx === ordered.length - 1}
              onClick={() => move(idx, 1)}
              className="rounded p-1 text-stone-500 hover:bg-stone-200 disabled:opacity-30"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onChange(
                  ordered
                    .filter((_, i) => i !== idx)
                    .map((l, i) => ({ ...l, order: i + 1 }))
                )
              }
              className="rounded p-1 text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
