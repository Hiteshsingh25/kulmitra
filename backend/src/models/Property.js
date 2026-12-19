import mongoose from "mongoose";

const propertyImageSchema = new mongoose.Schema(
  {
    uploadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Upload",
      required: false,
    },
    url: {
      type: String,
      required: true,
    },
    storageKey: {
      type: String,
      required: true,
    },
    alt: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 160,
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
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 4000,
    },
    purpose: {
      type: String,
      enum: ["sell", "rent"],
      required: true,
      index: true,
    },
    source: {
      type: String,
      enum: ["kulmitr", "user"],
      required: true,
      immutable: true,
      index: true,
    },
    ownerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: undefined,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    propertyTypeLabel: {
      type: String,
      trim: true,
      required: true,
    },
    salePrice: {
      type: Number,
      min: 1,
      default: undefined,
    },
    monthlyRent: {
      type: Number,
      min: 1,
      default: undefined,
    },
    securityDeposit: {
      type: Number,
      min: 0,
      default: undefined,
    },
    availableFrom: {
      type: String,
      trim: true,
      maxlength: 40,
      default: undefined,
    },
    country: {
      type: String,
      default: "India",
      trim: true,
    },
    stateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "State",
      required: true,
      index: true,
    },
    cityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "City",
      required: true,
      index: true,
    },
    localityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Locality",
      required: true,
      index: true,
    },
    addressLine: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    showAddressPublicly: {
      type: Boolean,
      default: false,
    },
    locationSnapshot: {
      city: { type: String, required: true, trim: true },
      locality: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
    },
    areaValue: {
      type: Number,
      required: true,
      min: 1,
    },
    areaUnit: {
      type: String,
      enum: ["sqft", "sqyd", "acre"],
      required: true,
    },
    bedrooms: {
      type: Number,
      min: 0,
      max: 50,
      default: undefined,
    },
    bathrooms: {
      type: Number,
      min: 0,
      max: 50,
      default: undefined,
    },
    furnishing: {
      type: String,
      enum: ["furnished", "semi-furnished", "unfurnished"],
      default: undefined,
    },
    amenities: {
      type: [String],
      default: [],
    },
    images: {
      type: [propertyImageSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ["pending", "published", "rejected", "inactive", "sold", "rented"],
      default: "pending",
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 600,
      default: undefined,
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    featuredOrder: {
      type: Number,
      default: 0,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

propertySchema.pre("validate", function (next) {
  if (this.purpose === "sell") {
    if (typeof this.salePrice !== "number" || this.salePrice <= 0) {
      return next(new Error("salePrice is required for sell properties."));
    }
    this.monthlyRent = undefined;
  } else if (this.purpose === "rent") {
    if (typeof this.monthlyRent !== "number" || this.monthlyRent <= 0) {
      return next(new Error("monthlyRent is required for rent properties."));
    }
    this.salePrice = undefined;
  }

  if (this.source === "user" && !this.ownerUserId) {
    return next(new Error("ownerUserId is required for user-submitted properties."));
  }
  if (this.source === "kulmitr" && this.ownerUserId) {
    return next(new Error("ownerUserId must be absent for kulmitr inventory."));
  }
  return next();
});

propertySchema.index({ status: 1, purpose: 1, deletedAt: 1, createdAt: -1 });
propertySchema.index({ status: 1, purpose: 1, deletedAt: 1, salePrice: 1 });
propertySchema.index({ status: 1, purpose: 1, deletedAt: 1, monthlyRent: 1 });
propertySchema.index({ source: 1, status: 1, deletedAt: 1 });
propertySchema.index({ ownerUserId: 1, deletedAt: 1, createdAt: -1 });
propertySchema.index({ cityId: 1, localityId: 1, categoryId: 1, status: 1, purpose: 1 });
propertySchema.index({ featured: 1, featuredOrder: 1, status: 1, deletedAt: 1 });
propertySchema.index({
  title: "text",
  description: "text",
  "locationSnapshot.city": "text",
  "locationSnapshot.locality": "text",
  propertyTypeLabel: "text",
});

export const Property =
  mongoose.models.Property || mongoose.model("Property", propertySchema);
