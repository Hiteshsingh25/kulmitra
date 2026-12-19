import mongoose from "mongoose";

const mediaAssetSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },
    storageKey: {
      type: String,
      required: true,
      unique: true,
    },
    originalFilename: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ["image", "video"],
      required: true,
      index: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    width: {
      type: Number,
      default: undefined,
    },
    height: {
      type: Number,
      default: undefined,
    },
    duration: {
      type: Number,
      default: undefined,
    },
    altText: {
      type: String,
      trim: true,
      maxlength: 240,
      default: "",
    },
    uploadedByAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SuperAdmin",
      required: true,
    },
  },
  { timestamps: true }
);

mediaAssetSchema.index({ createdAt: -1 });
mediaAssetSchema.index({ originalFilename: "text", altText: "text" });

export const MediaAsset =
  mongoose.models.MediaAsset || mongoose.model("MediaAsset", mediaAssetSchema);

