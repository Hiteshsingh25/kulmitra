import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { notificationProvider } from "../../config/notification-provider.js";
import { Enquiry } from "../../models/Enquiry.js";
import { Property } from "../../models/Property.js";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { optionalAuthenticateUser } from "../../middleware/authenticate-user.js";
import { publicEnquiryLimiter } from "../../middleware/rate-limit.js";
import { validateBody } from "../../middleware/validate-request.js";
import { recordAuditEvent } from "../../utils/audit.js";
import { AppError, sendList, sendSuccess } from "../../utils/errors.js";
import {
  escapeRegex,
  isValidObjectId,
  normalizeMobile,
  parsePagination,
  sanitizeText,
} from "../../utils/validators.js";

const createPropertyEnquirySchema = z.object({
  propertyId: z.string().trim().min(1, "Property reference is required."),
  customerName: z.string().trim().min(2, "Name is required.").max(120),
  mobile: z.string().trim().min(7, "Mobile number is required.").max(20),
  email: z
    .union([z.string().trim().email("Enter a valid email address."), z.literal("")])
    .optional(),
  message: z.string().trim().max(2000).optional(),
  contactIntent: z.enum(["callback", "contact"]).optional(),
  preferredTimeSlot: z
    .enum(["anytime", "morning", "afternoon", "evening"])
    .optional()
    .default("anytime"),
  preferredDate: z.string().trim().max(40).optional(),
  shareToken: z.string().trim().max(64).optional(),
});

const trackCallbackSchema = z.object({
  enquiryCode: z.string().trim().min(4, "Reference code is required.").max(40),
  mobile: z.string().trim().min(7, "Mobile number is required.").max(20),
});

const createContactRequestSchema = z.object({
  customerName: z.string().trim().min(2, "Name is required.").max(120),
  mobile: z.string().trim().min(7, "Mobile number is required.").max(20),
  email: z
    .union([z.string().trim().email("Enter a valid email address."), z.literal("")])
    .optional(),
  contactIntent: z.enum(["buying", "renting", "selling", "general"]).default("general"),
  propertyRequirement: z.string().trim().max(240).optional(),
  preferredLocation: z.string().trim().max(180).optional(),
  message: z.string().trim().max(2000).optional().default(""),
});

const adminStatusSchema = z.object({
  status: z.enum(["new", "contacted", "follow_up", "closed", "spam"]),
});

const adminNoteSchema = z.object({
  note: z.string().trim().min(2, "Note cannot be empty.").max(1000),
});

const adminCallbackUpdateSchema = z.object({
  callbackStatus: z.enum(["requested", "scheduled", "completed", "missed", "cancelled"]),
  scheduledCallbackAt: z.union([z.string().trim(), z.null()]).optional(),
  callbackStatusNote: z.string().trim().max(500).optional(),
});

async function generateEnquiryCode() {
  const random = crypto.randomInt(100000, 999999);
  return `KM-ENQ-${random}`;
}

export const publicEnquiryRouter = Router();

publicEnquiryRouter.post(
  "/",
  publicEnquiryLimiter,
  optionalAuthenticateUser,
  validateBody(createPropertyEnquirySchema),
  async (req, res, next) => {
    try {
      const body = req.validatedBody;
      const normalizedMobile = normalizeMobile(body.mobile);
      if (!normalizedMobile) {
        return next(
          new AppError(400, "INVALID_MOBILE", "Please enter a valid mobile number.")
        );
      }

      if (!isValidObjectId(body.propertyId)) {
        return next(new AppError(400, "INVALID_PROPERTY_ID", "Invalid property ID."));
      }

      const propertyQuery = body.shareToken
        ? {
            _id: body.propertyId,
            shareToken: body.shareToken,
            shareEnabled: true,
            status: { $nin: ["rejected", "inactive"] },
            deletedAt: null,
          }
        : {
            _id: body.propertyId,
            status: "published",
            deletedAt: null,
          };

      const property = await Property.findOne(propertyQuery).lean();

      if (!property) {
        return next(
          new AppError(
            404,
            "PROPERTY_NOT_FOUND",
            "Property is no longer available for enquiry."
          )
        );
      }

      const contactIntent = body.contactIntent || "callback";
      const enquiryCode = await generateEnquiryCode();
      const created = await Enquiry.create({
        enquiryCode,
        enquiryType: "property",
        contactIntent,
        propertyId: property._id,
        userId: req.user?._id || null,
        propertySnapshot: {
          title: property.title,
          slug: property.slug,
          purpose: property.purpose,
          source: property.source,
          city: property.locationSnapshot?.city || "",
          locality: property.locationSnapshot?.locality || "",
        },
        customerName: sanitizeText(body.customerName),
        mobile: normalizedMobile,
        email: body.email ? body.email.toLowerCase() : undefined,
        message: sanitizeText(body.message || ""),
        preferredTimeSlot: body.preferredTimeSlot || "anytime",
        preferredDate: body.preferredDate
          ? sanitizeText(body.preferredDate)
          : undefined,
        callbackStatus: "requested",
        status: "new",
      });

      // Notify KulMitra team without failing enquiry persistence on provider issues
      try {
        await notificationProvider.notifyNewEnquiry({
          enquiryCode: created.enquiryCode,
          enquiryType: "property",
          propertyTitle: property.title,
        });
      } catch {
        // Core enquiry is saved regardless
      }

      return sendSuccess(
        res,
        {
          enquiryCode: created.enquiryCode,
          status: created.status,
          callbackStatus: created.callbackStatus,
          preferredTimeSlot: created.preferredTimeSlot,
          preferredDate: created.preferredDate || null,
          createdAt: created.createdAt,
        },
        contactIntent === "callback"
          ? `Callback requested (Ref: ${created.enquiryCode}). Track status anytime using your reference code.`
          : `Enquiry submitted (Ref: ${created.enquiryCode}). Our KulMitra team will contact you shortly.`,
        201
      );
    } catch (err) {
      return next(err);
    }
  }
);

publicEnquiryRouter.post(
  "/track",
  publicEnquiryLimiter,
  validateBody(trackCallbackSchema),
  async (req, res, next) => {
    try {
      const { enquiryCode, mobile } = req.validatedBody;
      const normalizedMobile = normalizeMobile(mobile);
      if (!normalizedMobile) {
        return next(
          new AppError(400, "INVALID_MOBILE", "Please enter a valid mobile number.")
        );
      }

      const enquiry = await Enquiry.findOne({
        enquiryCode: enquiryCode.toUpperCase(),
        mobile: normalizedMobile,
      }).lean();

      if (!enquiry) {
        return next(
          new AppError(
            404,
            "CALLBACK_NOT_FOUND",
            "No callback or enquiry matched that reference code and mobile number."
          )
        );
      }

      return sendSuccess(res, {
        enquiry: {
          enquiryCode: enquiry.enquiryCode,
          enquiryType: enquiry.enquiryType,
          contactIntent: enquiry.contactIntent,
          status: enquiry.status,
          callbackStatus: enquiry.callbackStatus || "requested",
          preferredTimeSlot: enquiry.preferredTimeSlot || "anytime",
          preferredDate: enquiry.preferredDate || null,
          scheduledCallbackAt: enquiry.scheduledCallbackAt || null,
          callbackStatusNote: enquiry.callbackStatusNote || "",
          propertySnapshot: enquiry.propertySnapshot || null,
          createdAt: enquiry.createdAt,
          updatedAt: enquiry.updatedAt,
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

export const publicContactRouter = Router();

publicContactRouter.post(
  "/",
  publicEnquiryLimiter,
  validateBody(createContactRequestSchema),
  async (req, res, next) => {
    try {
      const body = req.validatedBody;
      const normalizedMobile = normalizeMobile(body.mobile);
      if (!normalizedMobile) {
        return next(
          new AppError(400, "INVALID_MOBILE", "Please enter a valid mobile number.")
        );
      }

      const details = [
        body.propertyRequirement
          ? `Requirement: ${sanitizeText(body.propertyRequirement)}`
          : "",
        body.preferredLocation
          ? `Location: ${sanitizeText(body.preferredLocation)}`
          : "",
        body.message ? sanitizeText(body.message) : "",
      ]
        .filter(Boolean)
        .join("\n");

      const enquiryCode = await generateEnquiryCode();
      const created = await Enquiry.create({
        enquiryCode,
        enquiryType: "contact",
        contactIntent: body.contactIntent,
        propertyId: null,
        customerName: sanitizeText(body.customerName),
        mobile: normalizedMobile,
        email: body.email ? body.email.toLowerCase() : undefined,
        message: details,
        status: "new",
      });

      try {
        await notificationProvider.notifyNewEnquiry({
          enquiryCode: created.enquiryCode,
          enquiryType: "contact",
        });
      } catch {
        // Core enquiry is saved regardless
      }

      return sendSuccess(
        res,
        {
          enquiryCode: created.enquiryCode,
          status: created.status,
          createdAt: created.createdAt,
        },
        `Thank you for reaching out (Ref: ${created.enquiryCode}). The KulMitra team will follow up with you.`,
        201
      );
    } catch (err) {
      return next(err);
    }
  }
);

export const adminEnquiryRouter = Router();
adminEnquiryRouter.use(authenticateSuperAdmin);

adminEnquiryRouter.get("/", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const filter = {};

    if (
      req.query.status &&
      ["new", "contacted", "follow_up", "closed", "spam"].includes(
        String(req.query.status)
      )
    ) {
      filter.status = String(req.query.status);
    }
    if (
      req.query.enquiryType &&
      ["property", "contact"].includes(String(req.query.enquiryType))
    ) {
      filter.enquiryType = String(req.query.enquiryType);
    }
    if (
      req.query.purpose &&
      ["sell", "rent"].includes(String(req.query.purpose))
    ) {
      filter["propertySnapshot.purpose"] = String(req.query.purpose);
    }
    if (
      req.query.source &&
      ["kulmitr", "user"].includes(String(req.query.source))
    ) {
      filter["propertySnapshot.source"] = String(req.query.source);
    }
    if (
      req.query.contactIntent &&
      ["callback", "contact", "buying", "renting", "selling", "general"].includes(
        String(req.query.contactIntent)
      )
    ) {
      filter.contactIntent = String(req.query.contactIntent);
    }
    if (
      req.query.callbackStatus &&
      ["requested", "scheduled", "completed", "missed", "cancelled"].includes(
        String(req.query.callbackStatus)
      )
    ) {
      filter.callbackStatus = String(req.query.callbackStatus);
    }
    if (req.query.q && String(req.query.q).trim()) {
      const regex = new RegExp(escapeRegex(String(req.query.q).trim()), "i");
      filter.$or = [
        { enquiryCode: regex },
        { customerName: regex },
        { mobile: regex },
        { email: regex },
        { "propertySnapshot.title": regex },
      ];
    }

    const [items, total] = await Promise.all([
      Enquiry.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Enquiry.countDocuments(filter),
    ]);

    return sendList(res, items, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    return next(err);
  }
});

adminEnquiryRouter.get("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new AppError(400, "INVALID_ID", "Invalid enquiry ID."));
    }
    const enquiry = await Enquiry.findById(req.params.id)
      .populate("propertyId", "title slug purpose source status locationSnapshot")
      .lean();
    if (!enquiry) {
      return next(new AppError(404, "NOT_FOUND", "Enquiry not found."));
    }
    return sendSuccess(res, { enquiry });
  } catch (err) {
    return next(err);
  }
});

adminEnquiryRouter.patch(
  "/:id/status",
  validateBody(adminStatusSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid enquiry ID."));
      }
      const enquiry = await Enquiry.findById(req.params.id);
      if (!enquiry) {
        return next(new AppError(404, "NOT_FOUND", "Enquiry not found."));
      }
      const beforeStatus = enquiry.status;
      enquiry.status = req.validatedBody.status;
      await enquiry.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "ENQUIRY_STATUS_UPDATED",
        entityType: "enquiry",
        entityId: enquiry._id,
        requestId: req.requestId,
        beforeSummary: { status: beforeStatus },
        afterSummary: { status: enquiry.status },
      });

      return sendSuccess(res, { enquiry }, "Enquiry status updated.");
    } catch (err) {
      return next(err);
    }
  }
);

adminEnquiryRouter.post(
  "/:id/notes",
  validateBody(adminNoteSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid enquiry ID."));
      }
      const enquiry = await Enquiry.findById(req.params.id);
      if (!enquiry) {
        return next(new AppError(404, "NOT_FOUND", "Enquiry not found."));
      }
      const noteText = sanitizeText(req.validatedBody.note);
      enquiry.internalNotes.push({
        note: noteText,
        createdByAdminId: req.superAdmin._id,
        createdAt: new Date(),
      });
      await enquiry.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "ENQUIRY_NOTE_ADDED",
        entityType: "enquiry",
        entityId: enquiry._id,
        requestId: req.requestId,
      });

      return sendSuccess(res, { enquiry }, "Internal note added.", 201);
    } catch (err) {
      return next(err);
    }
  }
);

adminEnquiryRouter.patch(
  "/:id/callback",
  validateBody(adminCallbackUpdateSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid enquiry ID."));
      }
      const enquiry = await Enquiry.findById(req.params.id);
      if (!enquiry) {
        return next(new AppError(404, "NOT_FOUND", "Enquiry not found."));
      }

      const beforeCallbackStatus = enquiry.callbackStatus;
      enquiry.callbackStatus = req.validatedBody.callbackStatus;

      if (req.validatedBody.scheduledCallbackAt !== undefined) {
        if (
          req.validatedBody.scheduledCallbackAt === null ||
          req.validatedBody.scheduledCallbackAt === ""
        ) {
          enquiry.scheduledCallbackAt = null;
        } else {
          const parsed = new Date(req.validatedBody.scheduledCallbackAt);
          if (Number.isNaN(parsed.getTime())) {
            return next(
              new AppError(400, "INVALID_DATE", "Invalid scheduled callback date/time.")
            );
          }
          enquiry.scheduledCallbackAt = parsed;
        }
      }

      if (req.validatedBody.callbackStatusNote !== undefined) {
        enquiry.callbackStatusNote = sanitizeText(
          req.validatedBody.callbackStatusNote
        );
      }

      // Sync overall enquiry status when callback progresses
      if (
        enquiry.callbackStatus === "completed" &&
        enquiry.status === "new"
      ) {
        enquiry.status = "contacted";
      }

      await enquiry.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "ENQUIRY_CALLBACK_UPDATED",
        entityType: "enquiry",
        entityId: enquiry._id,
        requestId: req.requestId,
        beforeSummary: { callbackStatus: beforeCallbackStatus },
        afterSummary: { callbackStatus: enquiry.callbackStatus },
      });

      return sendSuccess(res, { enquiry }, "Callback status updated.");
    } catch (err) {
      return next(err);
    }
  }
);
