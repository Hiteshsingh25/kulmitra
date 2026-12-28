"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Share2,
} from "lucide-react";

interface ShareLinkPanelProps {
  shareToken: string;
  propertyTitle: string;
  listOnMarketplace?: boolean;
  onDone?: () => void;
  doneLabel?: string;
}

export function ShareLinkPanel({
  shareToken,
  propertyTitle,
  listOnMarketplace = true,
  onDone,
  doneLabel = "Go to My Properties",
}: ShareLinkPanelProps) {
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const sharePath = `/share/${shareToken}`;
  const fullUrl = origin ? `${origin}${sharePath}` : sharePath;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // iOS / non-HTTPS clipboard fallback
      const textarea = document.createElement("textarea");
      textarea.value = fullUrl;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.setSelectionRange(0, textarea.value.length);
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `Check out this property: ${propertyTitle}\n${fullUrl}`
  )}`;

  return (
    <div className="rounded-md border border-forest-200 bg-forest-50/70 p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-forest-800">
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Shareable Property Link Ready</span>
          </p>
          <h3 className="mt-1 font-serif text-xl font-semibold text-stone-900">
            {propertyTitle}
          </h3>
          <p className="mt-1 text-xs text-stone-700">
            {listOnMarketplace
              ? "Your listing is submitted for KulMitra marketplace review, and you can immediately share this link with clients."
              : "This property is saved as Share Link Only (not listed publicly on KulMitra marketplace). Share this link directly with anyone."}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          readOnly
          value={fullUrl}
          aria-label="Generated shareable link"
          onClick={(e) => (e.target as HTMLInputElement).select()}
          className="flex-1 rounded border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center justify-center gap-1.5 rounded bg-forest-700 px-4 py-2 text-xs font-semibold text-stone-50 hover:bg-forest-800"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy Link</span>
            </>
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100"
          >
            <Share2 className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            <span>Share on WhatsApp</span>
          </a>
          <Link
            href={sharePath}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100"
          >
            <span>Preview Share Page</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {onDone && (
          <button
            type="button"
            onClick={onDone}
            className="rounded bg-stone-900 px-4 py-1.5 text-xs font-semibold text-stone-50 hover:bg-stone-800"
          >
            {doneLabel}
          </button>
        )}
      </div>
    </div>
  );
}
