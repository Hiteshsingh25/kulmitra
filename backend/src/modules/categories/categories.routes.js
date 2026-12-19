import { Router } from "express";
import { z } from "zod";
import { Category } from "../../models/Category.js";
import { Property } from "../../models/Property.js";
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

const categoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(400).optional(),
  imageUrl: safeUrl.optional(),
  icon: z.string().trim().max(60).optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
  supportsBedrooms: z.boolean().optional(),
  supportsBathrooms: z.boolean().optional(),
  supportsFurnishing: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

const categoryUpdateSchema = categoryCreateSchema.partial();

const categoryStatusSchema = z.object({
  isActive: z.boolean(),
});

export const publicCategoryRouter = Router();

publicCategoryRouter.get("/", async (_req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    return sendSuccess(res, { categories });
  } catch (err) {
    return next(err);
  }
});

export const adminCategoryRouter = Router();
adminCategoryRouter.use(authenticateSuperAdmin);

adminCategoryRouter.get("/", async (_req, res, next) => {
  try {
    const categories = await Category.find({})
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    const counts = await Property.aggregate([
      { $match: { deletedAt: null } },
      { $group: { _id: "$categoryId", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const enriched = categories.map((cat) => ({
      ...cat,
      propertyCount: countMap.get(String(cat._id)) || 0,
    }));
    return sendSuccess(res, { categories: enriched });
  } catch (err) {
    return next(err);
  }
});

adminCategoryRouter.post(
  "/",
  validateBody(categoryCreateSchema),
  async (req, res, next) => {
    try {
      const body = req.validatedBody;
      const name = sanitizeText(body.name);
      const slug = slugify(body.slug || name);
      if (!slug) {
        return next(new AppError(400, "INVALID_SLUG", "Valid category slug required."));
      }

      const category = await Category.create({
        name,
        slug,
        description: sanitizeText(body.description || ""),
        imageUrl: body.imageUrl || "",
        icon: sanitizeText(body.icon || "Building2"),
        sortOrder: body.sortOrder ?? 0,
        supportsBedrooms: body.supportsBedrooms ?? true,
        supportsBathrooms: body.supportsBathrooms ?? true,
        supportsFurnishing: body.supportsFurnishing ?? true,
        isActive: body.isActive ?? true,
      });

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "CATEGORY_CREATED",
        entityType: "category",
        entityId: category._id,
        requestId: req.requestId,
        afterSummary: { name: category.name, slug: category.slug },
      });

      return sendSuccess(res, { category }, "Category created.", 201);
    } catch (err) {
      return next(err);
    }
  }
);

adminCategoryRouter.patch(
  "/:id",
  validateBody(categoryUpdateSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid category ID."));
      }
      const existing = await Category.findById(req.params.id);
      if (!existing) {
        return next(new AppError(404, "NOT_FOUND", "Category not found."));
      }

      const before = { name: existing.name, slug: existing.slug, isActive: existing.isActive };
      const body = req.validatedBody;
      if (body.name !== undefined) existing.name = sanitizeText(body.name);
      if (body.slug !== undefined) existing.slug = slugify(body.slug);
      if (body.description !== undefined) existing.description = sanitizeText(body.description);
      if (body.imageUrl !== undefined) existing.imageUrl = body.imageUrl;
      if (body.icon !== undefined) existing.icon = sanitizeText(body.icon);
      if (body.sortOrder !== undefined) existing.sortOrder = body.sortOrder;
      if (body.supportsBedrooms !== undefined) existing.supportsBedrooms = body.supportsBedrooms;
      if (body.supportsBathrooms !== undefined) existing.supportsBathrooms = body.supportsBathrooms;
      if (body.supportsFurnishing !== undefined) existing.supportsFurnishing = body.supportsFurnishing;
      if (body.isActive !== undefined) existing.isActive = body.isActive;

      await existing.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "CATEGORY_UPDATED",
        entityType: "category",
        entityId: existing._id,
        requestId: req.requestId,
        beforeSummary: before,
        afterSummary: { name: existing.name, slug: existing.slug, isActive: existing.isActive },
      });

      return sendSuccess(res, { category: existing }, "Category updated.");
    } catch (err) {
      return next(err);
    }
  }
);

adminCategoryRouter.patch(
  "/:id/status",
  validateBody(categoryStatusSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid category ID."));
      }
      const category = await Category.findById(req.params.id);
      if (!category) {
        return next(new AppError(404, "NOT_FOUND", "Category not found."));
      }
      const prev = category.isActive;
      category.isActive = req.validatedBody.isActive;
      await category.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: category.isActive ? "CATEGORY_ACTIVATED" : "CATEGORY_DEACTIVATED",
        entityType: "category",
        entityId: category._id,
        requestId: req.requestId,
        beforeSummary: { isActive: prev },
        afterSummary: { isActive: category.isActive },
      });

      return sendSuccess(res, { category }, "Category status updated.");
    } catch (err) {
      return next(err);
    }
  }
);

adminCategoryRouter.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new AppError(400, "INVALID_ID", "Invalid category ID."));
    }
    const referencedCount = await Property.countDocuments({
      categoryId: req.params.id,
      deletedAt: null,
    });
    if (referencedCount > 0) {
      return next(
        new AppError(
          409,
          "CATEGORY_IN_USE",
          `Cannot delete category because ${referencedCount} property listing(s) reference it. Deactivate it instead.`
        )
      );
    }

    const deleted = await Category.findByIdAndDelete(req.params.id).lean();
    if (!deleted) {
      return next(new AppError(404, "NOT_FOUND", "Category not found."));
    }

    await recordAuditEvent({
      actorType: "admin",
      actorId: req.superAdmin._id,
      action: "CATEGORY_DELETED",
      entityType: "category",
      entityId: deleted._id,
      requestId: req.requestId,
      beforeSummary: { name: deleted.name, slug: deleted.slug },
    });

    return sendSuccess(res, {}, "Category deleted.");
  } catch (err) {
    return next(err);
  }
});
