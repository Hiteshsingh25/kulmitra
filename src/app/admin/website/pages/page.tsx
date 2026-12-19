"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  Globe,
  History,
  ImageIcon,
  Layers,
  Loader2,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  SearchCheck,
  Smartphone,
  Tablet,
  Trash2,
} from "lucide-react";
import {
  fetchAdminWebsitePage,
  fetchAdminWebsitePages,
  fetchAdminWebsiteSettings,
  fetchCategories,
  fetchCities,
  fetchFeaturedProperties,
  fetchPublicProperties,
  fetchPublicServices,
  previewWebsitePage,
  publishWebsitePage,
  restoreWebsitePageRevision,
  saveWebsitePageDraft,
} from "@/lib/api-client";
import {
  CategoryItem,
  CityItem,
  PublicProperty,
  ServiceItem,
  WebsitePageDoc,
  WebsitePageSeo,
  WebsiteSection,
  WebsiteSectionType,
  WebsiteSettingsDoc,
} from "@/types/marketplace";
import { HeroEditorPanel } from "@/components/admin/HeroEditorPanel";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";
import { PageSectionRenderer } from "@/components/cms/PageSectionRenderer";

const SECTION_VARIANTS: Partial<Record<WebsiteSectionType, { value: string; label: string }[]>> = {
  "property-search": [
    { value: "default", label: "Standard Bar" },
    { value: "compact", label: "Compact Bar" },
  ],
  "discovery-shortcuts": [
    { value: "asymmetric", label: "Asymmetric Editorial Grid" },
    { value: "balanced", label: "Balanced Cards" },
  ],
  "property-categories": [
    { value: "grid", label: "5-Column Grid" },
    { value: "compact", label: "Compact Strip" },
  ],
  "featured-properties": [
    { value: "grid", label: "3-Column Property Grid" },
    { value: "spotlight", label: "Spotlight Grid" },
  ],
  "latest-properties": [
    { value: "grid", label: "3-Column Property Grid" },
    { value: "compact", label: "Compact Grid" },
  ],
  "why-kulmitr": [
    { value: "grid", label: "4-Column Pillars" },
    { value: "cards", label: "Bordered Cards" },
  ],
  "how-it-works": [
    { value: "steps", label: "3-Step Process" },
    { value: "cards", label: "Step Cards" },
  ],
  "services-showcase": [
    { value: "cards", label: "Service Cards Grid" },
    { value: "detailed", label: "Detailed Rows" },
  ],
  "promo-banner": [
    { value: "banner", label: "Full-Width Banner" },
    { value: "split", label: "Text + Side Image" },
  ],
  statistics: [
    { value: "grid", label: "Metric Strip" },
    { value: "cards", label: "Metric Cards" },
  ],
  "contact-cta": [
    { value: "banner", label: "Dark CTA Strip" },
    { value: "card", label: "Framed Card CTA" },
  ],
  "page-header": [
    { value: "editorial", label: "Editorial Banner" },
    { value: "minimal", label: "Minimal Header" },
  ],
  "catalog-grid": [{ value: "default", label: "Filterable Property Catalog" }],
  "about-story": [
    { value: "split", label: "Story + Approach Card" },
    { value: "centered", label: "Centered Story" },
  ],
  "about-principles": [{ value: "cards", label: "Operating Principles Grid" }],
  "contact-section": [{ value: "split", label: "Contact Form + Office Details" }],
};

type DeviceViewport = "desktop" | "tablet" | "mobile";
type EditorTab = "sections" | "seo" | "revisions";

function WebsitePagesInner() {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get("slug") || "home";

  const [pages, setPages] = useState<WebsitePageDoc[]>([]);
  const [activeSlug, setActiveSlug] = useState<string>(initialSlug);
  const [activePage, setActivePage] = useState<WebsitePageDoc | null>(null);
  const [sections, setSections] = useState<WebsiteSection[]>([]);
  const [seo, setSeo] = useState<WebsitePageSeo>({
    title: "",
    description: "",
    ogImageUrl: "",
    canonicalUrl: "",
  });
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<EditorTab>("sections");
  const [viewport, setViewport] = useState<DeviceViewport>("desktop");
  const [showPreviewPane, setShowPreviewPane] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [restoringVersion, setRestoringVersion] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Media picker state
  const [mediaTarget, setMediaTarget] = useState<{
    kind: "section-bg" | "content-key" | "seo-og";
    contentKey?: string;
    title: string;
  } | null>(null);

  // Live preview context data
  const [previewCtx, setPreviewCtx] = useState<{
    categories: CategoryItem[];
    cities: CityItem[];
    services: ServiceItem[];
    featuredProperties: PublicProperty[];
    latestProperties: PublicProperty[];
    settings: WebsiteSettingsDoc | null;
  }>({
    categories: [],
    cities: [],
    services: [],
    featuredProperties: [],
    latestProperties: [],
    settings: null,
  });

  const loadPagesAndContext = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [allPages, pageDoc, categories, cities, services, featured, latest, settings] =
        await Promise.all([
          fetchAdminWebsitePages(),
          fetchAdminWebsitePage(activeSlug),
          fetchCategories().catch(() => []),
          fetchCities().catch(() => []),
          fetchPublicServices().catch(() => []),
          fetchFeaturedProperties(6).catch(() => []),
          fetchPublicProperties({ limit: 6 }).then((r) => r.data).catch(() => []),
          fetchAdminWebsiteSettings().catch(() => null),
        ]);
      setPages(allPages);
      setActivePage(pageDoc);
      const draftSections = (pageDoc.draftConfig?.sections || [])
        .slice()
        .sort((a, b) => (a.order || 0) - (b.order || 0));
      setSections(draftSections);
      setSeo(
        pageDoc.draftConfig?.seo || {
          title: "",
          description: "",
          ogImageUrl: "",
          canonicalUrl: "",
        }
      );
      setSelectedSectionId((prev) =>
        draftSections.some((s) => s.id === prev) ? prev : draftSections[0]?.id || ""
      );
      setHasUnsavedChanges(false);
      setPreviewCtx({
        categories,
        cities,
        services,
        featuredProperties: featured,
        latestProperties: latest,
        settings,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load website pages.");
    } finally {
      setLoading(false);
    }
  }, [activeSlug]);

  useEffect(() => {
    loadPagesAndContext();
  }, [loadPagesAndContext]);

  const selectedSection = useMemo(
    () => sections.find((s) => s.id === selectedSectionId) || sections[0] || null,
    [sections, selectedSectionId]
  );

  const updateSection = (updated: WebsiteSection) => {
    setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setHasUnsavedChanges(true);
  };

  const updateContentField = (sectionId: string, key: string, value: unknown) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId ? { ...s, content: { ...(s.content || {}), [key]: value } } : s
      )
    );
    setHasUnsavedChanges(true);
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const next = sections.slice();
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setSections(next.map((s, idx) => ({ ...s, order: idx + 1 })));
    setHasUnsavedChanges(true);
  };

  const handleSaveDraft = async () => {
    if (!activePage) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await saveWebsitePageDraft(activePage.slug, {
        sections,
        seo,
      });
      const updated = res.data.page;
      setActivePage(updated);
      setHasUnsavedChanges(false);
      setSuccessMsg(
        `Draft saved for "${activePage.name}". Public visitors still see v${updated.version} until you publish.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save draft.");
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewServer = async () => {
    if (!activePage) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await saveWebsitePageDraft(activePage.slug, { sections, seo });
      const res = await previewWebsitePage(activePage.slug);
      const previewSections = (res.data.preview.sections || [])
        .slice()
        .sort((a, b) => (a.order || 0) - (b.order || 0));
      setSections(previewSections);
      setSeo(res.data.preview.seo);
      setShowPreviewPane(true);
      setHasUnsavedChanges(false);
      setSuccessMsg(`Live preview updated from saved draft for "${activePage.name}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Preview generation failed.");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!activePage) return;
    setPublishing(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (hasUnsavedChanges) {
        await saveWebsitePageDraft(activePage.slug, { sections, seo });
      }
      const pubRes = await publishWebsitePage(activePage.slug);
      const published = pubRes.data.page;
      setActivePage(published);
      setHasUnsavedChanges(false);
      setSuccessMsg(
        `Published "${published.name}" as v${published.version}. Live changes are now visible on the public KulMitra website.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to publish page.");
    } finally {
      setPublishing(false);
    }
  };

  const handleRestore = async (version: number, publishImmediately: boolean) => {
    if (!activePage) return;
    setRestoringVersion(version);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const restRes = await restoreWebsitePageRevision(
        activePage.slug,
        version,
        publishImmediately
      );
      const restored = restRes.data.page;
      setActivePage(restored);
      setSections(
        (restored.draftConfig?.sections || [])
          .slice()
          .sort((a, b) => (a.order || 0) - (b.order || 0))
      );
      setSeo(restored.draftConfig?.seo || seo);
      setHasUnsavedChanges(false);
      setSuccessMsg(
        publishImmediately
          ? `Restored revision v${version} and published immediately as v${restored.version}.`
          : `Loaded revision v${version} into Draft. Review preview and click Publish when ready.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Restore failed.");
    } finally {
      setRestoringVersion(null);
    }
  };

  if (loading && !activePage) {
    return (
      <div className="flex items-center justify-center py-20 text-stone-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading Website CMS...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Publish Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
            Website Management · Page & Homepage CMS
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-stone-900">
            {activePage?.name || "Website Pages"} Customization
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Edit sections safely in Draft, preview across Desktop, Tablet & Mobile, then Publish to
            the live KulMitra website.
            {activePage && (
              <span className="ml-2 inline-flex items-center rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
                Live v{activePage.version}
              </span>
            )}
            {hasUnsavedChanges && (
              <span className="ml-2 inline-flex items-center rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                Unsaved draft edits
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreviewPane((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            <Eye className="h-3.5 w-3.5" />
            {showPreviewPane ? "Hide Preview" : "Show Preview"}
          </button>
          <button
            type="button"
            onClick={handlePreviewServer}
            disabled={saving || publishing}
            className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50 disabled:opacity-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Save & Refresh Preview
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={saving || publishing}
            className="inline-flex items-center gap-1.5 rounded-md border border-forest-700 bg-white px-3.5 py-2 text-xs font-semibold text-forest-800 hover:bg-forest-50 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Draft
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={saving || publishing}
            className="inline-flex items-center gap-1.5 rounded-md bg-forest-700 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
          >
            {publishing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Globe className="h-3.5 w-3.5" />
            )}
            Publish Live
          </button>
        </div>
      </div>

      {/* Page Selector Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {pages.map((pg) => (
            <button
              key={pg.slug}
              type="button"
              onClick={() => setActiveSlug(pg.slug)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeSlug === pg.slug
                  ? "bg-forest-700 text-white"
                  : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              {pg.name}
            </button>
          ))}
        </div>

        <div className="flex gap-1 rounded-md border border-stone-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab("sections")}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium ${
              activeTab === "sections"
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:bg-stone-50"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Sections ({sections.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("seo")}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium ${
              activeTab === "seo"
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:bg-stone-50"
            }`}
          >
            <SearchCheck className="h-3.5 w-3.5" />
            Page SEO
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("revisions")}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium ${
              activeTab === "revisions"
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:bg-stone-50"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Revisions ({activePage?.revisions?.length || 0})
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Workspace */}
      {activeTab === "sections" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Ordered Section List */}
          <div className="space-y-2 lg:col-span-4">
            <div className="rounded-lg border border-stone-200 bg-white p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                Page Sections (Drag-free safe order)
              </p>
              <div className="space-y-1.5">
                {sections.map((sec, idx) => {
                  const isSelected = selectedSection?.id === sec.id;
                  return (
                    <div
                      key={sec.id}
                      className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 transition-colors ${
                        isSelected
                          ? "border-forest-600 bg-forest-50/70"
                          : "border-stone-200 bg-white hover:bg-stone-50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedSectionId(sec.id)}
                        className="flex min-w-0 flex-1 flex-col text-left"
                      >
                        <span className="truncate text-xs font-semibold text-stone-900">
                          {sec.label || sec.type}
                        </span>
                        <span className="text-[11px] text-stone-500">
                          {sec.type} · {sec.variant}
                        </span>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          title="Move up"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, -1)}
                          className="rounded p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Move down"
                          disabled={idx === sections.length - 1}
                          onClick={() => moveSection(idx, 1)}
                          className="rounded p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <label className="ml-1 inline-flex cursor-pointer items-center">
                          <input
                            type="checkbox"
                            checked={sec.enabled}
                            onChange={(e) =>
                              updateSection({ ...sec, enabled: e.target.checked })
                            }
                            className="h-3.5 w-3.5 rounded border-stone-300 text-forest-700"
                            title="Enable or disable section"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Active Section Editor */}
          <div className="lg:col-span-8">
            {!selectedSection ? (
              <div className="rounded-lg border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
                Select a section on the left to customize it.
              </div>
            ) : selectedSection.type === "hero" ? (
              <HeroEditorPanel section={selectedSection} onChange={updateSection} />
            ) : (
              <GenericSectionEditor
                section={selectedSection}
                onChange={updateSection}
                onUpdateContent={(k, v) => updateContentField(selectedSection.id, k, v)}
                onOpenMedia={(kind, title, contentKey) =>
                  setMediaTarget({ kind, title, contentKey })
                }
              />
            )}
          </div>
        </div>
      )}

      {activeTab === "seo" && (
        <div className="max-w-2xl space-y-4 rounded-lg border border-stone-200 bg-white p-6">
          <h2 className="font-serif text-xl font-semibold text-stone-900">
            SEO Metadata — {activePage?.name}
          </h2>
          <div>
            <label className="block text-xs font-semibold text-stone-700">Page Title</label>
            <input
              type="text"
              value={seo.title}
              onChange={(e) => {
                setSeo((p) => ({ ...p, title: e.target.value }));
                setHasUnsavedChanges(true);
              }}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Meta Description
            </label>
            <textarea
              rows={3}
              value={seo.description}
              onChange={(e) => {
                setSeo((p) => ({ ...p, description: e.target.value }));
                setHasUnsavedChanges(true);
              }}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">Open Graph Image</label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={seo.ogImageUrl}
                onChange={(e) => {
                  setSeo((p) => ({ ...p, ogImageUrl: e.target.value }));
                  setHasUnsavedChanges(true);
                }}
                placeholder="/uploads/media/... or /images/..."
                className="flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  setMediaTarget({ kind: "seo-og", title: "Select Open Graph Image" })
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Browse Media
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">Canonical URL</label>
            <input
              type="text"
              value={seo.canonicalUrl}
              onChange={(e) => {
                setSeo((p) => ({ ...p, canonicalUrl: e.target.value }));
                setHasUnsavedChanges(true);
              }}
              placeholder="Optional canonical path or full URL"
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}

      {activeTab === "revisions" && (
        <div className="rounded-lg border border-stone-200 bg-white p-6">
          <h2 className="font-serif text-xl font-semibold text-stone-900">
            Published Revision History — {activePage?.name}
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Restore any previous published snapshot into Draft or publish it immediately.
          </p>
          {!activePage?.revisions?.length ? (
            <p className="mt-6 text-sm text-stone-500">No previous revisions recorded yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-stone-100">
              {activePage.revisions
                .slice()
                .reverse()
                .map((rev) => (
                  <div
                    key={rev.version}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-stone-900">
                        Version {rev.version}
                      </p>
                      <p className="text-xs text-stone-500">
                        Published {new Date(rev.publishedAt).toLocaleString()} ·{" "}
                        {rev.config?.sections?.filter((s) => s.enabled).length || 0} active sections
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={restoringVersion === rev.version}
                        onClick={() => handleRestore(rev.version, false)}
                        className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Restore to Draft
                      </button>
                      <button
                        type="button"
                        disabled={restoringVersion === rev.version}
                        onClick={() => handleRestore(rev.version, true)}
                        className="inline-flex items-center gap-1 rounded bg-forest-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-forest-800 disabled:opacity-50"
                      >
                        Restore & Publish
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Live Responsive Preview Frame */}
      {showPreviewPane && (
        <div className="rounded-lg border border-stone-200 bg-stone-100 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Draft Live Preview ({activePage?.name})
              </span>
            </div>
            <div className="flex items-center gap-1 rounded-md border border-stone-300 bg-white p-1">
              <button
                type="button"
                onClick={() => setViewport("desktop")}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                  viewport === "desktop" ? "bg-forest-700 text-white" : "text-stone-600"
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setViewport("tablet")}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                  viewport === "tablet" ? "bg-forest-700 text-white" : "text-stone-600"
                }`}
              >
                <Tablet className="h-3.5 w-3.5" />
                Tablet
              </button>
              <button
                type="button"
                onClick={() => setViewport("mobile")}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                  viewport === "mobile" ? "bg-forest-700 text-white" : "text-stone-600"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Mobile
              </button>
            </div>
          </div>

          <div
            className={`mx-auto overflow-hidden rounded-lg border border-stone-300 bg-stone-50 shadow-sm transition-all ${
              viewport === "desktop"
                ? "w-full"
                : viewport === "tablet"
                  ? "max-w-[768px]"
                  : "max-w-[390px]"
            }`}
          >
            <PageSectionRenderer
              sections={sections}
              ctx={{
                ...previewCtx,
                isPreview: true,
              }}
            />
          </div>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(mediaTarget)}
        acceptType="image"
        title={mediaTarget?.title || "Select Image"}
        onClose={() => setMediaTarget(null)}
        onSelect={(asset) => {
          if (!mediaTarget) return;
          if (mediaTarget.kind === "seo-og") {
            setSeo((p) => ({ ...p, ogImageUrl: asset.url }));
            setHasUnsavedChanges(true);
          } else if (mediaTarget.kind === "section-bg" && selectedSection) {
            updateSection({
              ...selectedSection,
              style: { ...(selectedSection.style || {}), backgroundImageUrl: asset.url },
            });
          } else if (
            mediaTarget.kind === "content-key" &&
            mediaTarget.contentKey &&
            selectedSection
          ) {
            updateContentField(selectedSection.id, mediaTarget.contentKey, asset.url);
          }
          setMediaTarget(null);
        }}
      />
    </div>
  );
}

function GenericSectionEditor({
  section,
  onChange,
  onUpdateContent,
  onOpenMedia,
}: {
  section: WebsiteSection;
  onChange: (updated: WebsiteSection) => void;
  onUpdateContent: (key: string, value: unknown) => void;
  onOpenMedia: (
    kind: "section-bg" | "content-key",
    title: string,
    contentKey?: string
  ) => void;
}) {
  const c = (section.content || {}) as Record<string, unknown>;
  const variants = SECTION_VARIANTS[section.type] || [{ value: section.variant, label: section.variant }];

  const arrayItems = Array.isArray(c.items)
    ? (c.items as Record<string, string>[])
    : null;

  return (
    <div className="space-y-6 rounded-lg border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-stone-900">
            {section.label || section.type}
          </h2>
          <p className="text-xs text-stone-500">Section type: {section.type}</p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700">
          <input
            type="checkbox"
            checked={section.enabled}
            onChange={(e) => onChange({ ...section, enabled: e.target.checked })}
            className="h-4 w-4 rounded border-stone-300 text-forest-700"
          />
          Visible on page
        </label>
      </div>

      {/* Layout, Spacing, Colors */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700">Section Label</label>
          <input
            type="text"
            value={section.label}
            onChange={(e) => onChange({ ...section, label: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">Layout Variant</label>
          <select
            value={section.variant}
            onChange={(e) => onChange({ ...section, variant: e.target.value })}
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
          >
            {variants.map((v) => (
              <option key={v.value} value={v.value}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">Spacing</label>
          <select
            value={section.spacing}
            onChange={(e) =>
              onChange({
                ...section,
                spacing: e.target.value as WebsiteSection["spacing"],
              })
            }
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
          >
            <option value="compact">Compact</option>
            <option value="normal">Normal</option>
            <option value="spacious">Spacious</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">Text Alignment</label>
          <select
            value={section.alignment}
            onChange={(e) =>
              onChange({
                ...section,
                alignment: e.target.value as WebsiteSection["alignment"],
              })
            }
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </div>
      </div>

      {/* Style Colors & Optional Background Image */}
      <div className="grid grid-cols-1 gap-4 rounded-md bg-stone-50 p-3 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-semibold text-stone-700">Background Color</label>
          <div className="mt-1 flex gap-2">
            <input
              type="color"
              value={section.style?.backgroundColor || "#FAF8F5"}
              onChange={(e) =>
                onChange({
                  ...section,
                  style: { ...(section.style || {}), backgroundColor: e.target.value },
                })
              }
              className="h-8 w-10 cursor-pointer rounded border border-stone-300"
            />
            <input
              type="text"
              value={section.style?.backgroundColor || ""}
              onChange={(e) =>
                onChange({
                  ...section,
                  style: { ...(section.style || {}), backgroundColor: e.target.value },
                })
              }
              className="flex-1 rounded border border-stone-300 px-2 py-1 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">Text Color</label>
          <div className="mt-1 flex gap-2">
            <input
              type="color"
              value={section.style?.textColor || "#1A1D1B"}
              onChange={(e) =>
                onChange({
                  ...section,
                  style: { ...(section.style || {}), textColor: e.target.value },
                })
              }
              className="h-8 w-10 cursor-pointer rounded border border-stone-300"
            />
            <input
              type="text"
              value={section.style?.textColor || ""}
              onChange={(e) =>
                onChange({
                  ...section,
                  style: { ...(section.style || {}), textColor: e.target.value },
                })
              }
              className="flex-1 rounded border border-stone-300 px-2 py-1 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700">Background Image</label>
          <div className="mt-1 flex gap-1.5">
            <input
              type="text"
              value={section.style?.backgroundImageUrl || ""}
              onChange={(e) =>
                onChange({
                  ...section,
                  style: { ...(section.style || {}), backgroundImageUrl: e.target.value },
                })
              }
              placeholder="Optional URL"
              className="flex-1 rounded border border-stone-300 px-2 py-1 text-xs"
            />
            <button
              type="button"
              onClick={() => onOpenMedia("section-bg", "Select Background Image")}
              className="rounded border border-stone-300 bg-white px-2 py-1 text-xs hover:bg-stone-100"
            >
              Pick
            </button>
          </div>
        </div>
      </div>

      {/* Common Structured Text Content Fields */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {"eyebrow" in c && (
          <div>
            <label className="block text-xs font-semibold text-stone-700">Eyebrow</label>
            <input
              type="text"
              value={String(c.eyebrow || "")}
              onChange={(e) => onUpdateContent("eyebrow", e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        )}
        {"heading" in c && (
          <div>
            <label className="block text-xs font-semibold text-stone-700">Heading</label>
            <input
              type="text"
              value={String(c.heading || "")}
              onChange={(e) => onUpdateContent("heading", e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        )}
        {"description" in c && (
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-stone-700">Description</label>
            <textarea
              rows={2}
              value={String(c.description || "")}
              onChange={(e) => onUpdateContent("description", e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        )}
        {"ctaLabel" in c && (
          <div>
            <label className="block text-xs font-semibold text-stone-700">CTA Label</label>
            <input
              type="text"
              value={String(c.ctaLabel || "")}
              onChange={(e) => onUpdateContent("ctaLabel", e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        )}
        {"ctaHref" in c && (
          <div>
            <label className="block text-xs font-semibold text-stone-700">CTA Link</label>
            <input
              type="text"
              value={String(c.ctaHref || "")}
              onChange={(e) => onUpdateContent("ctaHref", e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        )}
        {"emptyTitle" in c && (
          <div>
            <label className="block text-xs font-semibold text-stone-700">Empty State Title</label>
            <input
              type="text"
              value={String(c.emptyTitle || "")}
              onChange={(e) => onUpdateContent("emptyTitle", e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        )}
        {"emptyDescription" in c && (
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Empty State Message
            </label>
            <input
              type="text"
              value={String(c.emptyDescription || "")}
              onChange={(e) => onUpdateContent("emptyDescription", e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        )}
        {"limit" in c && (
          <div>
            <label className="block text-xs font-semibold text-stone-700">Max Items to Show</label>
            <input
              type="number"
              min={1}
              max={12}
              value={Number(c.limit || 6)}
              onChange={(e) => onUpdateContent("limit", Number(e.target.value) || 6)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        )}
      </div>

      {/* Discovery Shortcuts / Image keys */}
      {section.type === "discovery-shortcuts" && (
        <div className="space-y-4 border-t border-stone-100 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Discovery Cards
          </p>
          {[
            { prefix: "buy", label: "Buy Card" },
            { prefix: "rent", label: "Rent Card" },
            { prefix: "explore", label: "Explore Card" },
          ].map(({ prefix, label }) => (
            <div key={prefix} className="grid grid-cols-1 gap-3 rounded border border-stone-200 p-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {label} Title
                </label>
                <input
                  type="text"
                  value={String(c[`${prefix}Title`] || "")}
                  onChange={(e) => onUpdateContent(`${prefix}Title`, e.target.value)}
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {label} Image
                </label>
                <div className="mt-1 flex gap-1.5">
                  <input
                    type="text"
                    value={String(c[`${prefix}ImageUrl`] || "")}
                    onChange={(e) => onUpdateContent(`${prefix}ImageUrl`, e.target.value)}
                    className="flex-1 rounded border border-stone-300 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMedia("content-key", `Select ${label} Image`, `${prefix}ImageUrl`)
                    }
                    className="rounded border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs hover:bg-stone-100"
                  >
                    Media
                  </button>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-700">
                  {label} Description
                </label>
                <input
                  type="text"
                  value={String(c[`${prefix}Description`] || "")}
                  onChange={(e) => onUpdateContent(`${prefix}Description`, e.target.value)}
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Promo Banner Image */}
      {section.type === "promo-banner" && (
        <div className="flex items-end gap-2 border-t border-stone-100 pt-4">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-stone-700">Banner Image</label>
            <input
              type="text"
              value={String(c.imageUrl || "")}
              onChange={(e) => onUpdateContent("imageUrl", e.target.value)}
              placeholder="Optional promotional image"
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => onOpenMedia("content-key", "Select Promo Banner Image", "imageUrl")}
            className="rounded-md border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-medium hover:bg-stone-100"
          >
            Choose Media
          </button>
        </div>
      )}

      {/* Generic Remaining Scalar Content Keys (e.g. about-story / statistics toggles) */}
      {"useLiveDatabaseCounts" in c && (
        <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700">
          <input
            type="checkbox"
            checked={Boolean(c.useLiveDatabaseCounts)}
            onChange={(e) => onUpdateContent("useLiveDatabaseCounts", e.target.checked)}
            className="h-4 w-4 rounded border-stone-300 text-forest-700"
          />
          Display live database counts (Published properties, Active categories, Active cities)
        </label>
      )}

      {"approachHeading" in c && (
        <div className="space-y-3 border-t border-stone-100 pt-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Approach Box Heading
            </label>
            <input
              type="text"
              value={String(c.approachHeading || "")}
              onChange={(e) => onUpdateContent("approachHeading", e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Approach Box Description
            </label>
            <textarea
              rows={2}
              value={String(c.approachDescription || "")}
              onChange={(e) => onUpdateContent("approachDescription", e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      )}

      {/* Structured Items List Editor (why-kulmitr, how-it-works, about-principles, statistics) */}
      {arrayItems && (
        <div className="space-y-3 border-t border-stone-100 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Section Items ({arrayItems.length})
            </p>
            <button
              type="button"
              onClick={() =>
                onUpdateContent("items", [
                  ...arrayItems,
                  section.type === "how-it-works"
                    ? { step: `0${arrayItems.length + 1}`, title: "New Step", description: "" }
                    : section.type === "statistics"
                      ? { label: "Metric", value: "0" }
                      : { title: "New Item", description: "", icon: "Compass" },
                ])
              }
              className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </button>
          </div>
          {arrayItems.map((item, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-md border border-stone-200 bg-stone-50/70 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-stone-600">Item #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateContent(
                      "items",
                      arrayItems.filter((_, i) => i !== idx)
                    )
                  }
                  className="text-xs text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {Object.keys(item).map((k) => (
                  <div key={k} className={k === "description" ? "sm:col-span-3" : ""}>
                    <label className="block text-[11px] font-semibold capitalize text-stone-600">
                      {k}
                    </label>
                    <input
                      type="text"
                      value={item[k] || ""}
                      onChange={(e) => {
                        const next = arrayItems.slice();
                        next[idx] = { ...next[idx], [k]: e.target.value };
                        onUpdateContent("items", next);
                      }}
                      className="mt-0.5 w-full rounded border border-stone-300 bg-white px-2.5 py-1 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminWebsitePagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-stone-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading Website Pages...
        </div>
      }
    >
      <WebsitePagesInner />
    </Suspense>
  );
}
