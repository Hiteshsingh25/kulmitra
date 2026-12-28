"use client";

import React, { useState } from "react";
import { Building2 } from "lucide-react";

interface SafePropertyImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
  fallbackLabel?: string;
}

export function SafePropertyImage({
  src,
  alt,
  className = "h-full w-full object-cover",
  loading = "lazy",
  fallbackLabel,
}: SafePropertyImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-stone-100 text-stone-400">
        <Building2 className="h-7 w-7" aria-hidden="true" />
        {fallbackLabel && (
          <span className="px-2 text-center text-[11px] font-medium">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
