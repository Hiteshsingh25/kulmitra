import { Router } from "express";
import { z } from "zod";
import { City, Locality, State } from "../../models/Location.js";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { validateBody } from "../../middleware/validate-request.js";
import { recordAuditEvent } from "../../utils/audit.js";
import { AppError, sendSuccess } from "../../utils/errors.js";
import {
  escapeRegex,
  isValidObjectId,
  sanitizeText,
  slugify,
} from "../../utils/validators.js";

const createLocationSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("state"),
    country: z.string().trim().min(2).max(80).default("India"),
    name: z.string().trim().min(2).max(100),
    isActive: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal("city"),
    stateId: z.string().trim().min(1),
    name: z.string().trim().min(2).max(100),
    isActive: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal("locality"),
    cityId: z.string().trim().min(1),
    name: z.string().trim().min(2).max(120),
    isActive: z.boolean().optional(),
  }),
]);

const updateLocationSchema = z.object({
  kind: z.enum(["state", "city", "locality"]),
  name: z.string().trim().min(2).max(120),
});

const statusLocationSchema = z.object({
  kind: z.enum(["state", "city", "locality"]),
  isActive: z.boolean(),
});

export const publicLocationRouter = Router();

publicLocationRouter.get("/states", async (_req, res, next) => {
  try {
    const states = await State.find({ isActive: true }).sort({ name: 1 }).lean();
    return sendSuccess(res, { states });
  } catch (err) {
    return next(err);
  }
});

publicLocationRouter.get("/cities", async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.query.stateId) {
      if (!isValidObjectId(String(req.query.stateId))) {
        return next(new AppError(400, "INVALID_ID", "Invalid stateId."));
      }
      filter.stateId = req.query.stateId;
    }
    const cities = await City.find(filter)
      .populate("stateId", "name slug")
      .sort({ name: 1 })
      .lean();
    return sendSuccess(res, { cities });
  } catch (err) {
    return next(err);
  }
});

publicLocationRouter.get("/localities", async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.query.cityId) {
      if (!isValidObjectId(String(req.query.cityId))) {
        return next(new AppError(400, "INVALID_ID", "Invalid cityId."));
      }
      filter.cityId = req.query.cityId;
    }
    const localities = await Locality.find(filter)
      .populate("cityId", "name slug")
      .populate("stateId", "name slug")
      .sort({ name: 1 })
      .lean();
    return sendSuccess(res, { localities });
  } catch (err) {
    return next(err);
  }
});

export const adminLocationRouter = Router();
adminLocationRouter.use(authenticateSuperAdmin);

adminLocationRouter.get("/", async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const regex = q ? new RegExp(escapeRegex(q), "i") : null;

    const [states, cities, localities] = await Promise.all([
      State.find(regex ? { name: regex } : {}).sort({ name: 1 }).lean(),
      City.find(regex ? { name: regex } : {})
        .populate("stateId", "name slug")
        .sort({ name: 1 })
        .lean(),
      Locality.find(regex ? { name: regex } : {})
        .populate("cityId", "name slug")
        .populate("stateId", "name slug")
        .sort({ name: 1 })
        .lean(),
    ]);

    return sendSuccess(res, { states, cities, localities });
  } catch (err) {
    return next(err);
  }
});

adminLocationRouter.post(
  "/",
  validateBody(createLocationSchema),
  async (req, res, next) => {
    try {
      const body = req.validatedBody;
      const cleanName = sanitizeText(body.name);
      const slug = slugify(cleanName);

      if (body.kind === "state") {
        const state = await State.create({
          country: sanitizeText(body.country || "India"),
          name: cleanName,
          slug,
          isActive: body.isActive ?? true,
        });
        await recordAuditEvent({
          actorType: "admin",
          actorId: req.superAdmin._id,
          action: "LOCATION_STATE_CREATED",
          entityType: "location_state",
          entityId: state._id,
          requestId: req.requestId,
          afterSummary: { name: state.name },
        });
        return sendSuccess(res, { state }, "State created.", 201);
      }

      if (body.kind === "city") {
        if (!isValidObjectId(body.stateId)) {
          return next(new AppError(400, "INVALID_ID", "Invalid stateId."));
        }
        const state = await State.findById(body.stateId).lean();
        if (!state) {
          return next(new AppError(404, "NOT_FOUND", "Parent state not found."));
        }
        const city = await City.create({
          stateId: state._id,
          name: cleanName,
          slug,
          isActive: body.isActive ?? true,
        });
        await recordAuditEvent({
          actorType: "admin",
          actorId: req.superAdmin._id,
          action: "LOCATION_CITY_CREATED",
          entityType: "location_city",
          entityId: city._id,
          requestId: req.requestId,
          afterSummary: { name: city.name, state: state.name },
        });
        return sendSuccess(res, { city }, "City created.", 201);
      }

      if (!isValidObjectId(body.cityId)) {
        return next(new AppError(400, "INVALID_ID", "Invalid cityId."));
      }
      const city = await City.findById(body.cityId).lean();
      if (!city) {
        return next(new AppError(404, "NOT_FOUND", "Parent city not found."));
      }
      const locality = await Locality.create({
        stateId: city.stateId,
        cityId: city._id,
        name: cleanName,
        slug,
        isActive: body.isActive ?? true,
      });
      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "LOCATION_LOCALITY_CREATED",
        entityType: "location_locality",
        entityId: locality._id,
        requestId: req.requestId,
        afterSummary: { name: locality.name, city: city.name },
      });
      return sendSuccess(res, { locality }, "Locality created.", 201);
    } catch (err) {
      return next(err);
    }
  }
);

function resolveModel(kind) {
  if (kind === "state") return State;
  if (kind === "city") return City;
  return Locality;
}

adminLocationRouter.patch(
  "/:id",
  validateBody(updateLocationSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid location ID."));
      }
      const Model = resolveModel(req.validatedBody.kind);
      const record = await Model.findById(req.params.id);
      if (!record) {
        return next(new AppError(404, "NOT_FOUND", "Location record not found."));
      }
      const before = { name: record.name };
      record.name = sanitizeText(req.validatedBody.name);
      record.slug = slugify(record.name);
      await record.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "LOCATION_UPDATED",
        entityType: `location_${req.validatedBody.kind}`,
        entityId: record._id,
        requestId: req.requestId,
        beforeSummary: before,
        afterSummary: { name: record.name },
      });

      return sendSuccess(res, { record }, "Location updated.");
    } catch (err) {
      return next(err);
    }
  }
);

adminLocationRouter.patch(
  "/:id/status",
  validateBody(statusLocationSchema),
  async (req, res, next) => {
    try {
      if (!isValidObjectId(req.params.id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid location ID."));
      }
      const Model = resolveModel(req.validatedBody.kind);
      const record = await Model.findById(req.params.id);
      if (!record) {
        return next(new AppError(404, "NOT_FOUND", "Location record not found."));
      }
      const prev = record.isActive;
      record.isActive = req.validatedBody.isActive;
      await record.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: record.isActive ? "LOCATION_ACTIVATED" : "LOCATION_DEACTIVATED",
        entityType: `location_${req.validatedBody.kind}`,
        entityId: record._id,
        requestId: req.requestId,
        beforeSummary: { isActive: prev },
        afterSummary: { isActive: record.isActive },
      });

      return sendSuccess(res, { record }, "Location status updated.");
    } catch (err) {
      return next(err);
    }
  }
);
