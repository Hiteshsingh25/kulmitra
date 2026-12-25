import mongoose from "mongoose";

const chatThreadSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      index: true,
    },
    propertySnapshot: {
      title: { type: String, required: true, trim: true },
      slug: { type: String, required: true, trim: true },
      purpose: { type: String, enum: ["sell", "rent"], required: true },
      source: { type: String, enum: ["kulmitr", "user"], required: true },
      city: { type: String, default: "" },
      locality: { type: String, default: "" },
    },
    initiatorUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    ownerType: {
      type: String,
      enum: ["user", "kulmitr"],
      required: true,
      index: true,
    },
    ownerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "closed"],
      default: "active",
      index: true,
    },
    lastMessageText: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    lastMessageBy: {
      type: String,
      enum: ["initiator", "owner", "admin", null],
      default: null,
    },
    initiatorUnreadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    ownerUnreadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    adminUnreadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

chatThreadSchema.index({ propertyId: 1, initiatorUserId: 1 }, { unique: true });
chatThreadSchema.index({ initiatorUserId: 1, lastMessageAt: -1 });
chatThreadSchema.index({ ownerUserId: 1, lastMessageAt: -1 });

export const ChatThread =
  mongoose.models.ChatThread || mongoose.model("ChatThread", chatThreadSchema);
