import mongoose from "mongoose";

const siteContentSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      enum: ["hero", "about", "services", "contact", "footer", "seo", "banner"],
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    updatedByAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SuperAdmin",
      default: null,
    },
  },
  { timestamps: true }
);

export const SiteContent =
  mongoose.models.SiteContent ||
  mongoose.model("SiteContent", siteContentSchema);
