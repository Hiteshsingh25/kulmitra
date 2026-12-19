import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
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
      maxlength: 400,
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
      default: "Building2",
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
    supportsBedrooms: {
      type: Boolean,
      default: true,
    },
    supportsBathrooms: {
      type: Boolean,
      default: true,
    },
    supportsFurnishing: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

categorySchema.index({ isActive: 1, sortOrder: 1 });

export const Category =
  mongoose.models.Category || mongoose.model("Category", categorySchema);
