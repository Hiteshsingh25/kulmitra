import mongoose from "mongoose";

const internalNoteSchema = new mongoose.Schema(
  {
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    createdByAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SuperAdmin",
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const enquirySchema = new mongoose.Schema(
  {
    enquiryCode: {
      type: String,
      required: true,
      unique: true,
    },
    enquiryType: {
      type: String,
      enum: ["property", "contact"],
      default: "property",
      index: true,
    },
    contactIntent: {
      type: String,
      enum: ["callback", "contact", "buying", "renting", "selling", "general"],
      default: "contact",
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      default: null,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    propertySnapshot: {
      title: { type: String, default: undefined },
      slug: { type: String, default: undefined },
      purpose: { type: String, default: undefined },
      source: { type: String, default: undefined },
      city: { type: String, default: undefined },
      locality: { type: String, default: undefined },
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    mobile: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 180,
      default: undefined,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    preferredTimeSlot: {
      type: String,
      enum: ["anytime", "morning", "afternoon", "evening"],
      default: "anytime",
    },
    preferredDate: {
      type: String,
      trim: true,
      maxlength: 40,
      default: undefined,
    },
    callbackStatus: {
      type: String,
      enum: ["requested", "scheduled", "completed", "missed", "cancelled"],
      default: "requested",
      index: true,
    },
    scheduledCallbackAt: {
      type: Date,
      default: null,
    },
    callbackStatusNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    status: {
      type: String,
      enum: ["new", "contacted", "follow_up", "closed", "spam"],
      default: "new",
      index: true,
    },
    internalNotes: {
      type: [internalNoteSchema],
      default: [],
    },
  },
  { timestamps: true }
);

enquirySchema.index({ createdAt: -1, status: 1 });

export const Enquiry =
  mongoose.models.Enquiry || mongoose.model("Enquiry", enquirySchema);
