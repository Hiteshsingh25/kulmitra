import mongoose from "mongoose";

const sectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: [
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
      ],
    },
    label: { type: String, required: true, trim: true, maxlength: 100 },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    variant: { type: String, default: "default", trim: true },
    spacing: {
      type: String,
      enum: ["compact", "normal", "spacious"],
      default: "normal",
    },
    alignment: {
      type: String,
      enum: ["left", "center", "right"],
      default: "left",
    },
    style: {
      backgroundColor: { type: String, default: "" },
      textColor: { type: String, default: "" },
      backgroundImageUrl: { type: String, default: "" },
      overlayOpacity: { type: Number, min: 0, max: 0.9, default: 0.45 },
      borderRadius: { type: String, default: "md" },
      heroHeight: { type: String, default: "standard" },
      contentWidth: { type: String, default: "standard" },
      imagePosition: { type: String, default: "right" },
      headingSize: { type: String, default: "lg" },
      bodySize: { type: String, default: "md" },
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { _id: false }
);

const pageSeoSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, maxlength: 140, default: "" },
    description: { type: String, trim: true, maxlength: 320, default: "" },
    ogImageUrl: { type: String, trim: true, maxlength: 500, default: "" },
    canonicalUrl: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { _id: false }
);

const pageConfigPayloadSchema = new mongoose.Schema(
  {
    sections: { type: [sectionSchema], default: [] },
    seo: { type: pageSeoSchema, default: () => ({}) },
  },
  { _id: false }
);

const revisionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    config: { type: pageConfigPayloadSchema, required: true },
    publishedAt: { type: Date, required: true },
    publishedByAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SuperAdmin",
      default: null,
    },
  },
  { _id: false }
);

const websitePageSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      enum: ["home", "buy", "rent", "services", "about", "contact"],
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    draftConfig: {
      type: pageConfigPayloadSchema,
      required: true,
    },
    publishedConfig: {
      type: pageConfigPayloadSchema,
      required: true,
    },
    revisions: {
      type: [revisionSchema],
      default: [],
    },
    version: {
      type: Number,
      default: 1,
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
    updatedByAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SuperAdmin",
      default: null,
    },
  },
  { timestamps: true }
);

export const WebsitePage =
  mongoose.models.WebsitePage ||
  mongoose.model("WebsitePage", websitePageSchema);

