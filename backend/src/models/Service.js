import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 600,
      default: "",
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    icon: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "Compass",
    },
    ctaLabel: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "Learn More",
    },
    ctaHref: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "/contact",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

serviceSchema.index({ isActive: 1, sortOrder: 1 });

export const Service =
  mongoose.models.Service || mongoose.model("Service", serviceSchema);

