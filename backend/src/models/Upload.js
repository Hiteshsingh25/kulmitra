import mongoose from "mongoose";

const uploadSchema = new mongoose.Schema(
  {
    uploadedByType: {
      type: String,
      enum: ["user", "admin"],
      required: true,
    },
    uploadedById: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    storageKey: {
      type: String,
      required: true,
      unique: true,
    },
    url: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ["image", "video"],
      default: "image",
    },
    mimeType: {
      type: String,
      required: true,
    },
    sizeBytes: {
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
    attachedToPropertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      default: null,
      index: true,
    },
  },
  { timestamps: true }
);

export const Upload =
  mongoose.models.Upload || mongoose.model("Upload", uploadSchema);
