import React from "react";
import Image from "next/image";

interface BrandMarkProps {
  className?: string;
  inverted?: boolean;
  logoUrl?: string;
  websiteName?: string;
  tagline?: string;
  primaryColor?: string;
  accentColor?: string;
}

export function BrandMark({
  className = "",
  inverted = false,
  logoUrl = "/images/kulmitra-logo.png",
  websiteName = "KulMitra",
  tagline = "Real Estate",
  primaryColor,
  accentColor,
}: BrandMarkProps) {
  const strokeColor = inverted ? "#FAF8F5" : primaryColor || "#233D32";
  const doorAccent = inverted ? "#D9B99B" : accentColor || "#9A5B3C";

  if (logoUrl) {
    return (
      <span
        className={`inline-flex items-center ${
          inverted ? "rounded-md bg-white/95 px-2.5 py-1 shadow-sm" : ""
        } ${className}`}
      >
        <Image
          src={logoUrl}
          alt={websiteName}
          width={160}
          height={50}
          priority
          className="h-10 w-auto object-contain"
        />
        <span className="sr-only">{websiteName}</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2.5"
          y="2.5"
          width="27"
          height="27"
          rx="3"
          stroke={strokeColor}
          strokeWidth="1.75"
        />
        <path
          d="M8 23V13.5L16 8L24 13.5V23"
          stroke={strokeColor}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 23V17.5H19V23"
          stroke={doorAccent}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif text-[1.4rem] font-semibold tracking-tight ${
            inverted ? "text-stone-50" : "text-stone-900"
          }`}
        >
          {websiteName}
        </span>
        <span
          className={`text-[10px] font-medium uppercase tracking-[0.18em] ${
            inverted ? "text-stone-300" : "text-stone-500"
          }`}
        >
          {tagline}
        </span>
      </span>
    </span>
  );
}
