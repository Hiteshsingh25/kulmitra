"use client";

import React, { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SafePropertyImage } from "@/components/ui/SafePropertyImage";

interface PropertyGalleryProps {
  imageUrls: string[];
  title: string;
  location: string;
}

export function PropertyGallery({
  imageUrls,
  title,
  location,
}: PropertyGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const images = imageUrls.length > 0 ? imageUrls : [];

  if (images.length === 0) {
    return (
      <div className="flex aspect-[16/10] w-full items-center justify-center rounded-md border border-stone-200 bg-stone-100 text-sm text-stone-500">
        Property photography pending upload
      </div>
    );
  }

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || images.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX;
    if (typeof endX !== "number") return;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta > 0) handlePrev();
      else handleNext();
    }
  };

  return (
    <div className="space-y-3">
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative aspect-[16/10] w-full overflow-hidden rounded-md border border-stone-200 bg-stone-100"
      >
        <SafePropertyImage
          key={images[activeIndex]}
          src={images[activeIndex]}
          alt={`${title} in ${location} — image ${activeIndex + 1} of ${images.length}`}
          loading="eager"
          fallbackLabel="Image unavailable"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/90 text-stone-900 shadow-sm transition-colors hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/90 text-stone-900 shadow-sm transition-colors hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="absolute right-3 bottom-3 rounded bg-stone-900/80 px-2.5 py-1 text-xs font-medium text-stone-50 tabular-nums">
              {activeIndex + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div
          className="grid grid-cols-3 gap-3 sm:grid-cols-4"
          role="tablist"
          aria-label="Property gallery thumbnails"
        >
          {images.map((url, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={url + idx}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`View image ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`relative aspect-[16/10] w-full overflow-hidden rounded border transition-all ${
                  isSelected
                    ? "border-forest-700 ring-2 ring-forest-700/20"
                    : "border-stone-200 opacity-80 hover:opacity-100"
                }`}
              >
                <SafePropertyImage
                  src={url}
                  alt={`${title} thumbnail ${idx + 1}`}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
