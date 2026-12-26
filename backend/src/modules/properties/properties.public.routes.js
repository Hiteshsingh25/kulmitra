import { Router } from "express";
import { validateQuery } from "../../middleware/validate-request.js";
import { sendList, sendSuccess } from "../../utils/errors.js";
import {
  getPublicPropertyByIdOrSlug,
  getSharedPropertyByToken,
  listFeaturedPublicProperties,
  listPublicProperties,
} from "./properties.service.js";
import { publicPropertyQuerySchema } from "./properties.validation.js";

const router = Router();

router.get(
  "/",
  validateQuery(publicPropertyQuerySchema),
  async (req, res, next) => {
    try {
      const result = await listPublicProperties(req.validatedQuery);
      return sendList(res, result.items, result.pagination);
    } catch (err) {
      return next(err);
    }
  }
);

router.get("/featured", async (req, res, next) => {
  try {
    const items = await listFeaturedPublicProperties(req.query.limit);
    return sendSuccess(res, { properties: items });
  } catch (err) {
    return next(err);
  }
});

router.get("/slug/:slug", async (req, res, next) => {
  try {
    const data = await getPublicPropertyByIdOrSlug({ slug: req.params.slug });
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

router.get("/share/:token", async (req, res, next) => {
  try {
    const data = await getSharedPropertyByToken(req.params.token);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const data = await getPublicPropertyByIdOrSlug({ id: req.params.id });
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

export default router;
