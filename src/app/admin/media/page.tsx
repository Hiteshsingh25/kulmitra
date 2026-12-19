"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Film,
  ImageIcon,
  Loader2,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import {
  deleteAdminMedia,
  fetchAdminMedia,
  uploadAdminMedia,
} from "@/lib/api-client";
import { MediaAssetItem } from "@/types/marketplace";

function formatBytes(bytes: number) {
  if (!bytes) return "0 B";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminMediaPage() {
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [fileType, setFileType] = useState<"all" | "image" | "video">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [altText, setAltText] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminMedia({
        fileType,
        q: searchQuery.trim() || undefined,
        limit: 48,
      });
      setAssets(res.data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load media library.");
    } finally {
      setLoading(false);
    }
  }, [fileType, searchQuery]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const uploaded = await uploadAdminMedia(Array.from(files), altText);
      setAltText("");
      setSuccessMsg(`Uploaded ${uploaded.length} validated media asset(s).`);
      await loadMedia();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Upload rejected by server validation."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (asset: MediaAssetItem) => {
    if (!window.confirm(`Delete "${asset.originalFilename}"?`)) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await deleteAdminMedia(asset._id);
      setSuccessMsg(`Deleted "${asset.originalFilename}".`);
      await loadMedia();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Cannot delete media while referenced by published/draft content."
      );
    }
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setSuccessMsg(`Copied URL: ${url}`);
    } catch {
      setErrorMsg(`Media URL: ${url}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
          Website Management · Media Library
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-stone-900">
          Media Management
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Upload validated website images (JPG/PNG/WebP, min 800px wide, max 5 MB) and hero videos
          (MP4/WebM, max 30 MB, max 30s). Unused assets can be removed safely.
        </p>
      </div>

      {/* Upload Box */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-stone-200 bg-white p-5">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <input
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Optional default alt text for uploaded files..."
            className="min-w-[220px] flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            <span>{uploading ? "Validating & Uploading..." : "Upload Images / Videos"}</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
              className="hidden"
              onChange={(e) => {
                handleUpload(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search filenames..."
              className="w-44 rounded-md border border-stone-300 py-1.5 pl-8 pr-3 text-xs"
            />
          </div>
          {(["all", "image", "video"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFileType(t)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                fileType === t
                  ? "bg-stone-900 text-white"
                  : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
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

      {loading ? (
        <div className="flex items-center justify-center py-20 text-stone-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading media assets...
        </div>
      ) : assets.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 bg-white p-12 text-center text-sm text-stone-500">
          No media assets found. Upload images or videos above to reuse them across KulMitra CMS
          pages.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {assets.map((asset) => (
            <div
              key={asset._id}
              className="flex flex-col overflow-hidden rounded-lg border border-stone-200 bg-white"
            >
              <div className="relative aspect-video bg-stone-100">
                {asset.fileType === "video" ? (
                  <video
                    src={asset.url}
                    controls
                    muted
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Image
                    src={asset.url}
                    alt={asset.altText || asset.originalFilename}
                    fill
                    className="object-cover"
                  />
                )}
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-stone-900/80 px-2 py-0.5 text-[10px] font-medium uppercase text-white">
                  {asset.fileType === "video" ? (
                    <Film className="h-3 w-3" />
                  ) : (
                    <ImageIcon className="h-3 w-3" />
                  )}
                  {asset.mimeType.split("/")[1]}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                  <p className="truncate text-xs font-semibold text-stone-900">
                    {asset.originalFilename}
                  </p>
                  <p className="mt-1 text-[11px] text-stone-500">
                    {formatBytes(asset.fileSize)}
                    {asset.width && asset.height
                      ? ` · ${asset.width}×${asset.height}px`
                      : ""}
                    {asset.duration ? ` · ${asset.duration}s` : ""}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(asset.url)}
                    className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <Copy className="h-3 w-3" />
                    Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(asset)}
                    className="inline-flex items-center gap-1 rounded border border-red-200 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

