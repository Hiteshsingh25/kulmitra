import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import {
  CategoryItem,
  CityItem,
  HeroLayoutVariant,
  HeroLeadFormConfig,
  WebsiteSection,
} from "@/types/marketplace";
import { PropertySearch } from "@/components/home/PropertySearch";
import { HeroLeadForm } from "./HeroLeadForm";

interface HeroRendererProps {
  section: WebsiteSection;
  cities: CityItem[];
  categories: CategoryItem[];
  searchSectionEnabled?: boolean;
  isPreview?: boolean;
}

const RADIUS_CLASS_MAP: Record<string, string> = {
  none: "rounded-none",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-xl",
};

const HEADING_SIZE_MAP: Record<string, string> = {
  md: "text-3xl sm:text-4xl lg:text-[2.75rem]",
  lg: "text-4xl sm:text-5xl lg:text-[3.25rem]",
  xl: "text-4xl sm:text-5xl lg:text-[3.5rem]",
};

const BODY_SIZE_MAP: Record<string, string> = {
  sm: "text-sm sm:text-base",
  md: "text-base",
  lg: "text-base sm:text-lg",
};

const HEIGHT_PAD_MAP: Record<string, string> = {
  compact: "py-10 lg:py-12",
  standard: "py-12 lg:py-16",
  tall: "py-16 lg:py-24",
};

const WIDTH_MAP: Record<string, string> = {
  narrow: "max-w-4xl",
  standard: "max-w-7xl",
  wide: "max-w-[1440px]",
};

export function HeroRenderer({
  section,
  cities,
  categories,
  searchSectionEnabled = true,
  isPreview = false,
}: HeroRendererProps) {
  const c = (section.content || {}) as Record<string, unknown>;
  const style = section.style || {};
  const variant = (section.variant || "split") as HeroLayoutVariant;

  const eyebrow = String(c.eyebrow || "");
  const heading = String(c.heading || "The right property.");
  const highlightedText = String(c.highlightedText || "");
  const subtitle = String(c.subtitle || "");
  const description = String(c.description || "");
  const showPrimaryCta = c.showPrimaryCta !== false;
  const primaryCtaLabel = String(c.primaryCtaLabel || "Explore Properties");
  const primaryCtaHref = String(c.primaryCtaHref || "/buy");
  const showSecondaryCta = c.showSecondaryCta !== false;
  const secondaryCtaLabel = String(c.secondaryCtaLabel || "Talk to Our Team");
  const secondaryCtaHref = String(c.secondaryCtaHref || "/contact");

  const imageUrl = String(c.imageUrl || "/images/hero-villa.jpg");
  const imageAlt = String(c.imageAlt || "KulMitra residential property");
  const backgroundImageUrl = String(
    c.backgroundImageUrl || style.backgroundImageUrl || "/images/hero-villa.jpg"
  );
  const backgroundVideoUrl = String(c.backgroundVideoUrl || "");
  const videoPosterUrl = String(c.videoPosterUrl || backgroundImageUrl || "");
  const mobileFallbackImageUrl = String(
    c.mobileFallbackImageUrl || videoPosterUrl || backgroundImageUrl || ""
  );
  const showSearchBar = c.showSearchBar !== false && searchSectionEnabled;
  const leadForm = (c.leadForm || { enabled: false }) as HeroLeadFormConfig;

  const radiusClass = RADIUS_CLASS_MAP[style.borderRadius || "md"] || "rounded-md";
  const headingSizeClass = HEADING_SIZE_MAP[style.headingSize || "xl"] || HEADING_SIZE_MAP.xl;
  const bodySizeClass = BODY_SIZE_MAP[style.bodySize || "lg"] || BODY_SIZE_MAP.lg;
  const heightPadClass = HEIGHT_PAD_MAP[style.heroHeight || "standard"] || HEIGHT_PAD_MAP.standard;
  const containerWidthClass = WIDTH_MAP[style.contentWidth || "standard"] || WIDTH_MAP.standard;
  const overlayOpacity =
    typeof style.overlayOpacity === "number" ? style.overlayOpacity : 0.48;

  const alignClass =
    section.alignment === "center"
      ? "text-center items-center"
      : section.alignment === "right"
        ? "text-right items-end"
        : "text-left items-start";

  const isBackgroundMedia =
    variant === "full-bg-image" ||
    variant === "full-bg-video" ||
    variant === "bg-image-side-form";

  const textColor =
    style.textColor || (isBackgroundMedia ? "#FAF8F5" : "#1A1D1B");
  const bgColor = style.backgroundColor || "#FAF8F5";

  const renderCopy = (darkBg = false) => (
    <div className={`flex flex-col ${alignClass}`}>
      {eyebrow && (
        <p
          className={`text-xs font-semibold uppercase tracking-[0.2em] ${
            darkBg ? "text-stone-200" : "text-terracotta-600"
          }`}
        >
          {eyebrow}
        </p>
      )}
      <h1
        className={`mt-3 font-serif font-semibold leading-[1.08] ${headingSizeClass}`}
      >
        {heading}{" "}
        {highlightedText && (
          <span className={darkBg ? "text-terracotta-100" : "text-forest-700"}>
            {highlightedText}
          </span>
        )}
      </h1>
      {subtitle && (
        <p
          className={`mt-4 max-w-xl leading-relaxed ${bodySizeClass} ${
            darkBg ? "text-stone-100/95" : "text-stone-600"
          }`}
        >
          {subtitle}
        </p>
      )}
      {description && (
        <p
          className={`mt-3 max-w-xl text-sm leading-relaxed ${
            darkBg ? "text-stone-200/90" : "text-stone-600"
          }`}
        >
          {description}
        </p>
      )}

      {(showPrimaryCta || showSecondaryCta) && (
        <div className="mt-7 flex flex-wrap items-center gap-3.5">
          {showPrimaryCta && primaryCtaLabel && (
            <Link
              href={primaryCtaHref}
              className="inline-flex items-center gap-2 rounded bg-forest-700 px-6 py-3 text-sm font-medium text-stone-50 transition-colors hover:bg-forest-800"
            >
              <span>{primaryCtaLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
          {showSecondaryCta && secondaryCtaLabel && (
            <Link
              href={secondaryCtaHref}
              className={`inline-flex items-center rounded border px-6 py-3 text-sm font-medium transition-colors ${
                darkBg
                  ? "border-stone-200/60 bg-stone-900/40 text-stone-50 hover:bg-stone-900/70"
                  : "border-stone-300 bg-white text-stone-900 hover:bg-stone-100"
              }`}
            >
              {secondaryCtaLabel}
            </Link>
          )}
        </div>
      )}
    </div>
  );

  // Variant B & C: Full Background Image / Video
  if (variant === "full-bg-image" || variant === "full-bg-video") {
    return (
      <section
        className={`relative overflow-hidden border-b border-stone-200 ${heightPadClass}`}
        style={{ backgroundColor: "#1A1D1B", color: textColor }}
      >
        {variant === "full-bg-video" && backgroundVideoUrl ? (
          <>
            <video
              autoPlay
              muted
              loop
              playsInline
              poster={videoPosterUrl || undefined}
              className="absolute inset-0 hidden h-full w-full object-cover md:block"
            >
              <source src={backgroundVideoUrl} />
            </video>
            {mobileFallbackImageUrl && (
              <Image
                src={mobileFallbackImageUrl}
                alt={imageAlt}
                fill
                priority
                className="object-cover md:hidden"
              />
            )}
          </>
        ) : (
          backgroundImageUrl && (
            <Image
              src={backgroundImageUrl}
              alt={imageAlt}
              fill
              priority
              className="object-cover"
            />
          )
        )}

        <div
          className="absolute inset-0"
          style={{ backgroundColor: `rgba(17, 24, 20, ${overlayOpacity})` }}
          aria-hidden="true"
        />

        <div className={`relative z-10 mx-auto ${containerWidthClass} px-4 sm:px-6 lg:px-8`}>
          <div className="mx-auto max-w-3xl">{renderCopy(true)}</div>

          {leadForm?.enabled && (
            <div className="mt-8 flex justify-center">
              <HeroLeadForm
                config={leadForm}
                isPreview={isPreview}
                borderRadiusClass={radiusClass}
              />
            </div>
          )}

          {showSearchBar && (
            <div className="mt-8">
              <PropertySearch cities={cities} categories={categories} />
            </div>
          )}
        </div>
      </section>
    );
  }

  // Variant D: Background Image + Side Form
  if (variant === "bg-image-side-form") {
    const formOnLeft = leadForm?.position === "left";
    return (
      <section
        className={`relative overflow-hidden border-b border-stone-200 ${heightPadClass}`}
        style={{ backgroundColor: "#1A1D1B", color: textColor }}
      >
        {backgroundImageUrl && (
          <Image
            src={backgroundImageUrl}
            alt={imageAlt}
            fill
            priority
            className="object-cover"
          />
        )}
        <div
          className="absolute inset-0"
          style={{ backgroundColor: `rgba(17, 24, 20, ${overlayOpacity})` }}
          aria-hidden="true"
        />

        <div className={`relative z-10 mx-auto ${containerWidthClass} px-4 sm:px-6 lg:px-8`}>
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div
              className={`lg:col-span-7 ${
                formOnLeft ? "lg:order-2" : "lg:order-1"
              }`}
            >
              {renderCopy(true)}
            </div>
            <div
              className={`flex lg:col-span-5 ${
                formOnLeft ? "lg:order-1 lg:justify-start" : "lg:order-2 lg:justify-end"
              }`}
            >
              <HeroLeadForm
                config={{ ...leadForm, enabled: true }}
                isPreview={isPreview}
                borderRadiusClass={radiusClass}
              />
            </div>
          </div>

          {showSearchBar && (
            <div className="mt-8">
              <PropertySearch cities={cities} categories={categories} />
            </div>
          )}
        </div>
      </section>
    );
  }

  // Variant F: Minimal Hero
  if (variant === "minimal") {
    return (
      <section
        className={`border-b border-stone-200 ${heightPadClass}`}
        style={{ backgroundColor: bgColor, color: textColor }}
      >
        <div className={`mx-auto ${containerWidthClass} px-4 sm:px-6 lg:px-8`}>
          <div className="max-w-3xl">{renderCopy(false)}</div>
          {leadForm?.enabled && (
            <div className="mt-8">
              <HeroLeadForm
                config={leadForm}
                isPreview={isPreview}
                borderRadiusClass={radiusClass}
              />
            </div>
          )}
          {showSearchBar && (
            <div className="mt-8">
              <PropertySearch cities={cities} categories={categories} />
            </div>
          )}
        </div>
      </section>
    );
  }

  // Variant A ("split") and Variant E ("text-image-form")
  const imageOnLeft = style.imagePosition === "left";
  const showInlineForm = variant === "text-image-form" || leadForm?.enabled;

  return (
    <section
      className={`border-b border-stone-200 ${heightPadClass}`}
      style={{ backgroundColor: bgColor, color: textColor }}
    >
      <div className={`mx-auto ${containerWidthClass} px-4 sm:px-6 lg:px-8`}>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div
            className={`space-y-6 lg:col-span-6 ${
              imageOnLeft ? "lg:order-2" : "lg:order-1"
            }`}
          >
            {renderCopy(false)}
            {showInlineForm && leadForm?.position !== "bottom" && (
              <HeroLeadForm
                config={{ ...leadForm, enabled: true }}
                isPreview={isPreview}
                borderRadiusClass={radiusClass}
              />
            )}
          </div>

          <div
            className={`lg:col-span-6 ${
              imageOnLeft ? "lg:order-1" : "lg:order-2"
            }`}
          >
            <div
              className={`overflow-hidden border border-stone-200 bg-stone-100 ${radiusClass}`}
            >
              <Image
                src={imageUrl}
                alt={imageAlt}
                width={1400}
                height={933}
                priority
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </div>

        {showInlineForm && leadForm?.position === "bottom" && (
          <div className="mt-8">
            <HeroLeadForm
              config={{ ...leadForm, enabled: true }}
              isPreview={isPreview}
              borderRadiusClass={radiusClass}
            />
          </div>
        )}

        {showSearchBar && (
          <div className="mt-8 lg:mt-10">
            <PropertySearch cities={cities} categories={categories} />
          </div>
        )}
      </div>
    </section>
  );
}

