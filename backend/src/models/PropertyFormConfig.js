import mongoose from "mongoose";

const fieldRuleSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      enum: [
        "title",
        "description",
        "salePrice",
        "monthlyRent",
        "securityDeposit",
        "availableFrom",
        "areaValue",
        "areaUnit",
        "bedrooms",
        "bathrooms",
        "furnishing",
        "amenities",
        "addressLine",
        "showAddressPublicly",
      ],
    },
    label: { type: String, required: true, trim: true, maxlength: 100 },
    placeholder: { type: String, trim: true, maxlength: 200, default: "" },
    enabled: { type: Boolean, default: true },
    required: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    minValue: { type: Number, default: undefined },
    maxValue: { type: Number, default: undefined },
    options: { type: [String], default: undefined },
  },
  { _id: false }
);

const imageRuleSchema = new mongoose.Schema(
  {
    minImages: { type: Number, min: 0, max: 10, default: 0 },
    maxImages: { type: Number, min: 1, max: 20, default: 10 },
    allowedFormats: {
      type: [String],
      default: ["image/jpeg", "image/png", "image/webp"],
    },
    maxFileSizeMb: { type: Number, min: 1, max: 20, default: 5 },
    recommendedDimensions: {
      type: String,
      default: "1600 x 1000 px (16:10 or 16:9)",
      maxlength: 100,
    },
  },
  { _id: false }
);

const propertyFormConfigSchema = new mongoose.Schema(
  {
    purpose: {
      type: String,
      enum: ["sell", "rent"],
      required: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    fields: {
      type: [fieldRuleSchema],
      default: [],
    },
    imageRules: {
      type: imageRuleSchema,
      default: () => ({}),
    },
    updatedByAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SuperAdmin",
      default: null,
    },
  },
  { timestamps: true }
);

propertyFormConfigSchema.index({ purpose: 1, categoryId: 1 }, { unique: true });

export const PropertyFormConfig =
  mongoose.models.PropertyFormConfig ||
  mongoose.model("PropertyFormConfig", propertyFormConfigSchema);

