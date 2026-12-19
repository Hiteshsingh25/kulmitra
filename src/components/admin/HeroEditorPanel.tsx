"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, ImageIcon, Video } from "lucide-react";
import {
  HeroLayoutVariant,
  HeroLeadFieldConfig,
  HeroLeadFormConfig,
  WebsiteSection,
} from "@/types/marketplace";
import { MediaPickerModal } from "./MediaPickerModal";

interface HeroEditorPanelProps {
  section: WebsiteSection;
  onChange: (updated: WebsiteSection) => void;
}

const HERO_LAYOUT_CARDS: {
  id: HeroLayoutVariant;
  title: string;
  desc: string;
}[] = [
  { id: "split", title: "A. Split Layout", desc: "Copy + image side by side" },
  {
    id: "full-bg-image",
    title: "B. Full BG Image",
    desc: "Full-width image + overlay",
  },
  {
    id: "full-bg-video",
    title: "C. Full BG Video",
    desc: "Autoplay muted video + poster",
  },
  {
    id: "bg-image-side-form",
    title: "D. BG Image + Side Form",
    desc: "Background photo + lead form",
  },
  {
    id: "text-image-form",
    title: "E. Text + Image + Form",
    desc: "Copy + lead form opposite image",
  },
  { id: "minimal", title: "F. Minimal Hero", desc: "Typography-led clean hero" },
];

const DEFAULT_LEAD_FIELDS: HeroLeadFieldConfig[] = [
  {
    key: "name",
    label: "Your Name",
    placeholder: "Enter your full name",
    enabled: true,
    required: true,
    order: 1,
  },
  {
    key: "mobile",
    label: "Mobile Number",
    placeholder: "10-digit mobile number",
    enabled: true,
    required: true,
    order: 2,
  },
  {
    key: "email",
    label: "Email Address",
    placeholder: "name@example.com",
    enabled: false,
    required: false,
    order: 3,
  },
  {
    key: "propertyRequirement",
    label: "Property Requirement",
    placeholder: "e.g. 3 BHK Flat to Buy",
    enabled: true,
    required: false,
    order: 4,
  },
  {
    key: "preferredLocation",
    label: "Preferred Location",
    placeholder: "City or locality",
    enabled: true,
    required: false,
    order: 5,
  },
  {
    key: "message",
    label: "Message",
    placeholder: "Share budget or timing...",
    enabled: false,
    required: false,
    order: 6,
  },
];

export function HeroEditorPanel({ section, onChange }: HeroEditorPanelProps) {
  const [activeTab, setActiveTab] = useState<
    "layout" | "content" | "media" | "style" | "leadForm"
  >("layout");
  const [pickerTarget, setPickerTarget] = useState<{
    field: string;
    accept: "image" | "video";
  } | null>(null);

  const c = (section.content || {}) as Record<string, unknown>;
  const style = section.style || {};
  const leadForm: HeroLeadFormConfig = (c.leadForm as HeroLeadFormConfig) || {
    enabled: false,
    position: "right",
    width: "md",
    title: "Request a Property Callback",
    description: "Share your requirement and the KulMitra team will assist you.",
    submitButtonText: "Request Callback",
    successMessage:
      "Thank you. Your enquiry has been received by the KulMitra team.",
    fields: DEFAULT_LEAD_FIELDS,
  };

  const fields =
    Array.isArray(leadForm.fields) && leadForm.fields.length > 0
      ? leadForm.fields
      : DEFAULT_LEAD_FIELDS;

  const updateContent = (patch: Record<string, unknown>) => {
    onChange({
      ...section,
      content: { ...c, ...patch },
    });
  };

  const updateStyle = (patch: Record<string, unknown>) => {
    onChange({
      ...section,
      style: { ...style, ...patch },
    });
  };

  const updateLeadForm = (patch: Partial<HeroLeadFormConfig>) => {
    updateContent({
      leadForm: { ...leadForm, ...patch },
    });
  };

  const moveLeadField = (index: number, dir: -1 | 1) => {
    const sorted = fields.slice().sort((a, b) => a.order - b.order);
    const target = index + dir;
    if (target < 0 || target >= sorted.length) return;
    const tmp = sorted[index];
    sorted[index] = sorted[target];
    sorted[target] = tmp;
    const reordered = sorted.map((f, i) => ({ ...f, order: i + 1 }));
    updateLeadForm({ fields: reordered });
  };

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-stone-200 pb-3">
        {(
          [
            { id: "layout", label: "1. Layout" },
            { id: "content", label: "2. Content & CTAs" },
            { id: "media", label: "3. Image & Video" },
            { id: "style", label: "4. Spacing & Style" },
            { id: "leadForm", label: "5. Lead Form" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? "bg-forest-700 text-stone-50"
                : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "layout" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {HERO_LAYOUT_CARDS.map((layout) => {
            const active = section.variant === layout.id;
            return (
              <button
                key={layout.id}
                type="button"
                onClick={() => onChange({ ...section, variant: layout.id })}
                className={`rounded border p-3.5 text-left transition-all ${
                  active
                    ? "border-forest-700 bg-forest-50 ring-2 ring-forest-700/20"
                    : "border-stone-200 bg-white hover:bg-stone-50"
                }`}
              >
                <p className="text-xs font-semibold text-stone-900">
                  {layout.title}
                </p>
                <p className="mt-1 text-[11px] text-stone-600">{layout.desc}</p>
              </button>
            );
          })}
        </div>
      )}

      {activeTab === "content" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Eyebrow Label
            </label>
            <input
              type="text"
              value={String(c.eyebrow || "")}
              onChange={(e) => updateContent({ eyebrow: e.target.value })}
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Main Heading
            </label>
            <input
              type="text"
              value={String(c.heading || "")}
              onChange={(e) => updateContent({ heading: e.target.value })}
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Highlighted Heading Text
            </label>
            <input
              type="text"
              value={String(c.highlightedText || "")}
              onChange={(e) =>
                updateContent({ highlightedText: e.target.value })
              }
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Subtitle
            </label>
            <input
              type="text"
              value={String(c.subtitle || "")}
              onChange={(e) => updateContent({ subtitle: e.target.value })}
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-stone-700">
              Optional Supporting Description
            </label>
            <textarea
              rows={2}
              value={String(c.description || "")}
              onChange={(e) => updateContent({ description: e.target.value })}
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs"
            />
          </div>

          {/* Primary CTA */}
          <div className="space-y-2 rounded border border-stone-200 bg-stone-50 p-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-stone-800">
              <input
                type="checkbox"
                checked={c.showPrimaryCta !== false}
                onChange={(e) =>
                  updateContent({ showPrimaryCta: e.target.checked })
                }
              />
              <span>Show Primary CTA</span>
            </label>
            <input
              type="text"
              value={String(c.primaryCtaLabel || "")}
              onChange={(e) =>
                updateContent({ primaryCtaLabel: e.target.value })
              }
              placeholder="Button label"
              className="w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={String(c.primaryCtaHref || "")}
              onChange={(e) =>
                updateContent({ primaryCtaHref: e.target.value })
              }
              placeholder="/buy"
              className="w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>

          {/* Secondary CTA */}
          <div className="space-y-2 rounded border border-stone-200 bg-stone-50 p-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-stone-800">
              <input
                type="checkbox"
                checked={c.showSecondaryCta !== false}
                onChange={(e) =>
                  updateContent({ showSecondaryCta: e.target.checked })
                }
              />
              <span>Show Secondary CTA</span>
            </label>
            <input
              type="text"
              value={String(c.secondaryCtaLabel || "")}
              onChange={(e) =>
                updateContent({ secondaryCtaLabel: e.target.value })
              }
              placeholder="Button label"
              className="w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={String(c.secondaryCtaHref || "")}
              onChange={(e) =>
                updateContent({ secondaryCtaHref: e.target.value })
              }
              placeholder="/contact"
              className="w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-stone-800 sm:col-span-2">
            <input
              type="checkbox"
              checked={c.showSearchBar !== false}
              onChange={(e) => updateContent({ showSearchBar: e.target.checked })}
            />
            <span>Show Property Search Bar inside Hero</span>
          </label>
        </div>
      )}

      {activeTab === "media" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Foreground Split Image URL
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={String(c.imageUrl || "")}
                onChange={(e) => updateContent({ imageUrl: e.target.value })}
                className="flex-1 rounded border border-stone-300 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setPickerTarget({ field: "imageUrl", accept: "image" })
                }
                className="inline-flex items-center gap-1 rounded border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Media</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700">
              Image Alt Text
            </label>
            <input
              type="text"
              value={String(c.imageAlt || "")}
              onChange={(e) => updateContent({ imageAlt: e.target.value })}
              className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700">
              Background Image URL (Layouts B &amp; D)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={String(c.backgroundImageUrl || "")}
                onChange={(e) =>
                  updateContent({ backgroundImageUrl: e.target.value })
                }
                className="flex-1 rounded border border-stone-300 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setPickerTarget({
                    field: "backgroundImageUrl",
                    accept: "image",
                  })
                }
                className="inline-flex items-center gap-1 rounded border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Media</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700">
              Background Video URL (Layout C — MP4/WebM)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={String(c.backgroundVideoUrl || "")}
                onChange={(e) =>
                  updateContent({ backgroundVideoUrl: e.target.value })
                }
                placeholder="/uploads/media/..."
                className="flex-1 rounded border border-stone-300 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setPickerTarget({
                    field: "backgroundVideoUrl",
                    accept: "video",
                  })
                }
                className="inline-flex items-center gap-1 rounded border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium"
              >
                <Video className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Video</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700">
              Video Poster Image URL
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={String(c.videoPosterUrl || "")}
                onChange={(e) =>
                  updateContent({ videoPosterUrl: e.target.value })
                }
                className="flex-1 rounded border border-stone-300 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setPickerTarget({ field: "videoPosterUrl", accept: "image" })
                }
                className="inline-flex items-center gap-1 rounded border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Media</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700">
              Mobile Fallback Image URL (Layout C)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={String(c.mobileFallbackImageUrl || "")}
                onChange={(e) =>
                  updateContent({ mobileFallbackImageUrl: e.target.value })
                }
                className="flex-1 rounded border border-stone-300 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setPickerTarget({
                    field: "mobileFallbackImageUrl",
                    accept: "image",
                  })
                }
                className="inline-flex items-center gap-1 rounded border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Media</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "style" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Text Alignment
            </label>
            <select
              value={section.alignment}
              onChange={(e) =>
                onChange({
                  ...section,
                  alignment: e.target.value as "left" | "center" | "right",
                })
              }
              className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs"
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Hero Height
            </label>
            <select
              value={style.heroHeight || "standard"}
              onChange={(e) => updateStyle({ heroHeight: e.target.value })}
              className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs"
            >
              <option value="compact">Compact</option>
              <option value="standard">Standard</option>
              <option value="tall">Tall</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Content Width
            </label>
            <select
              value={style.contentWidth || "standard"}
              onChange={(e) => updateStyle({ contentWidth: e.target.value })}
              className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs"
            >
              <option value="narrow">Narrow</option>
              <option value="standard">Standard</option>
              <option value="wide">Wide</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Image Position (Split)
            </label>
            <select
              value={style.imagePosition || "right"}
              onChange={(e) => updateStyle({ imagePosition: e.target.value })}
              className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs"
            >
              <option value="right">Right</option>
              <option value="left">Left</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Heading Size
            </label>
            <select
              value={style.headingSize || "xl"}
              onChange={(e) => updateStyle({ headingSize: e.target.value })}
              className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs"
            >
              <option value="md">Medium</option>
              <option value="lg">Large</option>
              <option value="xl">Editorial XL</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Body Size
            </label>
            <select
              value={style.bodySize || "lg"}
              onChange={(e) => updateStyle({ bodySize: e.target.value })}
              className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs"
            >
              <option value="sm">Small</option>
              <option value="md">Medium</option>
              <option value="lg">Large</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Border Radius
            </label>
            <select
              value={style.borderRadius || "md"}
              onChange={(e) => updateStyle({ borderRadius: e.target.value })}
              className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs"
            >
              <option value="none">Sharp (0)</option>
              <option value="sm">Subtle</option>
              <option value="md">Medium</option>
              <option value="lg">Rounded</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Overlay Opacity ({style.overlayOpacity ?? 0.45})
            </label>
            <input
              type="range"
              min={0}
              max={0.85}
              step={0.05}
              value={style.overlayOpacity ?? 0.45}
              onChange={(e) =>
                updateStyle({ overlayOpacity: Number(e.target.value) })
              }
              className="mt-2 w-full"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Background
              </label>
              <input
                type="color"
                value={style.backgroundColor || "#FAF8F5"}
                onChange={(e) =>
                  updateStyle({ backgroundColor: e.target.value })
                }
                className="mt-1 h-9 w-full rounded border border-stone-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Text Color
              </label>
              <input
                type="color"
                value={style.textColor || "#1A1D1B"}
                onChange={(e) => updateStyle({ textColor: e.target.value })}
                className="mt-1 h-9 w-full rounded border border-stone-300"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === "leadForm" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-stone-200 bg-stone-50 p-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-stone-900">
              <input
                type="checkbox"
                checked={Boolean(leadForm.enabled)}
                onChange={(e) => updateLeadForm({ enabled: e.target.checked })}
              />
              <span>Enable Lead Generation Form inside Hero</span>
            </label>
            <span className="text-[11px] text-stone-500">
              Submits directly into KulMitra Enquiries
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Form Position
              </label>
              <select
                value={leadForm.position || "right"}
                onChange={(e) =>
                  updateLeadForm({
                    position: e.target.value as "left" | "right" | "bottom",
                  })
                }
                className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="right">Right</option>
                <option value="left">Left</option>
                <option value="bottom">Bottom</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Form Width
              </label>
              <select
                value={leadForm.width || "md"}
                onChange={(e) =>
                  updateLeadForm({
                    width: e.target.value as "sm" | "md" | "lg",
                  })
                }
                className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="sm">Compact</option>
                <option value="md">Standard</option>
                <option value="lg">Wide</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Form Title
              </label>
              <input
                type="text"
                value={leadForm.title || ""}
                onChange={(e) => updateLeadForm({ title: e.target.value })}
                className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Submit Button Text
              </label>
              <input
                type="text"
                value={leadForm.submitButtonText || ""}
                onChange={(e) =>
                  updateLeadForm({ submitButtonText: e.target.value })
                }
                className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-stone-700">
                Form Description
              </label>
              <input
                type="text"
                value={leadForm.description || ""}
                onChange={(e) =>
                  updateLeadForm({ description: e.target.value })
                }
                className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-stone-700">
                Success Message
              </label>
              <input
                type="text"
                value={leadForm.successMessage || ""}
                onChange={(e) =>
                  updateLeadForm({ successMessage: e.target.value })
                }
                className="mt-1 w-full rounded border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Supported Lead Fields (Enable, Require, Label &amp; Order)
            </h3>
            {fields
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((f, idx, arr) => (
                <div
                  key={f.key}
                  className="grid grid-cols-1 items-center gap-2 rounded border border-stone-200 bg-white p-2.5 text-xs sm:grid-cols-12"
                >
                  <div className="flex items-center gap-2 sm:col-span-3">
                    <input
                      type="checkbox"
                      checked={f.enabled}
                      onChange={(e) => {
                        const next = arr.map((item) =>
                          item.key === f.key
                            ? { ...item, enabled: e.target.checked }
                            : item
                        );
                        updateLeadForm({ fields: next });
                      }}
                    />
                    <span className="font-semibold text-stone-800">{f.key}</span>
                  </div>
                  <input
                    type="text"
                    value={f.label}
                    onChange={(e) => {
                      const next = arr.map((item) =>
                        item.key === f.key
                          ? { ...item, label: e.target.value }
                          : item
                      );
                      updateLeadForm({ fields: next });
                    }}
                    placeholder="Label"
                    className="rounded border border-stone-300 px-2 py-1 sm:col-span-3"
                  />
                  <input
                    type="text"
                    value={f.placeholder}
                    onChange={(e) => {
                      const next = arr.map((item) =>
                        item.key === f.key
                          ? { ...item, placeholder: e.target.value }
                          : item
                      );
                      updateLeadForm({ fields: next });
                    }}
                    placeholder="Placeholder"
                    className="rounded border border-stone-300 px-2 py-1 sm:col-span-3"
                  />
                  <label className="flex items-center gap-1 sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={f.required}
                      onChange={(e) => {
                        const next = arr.map((item) =>
                          item.key === f.key
                            ? { ...item, required: e.target.checked }
                            : item
                        );
                        updateLeadForm({ fields: next });
                      }}
                    />
                    <span>Required</span>
                  </label>
                  <div className="flex justify-end gap-1 sm:col-span-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveLeadField(idx, -1)}
                      aria-label="Move field up"
                      className="rounded border border-stone-200 p-1 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === arr.length - 1}
                      onClick={() => moveLeadField(idx, 1)}
                      aria-label="Move field down"
                      className="rounded border border-stone-200 p-1 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        acceptType={pickerTarget?.accept || "image"}
        onSelect={(asset) => {
          if (pickerTarget) {
            updateContent({ [pickerTarget.field]: asset.url });
          }
          setPickerTarget(null);
        }}
        onClose={() => setPickerTarget(null)}
      />
    </div>
  );
}

