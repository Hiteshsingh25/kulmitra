import { z } from "zod";
import { AppError } from "../../utils/errors.js";
import { sanitizeText } from "../../utils/validators.js";

const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) =>
      v === "" ||
      v.startsWith("/") ||
      v.startsWith("https://") ||
      v.startsWith("http://"),
    "URL must be a relative path or http(s) URL."
  );

const safeColorSchema = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || /^#[0-9a-fA-F]{3,8}$/.test(v),
    "Color must be a valid hex code (e.g. #233D32)."
  );

export const HERO_VARIANTS = [
  "split",
  "full-bg-image",
  "full-bg-video",
  "bg-image-side-form",
  "text-image-form",
  "minimal",
];

const sectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.enum([
    "hero",
    "property-search",
    "discovery-shortcuts",
    "property-categories",
    "featured-properties",
    "latest-properties",
    "why-kulmitr",
    "how-it-works",
    "services-showcase",
    "promo-banner",
    "statistics",
    "contact-cta",
    "page-header",
    "catalog-grid",
    "about-story",
    "about-principles",
    "contact-section",
  ]),
  label: z.string().trim().min(1).max(100),
  enabled: z.boolean(),
  order: z.number().int().min(0).max(200),
  variant: z.string().trim().min(1).max(60),
  spacing: z.enum(["compact", "normal", "spacious"]).default("normal"),
  alignment: z.enum(["left", "center", "right"]).default("left"),
  style: z
    .object({
      backgroundColor: safeColorSchema.optional(),
      textColor: safeColorSchema.optional(),
      backgroundImageUrl: safeUrlSchema.optional(),
      overlayOpacity: z.number().min(0).max(0.9).optional(),
      borderRadius: z.enum(["none", "sm", "md", "lg"]).optional(),
      heroHeight: z.enum(["compact", "standard", "tall"]).optional(),
      contentWidth: z.enum(["narrow", "standard", "wide"]).optional(),
      imagePosition: z.enum(["left", "right"]).optional(),
      headingSize: z.enum(["md", "lg", "xl"]).optional(),
      bodySize: z.enum(["sm", "md", "lg"]).optional(),
    })
    .optional()
    .default({}),
  content: z.record(z.unknown()).default({}),
});

export const updatePageDraftSchema = z.object({
  sections: z.array(sectionSchema).min(1).max(30),
  seo: z
    .object({
      title: z.string().trim().max(140).optional(),
      description: z.string().trim().max(320).optional(),
      ogImageUrl: safeUrlSchema.optional(),
      canonicalUrl: safeUrlSchema.optional(),
    })
    .optional(),
});

export const restoreRevisionSchema = z.object({
  version: z.number().int().min(1),
  publishImmediately: z.boolean().optional().default(false),
});

const navItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(60),
  href: safeUrlSchema,
  order: z.number().int().min(0).max(100),
  enabled: z.boolean(),
});

export const updateWebsiteSettingsSchema = z.object({
  branding: z
    .object({
      websiteName: z.string().trim().min(1).max(80),
      tagline: z.string().trim().max(80).optional().default(""),
      logoUrl: safeUrlSchema.optional().default(""),
      faviconUrl: safeUrlSchema.optional().default(""),
      primaryColor: safeColorSchema,
      secondaryColor: safeColorSchema,
      accentColor: safeColorSchema,
      headingFont: z.enum(["cormorant", "jakarta", "serif", "sans"]),
      bodyFont: z.enum(["jakarta", "cormorant", "sans"]),
    })
    .optional(),
  header: z
    .object({
      showLogo: z.boolean(),
      sticky: z.boolean(),
      backgroundColor: safeColorSchema,
      textColor: safeColorSchema,
      showCta: z.boolean(),
      ctaLabel: z.string().trim().max(50),
      ctaHref: safeUrlSchema,
      navItems: z.array(navItemSchema).max(12),
    })
    .optional(),
  footer: z
    .object({
      showLogo: z.boolean(),
      description: z.string().trim().max(500),
      copyrightText: z.string().trim().max(160),
      backgroundColor: safeColorSchema,
      textColor: safeColorSchema,
      quickLinks: z.array(navItemSchema).max(12),
      exploreLinks: z.array(navItemSchema).max(12),
    })
    .optional(),
  contact: z
    .object({
      businessName: z.string().trim().max(120),
      primaryPhone: z.string().trim().max(40),
      alternatePhone: z.string().trim().max(40).optional().default(""),
      whatsappNumber: z.string().trim().max(40).optional().default(""),
      email: z.string().trim().max(180),
      officeAddress: z.string().trim().max(300),
      city: z.string().trim().max(100).optional().default(""),
      state: z.string().trim().max(100).optional().default(""),
      googleMapsUrl: safeUrlSchema.optional().default(""),
      businessHours: z.string().trim().max(160).optional().default(""),
      socialLinks: z
        .object({
          facebook: safeUrlSchema.optional().default(""),
          instagram: safeUrlSchema.optional().default(""),
          linkedin: safeUrlSchema.optional().default(""),
          youtube: safeUrlSchema.optional().default(""),
          x: safeUrlSchema.optional().default(""),
        })
        .optional(),
    })
    .optional(),
  seoDefaults: z
    .object({
      defaultTitle: z.string().trim().max(140),
      defaultDescription: z.string().trim().max(320),
      ogImageUrl: safeUrlSchema.optional().default(""),
      canonicalBaseUrl: safeUrlSchema.optional().default(""),
    })
    .optional(),
  mediaLimits: z
    .object({
      imageMaxSizeMb: z.number().min(1).max(20),
      imageMinWidthPx: z.number().min(0).max(4000),
      imageAllowedFormats: z.array(z.string().trim()).min(1),
      videoMaxSizeMb: z.number().min(1).max(100),
      videoMaxDurationSec: z.number().min(5).max(120),
      videoAllowedFormats: z.array(z.string().trim()).min(1),
    })
    .optional(),
});

export function sanitizeDeepContent(value, keyHint = "") {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (
      (keyHint.toLowerCase().includes("url") ||
        keyHint.toLowerCase().includes("href")) &&
      trimmed !== ""
    ) {
      if (
        !trimmed.startsWith("/") &&
        !trimmed.startsWith("https://") &&
        !trimmed.startsWith("http://")
      ) {
        throw new AppError(
          400,
          "INVALID_URL",
          `Invalid URL provided for "${keyHint}".`
        );
      }
      return trimmed;
    }
    return sanitizeText(trimmed);
  }
  if (typeof value === "number" || typeof value === "boolean" || value === null) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeDeepContent(item, keyHint));
  }
  if (value && typeof value === "object") {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      clean[k] = sanitizeDeepContent(v, k);
    }
    return clean;
  }
  return value;
}
