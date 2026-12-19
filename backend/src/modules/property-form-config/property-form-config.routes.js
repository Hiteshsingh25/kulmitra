import { Router } from "express";
import { z } from "zod";
import { Category } from "../../models/Category.js";
import { PropertyFormConfig } from "../../models/PropertyFormConfig.js";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { validateBody } from "../../middleware/validate-request.js";
import { recordAuditEvent } from "../../utils/audit.js";
import { AppError, sendSuccess } from "../../utils/errors.js";
import { isValidObjectId, sanitizeText } from "../../utils/validators.js";
import { buildDefaultFormFields } from "../website/website.defaults.js";

const fieldRuleSchema = z.object({
  key: z.enum([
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
  ]),
  label: z.string().trim().min(1).max(100),
  placeholder: z.string().trim().max(200).optional().default(""),
  enabled: z.boolean(),
  required: z.boolean(),
  order: z.number().int().min(0).max(100),
  minValue: z.number().optional(),
  maxValue: z.number().optional(),
  options: z.array(z.string().trim().min(1).max(80)).optional(),
});

const updateFormConfigSchema = z.object({
  label: z.string().trim().min(2).max(120).optional(),
  fields: z.array(fieldRuleSchema).min(1).max(30),
  imageRules: z.object({
    minImages: z.number().int().min(0).max(10),
    maxImages: z.number().int().min(1).max(20),
    allowedFormats: z
      .array(z.enum(["image/jpeg", "image/png", "image/webp"]))
      .min(1),
    maxFileSizeMb: z.number().min(1).max(20),
    recommendedDimensions: z.string().trim().max(100),
  }),
});

const createCategoryOverrideSchema = z.object({
  purpose: z.enum(["sell", "rent"]),
  categoryId: z.string().trim().min(1),
});

export async function ensurePropertyFormDefaults() {
  for (const purpose of ["sell", "rent"]) {
    await PropertyFormConfig.updateOne(
      { purpose, categoryId: null },
      {
        $setOnInsert: {
          purpose,
          categoryId: null,
          label: purpose === "sell" ? "Default Sell Form" : "Default Rent Form",
          fields: buildDefaultFormFields(purpose),
          imageRules: {
            minImages: 0,
            maxImages: 10,
            allowedFormats: ["image/jpeg", "image/png", "image/webp"],
            maxFileSizeMb: 5,
            recommendedDimensions: "1600 x 1000 px (16:10 or 16:9)",
          },
        },
      },
      { upsert: true }
    );
  }
}

export async function resolveEffectiveFormConfig(purpose, categoryId) {
  await ensurePropertyFormDefaults();
  if (categoryId && isValidObjectId(String(categoryId))) {
    const override = await PropertyFormConfig.findOne({
      purpose,
      categoryId,
    }).lean();
    if (override) return override;
  }
  return PropertyFormConfig.findOne({ purpose, categoryId: null }).lean();
}

export const publicPropertyFormConfigRouter = Router();

publicPropertyFormConfigRouter.get("/", async (req, res, next) => {
  try {
    const purpose = req.query.purpose === "rent" ? "rent" : "sell";
    const categoryId = req.query.categoryId ? String(req.query.categoryId) : null;
    const config = await resolveEffectiveFormConfig(purpose, categoryId);
    return sendSuccess(res, { config });
  } catch (err) {
    return next(err);
  }
});

export const adminPropertyFormConfigRouter = Router();
adminPropertyFormConfigRouter.use(authenticateSuperAdmin);

adminPropertyFormConfigRouter.get("/", async (_req, res, next) => {
  try {
    await ensurePropertyFormDefaults();
    const configs = await PropertyFormConfig.find({})
      .populate("categoryId", "name slug")
      .sort({ purpose: 1, categoryId: 1 })
      .lean();
    return sendSuccess(res, { configs });
  } catch (err) {
    return next(err);
  }
});

adminPropertyFormConfigRouter.post(
  "/",
  validateBody(createCategoryOverrideSchema),
  async (req, res, next) => {
    try {
      const { purpose, categoryId } = req.validatedBody;
      if (!isValidObjectId(categoryId)) {
        return next(new AppError(400, "INVALID_ID", "Invalid categoryId."));
      }
      const cat = await Category.findById(categoryId).lean();
      if (!cat) {
        return next(new AppError(404, "NOT_FOUND", "Category not found."));
      }

      const existing = await PropertyFormConfig.findOne({ purpose, categoryId });
      if (existing) {
        return sendSuccess(res, { config: existing }, "Config already exists.");
      }

      const defaultFields = buildDefaultFormFields(purpose).map((f) => {
        if (f.key === "bedrooms" && !cat.supportsBedrooms) {
          return { ...f, enabled: false, required: false };
        }
        if (f.key === "bathrooms" && !cat.supportsBathrooms) {
          return { ...f, enabled: false, required: false };
        }
        if (f.key === "furnishing" && !cat.supportsFurnishing) {
          return { ...f, enabled: false, required: false };
        }
        return f;
      });

      const created = await PropertyFormConfig.create({
        purpose,
        categoryId: cat._id,
        label: `${cat.name} (${purpose === "sell" ? "Sell" : "Rent"})`,
        fields: defaultFields,
        imageRules: {
          minImages: 0,
          maxImages: 10,
          allowedFormats: ["image/jpeg", "image/png", "image/webp"],
          maxFileSizeMb: 5,
          recommendedDimensions: "1600 x 1000 px",
        },
        updatedByAdminId: req.superAdmin._id,
      });

      return sendSuccess(res, { config: created }, "Category form config created.", 201);
    } catch (err) {
      return next(err);
    }
  }
);

adminPropertyFormConfigRouter.put(
  "/:id",
  validateBody(updateFormConfigSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid config ID."));
      }
      const config = await PropertyFormConfig.findById(req.params.id);
      if (!config) {
        return next(new AppError(404, "NOT_FOUND", "Form configuration not found."));
      }

      const body = req.validatedBody;
      if (body.imageRules.minImages > body.imageRules.maxImages) {
        return next(
          new AppError(
            400,
            "VALIDATION_ERROR",
            "minImages cannot exceed maxImages."
          )
        );
      }

      // Guard core pricing & dimension fields aligned with purpose
      const sanitizedFields = body.fields.map((f) => ({
        ...f,
        label: sanitizeText(f.label),
        placeholder: sanitizeText(f.placeholder || ""),
      }));

      if (body.label) config.label = sanitizeText(body.label);
      config.fields = sanitizedFields;
      config.imageRules = body.imageRules;
      config.updatedByAdminId = req.superAdmin._id;
      await config.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "PROPERTY_FORM_CONFIG_UPDATED",
        entityType: "property_form_config",
        entityId: config._id,
        requestId: req.requestId,
        afterSummary: {
          purpose: config.purpose,
          label: config.label,
          imageRules: config.imageRules,
        },
      });

      return sendSuccess(
        res,
        { config },
        "Property listing form configuration saved."
      );
    } catch (err) {
      return next(err);
    }
  }
);

