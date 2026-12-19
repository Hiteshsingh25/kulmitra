import { Router } from "express";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { adminLoginLimiter } from "../../middleware/rate-limit.js";
import { validateBody } from "../../middleware/validate-request.js";
import {
  adminChangePasswordController,
  adminLoginController,
  adminLogoutController,
  adminMeController,
} from "./admin-auth.controller.js";
import {
  adminLoginSchema,
  changePasswordSchema,
} from "./admin-auth.validation.js";

const router = Router();

router.post(
  "/login",
  adminLoginLimiter,
  validateBody(adminLoginSchema),
  adminLoginController
);
router.post("/logout", authenticateSuperAdmin, adminLogoutController);
router.get("/me", authenticateSuperAdmin, adminMeController);
router.post(
  "/change-password",
  authenticateSuperAdmin,
  validateBody(changePasswordSchema),
  adminChangePasswordController
);

export default router;
