import { Router } from "express";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { validateBody } from "../../middleware/validate-request.js";
import { sendList, sendSuccess } from "../../utils/errors.js";
import {
  createAdminKulmitrProperty,
  featureAdminProperty,
  getAdminPropertyById,
  listAdminProperties,
  transitionAdminPropertyStatus,
  updateAdminProperty,
} from "./properties.service.js";
import {
  adminCreatePropertySchema,
  adminFeatureSchema,
  adminRejectSchema,
  adminUpdatePropertySchema,
} from "./properties.validation.js";

const router = Router();
router.use(authenticateSuperAdmin);

router.get("/", async (req, res, next) => {
  try {
    const result = await listAdminProperties(req.query);
    return sendList(res, result.items, result.pagination);
  } catch (err) {
    return next(err);
  }
});

router.post(
  "/",
  validateBody(adminCreatePropertySchema),
  async (req, res, next) => {
    try {
      const property = await createAdminKulmitrProperty(
        req.superAdmin._id,
        req.validatedBody,
        req.requestId
      );
      return sendSuccess(res, { property }, "KulMitra property created.", 201);
    } catch (err) {
      return next(err);
    }
  }
);

router.get("/:id", async (req, res, next) => {
  try {
    const property = await getAdminPropertyById(req.params.id);
    return sendSuccess(res, { property });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  "/:id",
  validateBody(adminUpdatePropertySchema),
  async (req, res, next) => {
    try {
      const property = await updateAdminProperty(
        req.superAdmin._id,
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

router.delete("/:id", async (req, res, next) => {
  try {
    const property = await transitionAdminPropertyStatus({
      adminId: req.superAdmin._id,
      propertyId: req.params.id,
      action: "delete",
      requestId: req.requestId,
    });
    return sendSuccess(res, { property }, "Property soft-deleted.");
  } catch (err) {
    return next(err);
  }
});

router.post("/:id/restore", async (req, res, next) => {
  try {
    const property = await transitionAdminPropertyStatus({
      adminId: req.superAdmin._id,
      propertyId: req.params.id,
      action: "restore",
      requestId: req.requestId,
    });
    return sendSuccess(res, { property }, "Property restored as inactive.");
  } catch (err) {
    return next(err);
  }
});

router.post("/:id/approve", async (req, res, next) => {
  try {
    const property = await transitionAdminPropertyStatus({
      adminId: req.superAdmin._id,
      propertyId: req.params.id,
      action: "approve",
      requestId: req.requestId,
    });
    return sendSuccess(res, { property }, "Property approved and published.");
  } catch (err) {
    return next(err);
  }
});

router.post(
  "/:id/reject",
  validateBody(adminRejectSchema),
  async (req, res, next) => {
    try {
      const property = await transitionAdminPropertyStatus({
        adminId: req.superAdmin._id,
        propertyId: req.params.id,
        action: "reject",
        reason: req.validatedBody.reason,
        requestId: req.requestId,
      });
      return sendSuccess(res, { property }, "Property rejected.");
    } catch (err) {
      return next(err);
    }
  }
);

router.post("/:id/publish", async (req, res, next) => {
  try {
    const property = await transitionAdminPropertyStatus({
      adminId: req.superAdmin._id,
      propertyId: req.params.id,
      action: "publish",
      requestId: req.requestId,
    });
    return sendSuccess(res, { property }, "Property published.");
  } catch (err) {
    return next(err);
  }
});

router.post("/:id/unpublish", async (req, res, next) => {
  try {
    const property = await transitionAdminPropertyStatus({
      adminId: req.superAdmin._id,
      propertyId: req.params.id,
      action: "unpublish",
      requestId: req.requestId,
    });
    return sendSuccess(res, { property }, "Property unpublished.");
  } catch (err) {
    return next(err);
  }
});

router.post("/:id/mark-sold", async (req, res, next) => {
  try {
    const property = await transitionAdminPropertyStatus({
      adminId: req.superAdmin._id,
      propertyId: req.params.id,
      action: "mark-sold",
      requestId: req.requestId,
    });
    return sendSuccess(res, { property }, "Property marked as sold.");
  } catch (err) {
    return next(err);
  }
});

router.post("/:id/mark-rented", async (req, res, next) => {
  try {
    const property = await transitionAdminPropertyStatus({
      adminId: req.superAdmin._id,
      propertyId: req.params.id,
      action: "mark-rented",
      requestId: req.requestId,
    });
    return sendSuccess(res, { property }, "Property marked as rented.");
  } catch (err) {
    return next(err);
  }
});

router.post(
  "/:id/feature",
  validateBody(adminFeatureSchema),
  async (req, res, next) => {
    try {
      const property = await featureAdminProperty({
        adminId: req.superAdmin._id,
        propertyId: req.params.id,
        ...req.validatedBody,
        requestId: req.requestId,
      });
      return sendSuccess(
        res,
        { property },
        property.featured ? "Property featured." : "Property removed from featured."
      );
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
