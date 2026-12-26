import { Router } from "express";
import { z } from "zod";
import { Enquiry } from "../../models/Enquiry.js";
import { City } from "../../models/Location.js";
import { User } from "../../models/User.js";
import { authenticateUser } from "../../middleware/authenticate-user.js";
import { validateBody } from "../../middleware/validate-request.js";
import { AppError, sendList, sendSuccess } from "../../utils/errors.js";
import { isValidObjectId, parsePagination, sanitizeText } from "../../utils/validators.js";
import {
  createUserProperty,
  generateOrRegenerateUserShareLink,
  getUserPropertyById,
  getUserPropertyDashboard,
  listUserProperties,
  softDeleteUserProperty,
  updateUserProperty,
  updateUserShareSettings,
} from "./properties.service.js";
import {
  shareSettingsSchema,
  userCreatePropertySchema,
  userUpdatePropertySchema,
} from "./properties.validation.js";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120).optional(),
  email: z
    .union([z.string().trim().email("Enter a valid email."), z.literal("")])
    .optional(),
  cityId: z.union([z.string().trim(), z.null()]).optional(),
});

const router = Router();
router.use(authenticateUser);

router.patch("/me", validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const body = req.validatedBody;
    const updates = {};
    if (body.name !== undefined) updates.name = sanitizeText(body.name);
    if (body.email !== undefined) {
      updates.email = body.email === "" ? undefined : body.email.toLowerCase();
    }
    if (body.cityId !== undefined) {
      if (body.cityId === null || body.cityId === "") {
        updates.cityId = null;
      } else {
        if (!isValidObjectId(body.cityId)) {
          return next(new AppError(400, "INVALID_CITY", "Invalid cityId."));
        }
        const city = await City.findOne({ _id: body.cityId, isActive: true }).lean();
        if (!city) {
          return next(new AppError(400, "CITY_UNAVAILABLE", "City is not active."));
        }
        updates.cityId = city._id;
      }
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true }
    ).lean();

    return sendSuccess(
      res,
      {
        user: {
          id: updated._id,
          name: updated.name,
          mobile: updated.mobile,
          email: updated.email || null,
          cityId: updated.cityId || null,
          accountStatus: updated.accountStatus,
          createdAt: updated.createdAt,
        },
      },
      "Profile updated."
    );
  } catch (err) {
    return next(err);
  }
});

router.get("/me/dashboard", async (req, res, next) => {
  try {
    const counts = await getUserPropertyDashboard(req.user._id);
    return sendSuccess(res, { counts });
  } catch (err) {
    return next(err);
  }
});

router.get("/me/properties", async (req, res, next) => {
  try {
    const result = await listUserProperties(req.user._id, req.query);
    return sendList(res, result.items, result.pagination);
  } catch (err) {
    return next(err);
  }
});

router.post(
  "/me/properties",
  validateBody(userCreatePropertySchema),
  async (req, res, next) => {
    try {
      const property = await createUserProperty(
        req.user._id,
        req.validatedBody,
        req.requestId
      );
      return sendSuccess(
        res,
        { property },
        "Property submitted for Super Admin review.",
        201
      );
    } catch (err) {
      return next(err);
    }
  }
);

router.get("/me/properties/:id", async (req, res, next) => {
  try {
    const property = await getUserPropertyById(req.user._id, req.params.id);
    return sendSuccess(res, { property });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  "/me/properties/:id",
  validateBody(userUpdatePropertySchema),
  async (req, res, next) => {
    try {
      const property = await updateUserProperty(
        req.user._id,
        req.params.id,
        req.validatedBody,
        req.requestId
      );
      return sendSuccess(res, { property }, "Property updated.");
    } catch (err) {
      return next(err);
    }
  }
);

router.delete("/me/properties/:id", async (req, res, next) => {
  try {
    await softDeleteUserProperty(req.user._id, req.params.id, req.requestId);
    return sendSuccess(res, {}, "Property deleted.");
  } catch (err) {
    return next(err);
  }
});

router.post("/me/properties/:id/share-link", async (req, res, next) => {
  try {
    const regenerate = Boolean(req.body?.regenerate);
    const share = await generateOrRegenerateUserShareLink(
      req.user._id,
      req.params.id,
      { regenerate }
    );
    return sendSuccess(res, share, "Share link ready.");
  } catch (err) {
    return next(err);
  }
});

router.patch(
  "/me/properties/:id/share-settings",
  validateBody(shareSettingsSchema),
  async (req, res, next) => {
    try {
      const result = await updateUserShareSettings(
        req.user._id,
        req.params.id,
        req.validatedBody
      );
      return sendSuccess(res, result, "Share settings updated.");
    } catch (err) {
      return next(err);
    }
  }
);

router.get("/me/callbacks", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const filter = {
      enquiryType: "property",
      $or: [{ userId: req.user._id }, { mobile: req.user.mobile }],
    };

    if (
      req.query.callbackStatus &&
      ["requested", "scheduled", "completed", "missed", "cancelled"].includes(
        String(req.query.callbackStatus)
      )
    ) {
      filter.callbackStatus = String(req.query.callbackStatus);
    }

    const [items, total] = await Promise.all([
      Enquiry.find(filter)
        .select("-internalNotes")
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

router.patch("/me/callbacks/:id/cancel", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new AppError(400, "INVALID_ID", "Invalid callback ID."));
    }

    const enquiry = await Enquiry.findOne({
      _id: req.params.id,
      enquiryType: "property",
      $or: [{ userId: req.user._id }, { mobile: req.user.mobile }],
    }).select("-internalNotes");

    if (!enquiry) {
      return next(new AppError(404, "NOT_FOUND", "Callback request not found."));
    }

    if (!["requested", "scheduled"].includes(enquiry.callbackStatus)) {
      return next(
        new AppError(
          400,
          "CANNOT_CANCEL_CALLBACK",
          `Cannot cancel a callback that is already ${enquiry.callbackStatus}.`
        )
      );
    }

    enquiry.callbackStatus = "cancelled";
    await enquiry.save();

    return sendSuccess(res, { callback: enquiry }, "Callback request cancelled.");
  } catch (err) {
    return next(err);
  }
});

export default router;
