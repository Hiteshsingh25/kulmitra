"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Check,
  Film,
  ImageIcon,
  Loader2,
  Search,
  Upload,
  X,
} from "lucide-react";
import { fetchAdminMedia, uploadAdminMedia } from "@/lib/api-client";
import { MediaAssetItem } from "@/types/marketplace";

interface MediaPickerModalProps {
  open: boolean;
  acceptType?: "image" | "video" | "all";
  title?: string;
  onSelect: (asset: MediaAssetItem) => void;
  onClose: () => void;
}

export function MediaPickerModal({
  open,
  acceptType = "image",
  title = "Select or Upload Media",
  onSelect,
  onClose,
}: MediaPickerModalProps) {
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAssets = useCallback(async () => {
    if (!open) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminMedia({
        fileType: acceptType,
        q: q.trim() || undefined,
        limit: 24,
      });
      setAssets(res.data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load media.");
    } finally {
      setLoading(false);
    }
  }, [open, acceptType, q]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  if (!open) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    setUploading(true);
    setErrorMsg(null);
    try {
      const uploaded = await uploadAdminMedia(files);
      await loadAssets();
      if (uploaded[0]) {
        onSelect(uploaded[0]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-md border border-stone-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 className="font-serif text-xl font-semibold text-stone-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media picker"
            className="rounded p-1 text-stone-500 hover:bg-stone-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search media by filename..."
              className="w-full rounded border border-stone-300 py-2 pr-3 pl-9 text-xs text-stone-900"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded bg-forest-700 px-4 py-2 text-xs font-semibold text-stone-50 hover:bg-forest-800">
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{uploading ? "Uploading..." : "Upload New"}</span>
            <input
              type="file"
              accept={
                acceptType === "video"
                  ? "video/mp4,video/webm"
                  : acceptType === "image"
                    ? "image/jpeg,image/png,image/webp"
                    : "image/jpeg,image/png,image/webp,video/mp4,video/webm"
              }
              onChange={handleUpload}
              className="sr-only"
            />
          </label>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mx-5 mt-3 flex items-center gap-2 rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-stone-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Loading media library...</span>
            </div>
          ) : assets.length === 0 ? (
            <div className="py-12 text-center text-xs text-stone-500">
              No uploaded {acceptType === "all" ? "media" : acceptType} files
              found. Upload one above to reuse it across pages.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {assets.map((asset) => (
                <button
                  key={asset._id}
                  type="button"
                  onClick={() => onSelect(asset)}
                  className="group flex flex-col overflow-hidden rounded border border-stone-200 bg-stone-50 text-left transition-all hover:border-forest-700 hover:ring-2 hover:ring-forest-700/20"
                >
                  <div className="relative aspect-[16/10] w-full bg-stone-200">
                    {asset.fileType === "image" ? (
                      <Image
                        src={asset.url}
                        alt={asset.altText || asset.originalFilename}
                        width={300}
                        height={188}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center text-stone-600">
                        <Film className="h-6 w-6" aria-hidden="true" />
                        <span className="mt-1 text-[10px] uppercase">
                          {asset.mimeType.replace("video/", "")}
                        </span>
                      </div>
                    )}
                    <span className="absolute right-1.5 bottom-1.5 hidden rounded bg-forest-700 p-1 text-white group-hover:block">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="p-2">
                    <p className="truncate text-[11px] font-medium text-stone-900">
                      {asset.originalFilename}
                    </p>
                    <p className="text-[10px] text-stone-500 tabular-nums">
                      {Math.round(asset.fileSize / 1024)} KB
                      {asset.width && asset.height
                        ? ` • ${asset.width}×${asset.height}`
                        : ""}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-stone-200 bg-stone-50 px-5 py-3 text-[11px] text-stone-500">
          <span className="inline-flex items-center gap-1">
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Images: JPG/PNG/WebP (min 800px) &bull; Videos: MP4/WebM (max 30s)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

