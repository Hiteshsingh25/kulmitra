import { Router } from "express";
import { z } from "zod";
import { Service } from "../../models/Service.js";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { validateBody } from "../../middleware/validate-request.js";
import { recordAuditEvent } from "../../utils/audit.js";
import { AppError, sendSuccess } from "../../utils/errors.js";
import { isValidObjectId, sanitizeText, slugify } from "../../utils/validators.js";

const safeUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) =>
      v === "" ||
      v.startsWith("/") ||
      v.startsWith("https://") ||
      v.startsWith("http://"),
    "Invalid URL."
  );

const serviceCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(600).optional().default(""),
  imageUrl: safeUrl.optional().default(""),
  icon: z.string().trim().max(60).optional().default("Compass"),
  ctaLabel: z.string().trim().max(60).optional().default("Learn More"),
  ctaHref: safeUrl.optional().default("/contact"),
  sortOrder: z.number().int().min(0).max(1000).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

const serviceUpdateSchema = serviceCreateSchema.partial();

export const publicServicesRouter = Router();

publicServicesRouter.get("/", async (_req, res, next) => {
  try {
    const services = await Service.find({ isActive: true })
      .sort({ sortOrder: 1, title: 1 })
      .lean();
    return sendSuccess(res, { services });
  } catch (err) {
    return next(err);
  }
});

export const adminServicesRouter = Router();
adminServicesRouter.use(authenticateSuperAdmin);

adminServicesRouter.get("/", async (_req, res, next) => {
  try {
    const services = await Service.find({})
      .sort({ sortOrder: 1, title: 1 })
      .lean();
    return sendSuccess(res, { services });
  } catch (err) {
    return next(err);
  }
});

adminServicesRouter.post(
  "/",
  validateBody(serviceCreateSchema),
  async (req, res, next) => {
    try {
      const body = req.validatedBody;
      const title = sanitizeText(body.title);
      const slug = slugify(body.slug || title);
      if (!slug) {
        return next(new AppError(400, "INVALID_SLUG", "Valid slug required."));
      }

      const service = await Service.create({
        title,
        slug,
        description: sanitizeText(body.description || ""),
        imageUrl: body.imageUrl || "",
        icon: sanitizeText(body.icon || "Compass"),
        ctaLabel: sanitizeText(body.ctaLabel || "Learn More"),
        ctaHref: body.ctaHref || "/contact",
        sortOrder: body.sortOrder ?? 0,
        isActive: body.isActive ?? true,
      });

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "SERVICE_CREATED",
        entityType: "service",
        entityId: service._id,
        requestId: req.requestId,
        afterSummary: { title: service.title, slug: service.slug },
      });

      return sendSuccess(res, { service }, "Service created.", 201);
    } catch (err) {
      return next(err);
    }
  }
);

adminServicesRouter.patch(
  "/:id",
  validateBody(serviceUpdateSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid service ID."));
      }
      const service = await Service.findById(req.params.id);
      if (!service) {
        return next(new AppError(404, "NOT_FOUND", "Service not found."));
      }

      const before = { title: service.title, isActive: service.isActive };
      const body = req.validatedBody;
      if (body.title !== undefined) service.title = sanitizeText(body.title);
      if (body.slug !== undefined) service.slug = slugify(body.slug);
      if (body.description !== undefined) {
        service.description = sanitizeText(body.description);
      }
      if (body.imageUrl !== undefined) service.imageUrl = body.imageUrl;
      if (body.icon !== undefined) service.icon = sanitizeText(body.icon);
      if (body.ctaLabel !== undefined) {
        service.ctaLabel = sanitizeText(body.ctaLabel);
      }
      if (body.ctaHref !== undefined) service.ctaHref = body.ctaHref;
      if (body.sortOrder !== undefined) service.sortOrder = body.sortOrder;
      if (body.isActive !== undefined) service.isActive = body.isActive;

      await service.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "SERVICE_UPDATED",
        entityType: "service",
        entityId: service._id,
        requestId: req.requestId,
        beforeSummary: before,
        afterSummary: { title: service.title, isActive: service.isActive },
      });

      return sendSuccess(res, { service }, "Service updated.");
    } catch (err) {
      return next(err);
    }
  }
);

adminServicesRouter.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new AppError(400, "INVALID_ID", "Invalid service ID."));
    }
    const deleted = await Service.findByIdAndDelete(req.params.id).lean();
    if (!deleted) {
      return next(new AppError(404, "NOT_FOUND", "Service not found."));
    }

    await recordAuditEvent({
      actorType: "admin",
      actorId: req.superAdmin._id,
      action: "SERVICE_DELETED",
      entityType: "service",
      entityId: deleted._id,
      requestId: req.requestId,
      beforeSummary: { title: deleted.title },
    });

    return sendSuccess(res, {}, "Service deleted.");
  } catch (err) {
    return next(err);
  }
});

