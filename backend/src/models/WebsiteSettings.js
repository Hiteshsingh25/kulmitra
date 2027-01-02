import mongoose from "mongoose";

const navItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true, maxlength: 60 },
    href: { type: String, required: true, trim: true, maxlength: 200 },
    order: { type: Number, default: 0 },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const websiteSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: "MAIN_WEBSITE_SETTINGS",
      unique: true,
      immutable: true,
    },
    branding: {
      websiteName: { type: String, default: "KulMitra", trim: true, maxlength: 80 },
      tagline: { type: String, default: "Real Estate", trim: true, maxlength: 80 },
      logoUrl: { type: String, default: "", trim: true, maxlength: 500 },
      faviconUrl: { type: String, default: "", trim: true, maxlength: 500 },
      primaryColor: { type: String, default: "#233D32" },
      secondaryColor: { type: String, default: "#FAF8F5" },
      accentColor: { type: String, default: "#9A5B3C" },
      headingFont: {
        type: String,
        enum: ["cormorant", "jakarta", "serif", "sans"],
        default: "cormorant",
      },
      bodyFont: {
        type: String,
        enum: ["jakarta", "cormorant", "sans"],
        default: "jakarta",
      },
    },
    header: {
      showLogo: { type: Boolean, default: true },
      sticky: { type: Boolean, default: true },
      backgroundColor: { type: String, default: "#FAF8F5" },
      textColor: { type: String, default: "#1A1D1B" },
      showCta: { type: Boolean, default: true },
      ctaLabel: { type: String, default: "List Your Property", maxlength: 50 },
      ctaHref: { type: String, default: "/dashboard/properties/new", maxlength: 200 },
      navItems: { type: [navItemSchema], default: [] },
    },
    footer: {
      showLogo: { type: Boolean, default: true },
      description: {
        type: String,
        default:
          "KulMitra is a real-estate brokerage and property marketplace connecting buyers and renters with KulMitra-managed inventory and registered owner listings.",
        maxlength: 500,
      },
      copyrightText: {
        type: String,
        default: "KulMitra Real Estate. All rights reserved.",
        maxlength: 160,
      },
      backgroundColor: { type: String, default: "#1A1D1B" },
      textColor: { type: String, default: "#D2CBC0" },
      quickLinks: { type: [navItemSchema], default: [] },
      exploreLinks: { type: [navItemSchema], default: [] },
    },
    contact: {
      businessName: { type: String, default: "KulMitra Real Estate", maxlength: 120 },
      primaryPhone: { type: String, default: "+91 95096 65234", maxlength: 40 },
      alternatePhone: { type: String, default: "", maxlength: 40 },
      whatsappNumber: { type: String, default: "", maxlength: 40 },
      email: { type: String, default: "admin@kulmitra.com", maxlength: 180 },
      officeAddress: {
        type: String,
        default: "Jaipur, Rajasthan",
        maxlength: 300,
      },
      city: { type: String, default: "Jaipur", maxlength: 100 },
      state: { type: String, default: "Rajasthan", maxlength: 100 },
      googleMapsUrl: { type: String, default: "", maxlength: 500 },
      businessHours: { type: String, default: "", maxlength: 160 },
      socialLinks: {
        facebook: { type: String, default: "", maxlength: 300 },
        instagram: { type: String, default: "", maxlength: 300 },
        linkedin: { type: String, default: "", maxlength: 300 },
        youtube: { type: String, default: "", maxlength: 300 },
        x: { type: String, default: "", maxlength: 300 },
      },
    },
    seoDefaults: {
      defaultTitle: {
        type: String,
        default: "KulMitra | Real Estate Brokerage & Property Discovery",
        maxlength: 140,
      },
      defaultDescription: {
        type: String,
        default:
          "Discover residential plots, villas, flats, and independent houses for buying and renting on KulMitra.",
        maxlength: 320,
      },
      ogImageUrl: { type: String, default: "", maxlength: 500 },
      canonicalBaseUrl: { type: String, default: "", maxlength: 300 },
    },
    mediaLimits: {
      imageMaxSizeMb: { type: Number, min: 1, max: 20, default: 5 },
      imageMinWidthPx: { type: Number, min: 0, max: 4000, default: 800 },
      imageAllowedFormats: {
        type: [String],
        default: ["image/jpeg", "image/png", "image/webp"],
      },
      videoMaxSizeMb: { type: Number, min: 1, max: 100, default: 30 },
      videoMaxDurationSec: { type: Number, min: 5, max: 120, default: 30 },
      videoAllowedFormats: {
        type: [String],
        default: ["video/mp4", "video/webm"],
      },
    },
    updatedByAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SuperAdmin",
      default: null,
    },
  },
  { timestamps: true }
);

export const WebsiteSettings =
  mongoose.models.WebsiteSettings ||
  mongoose.model("WebsiteSettings", websiteSettingsSchema);

