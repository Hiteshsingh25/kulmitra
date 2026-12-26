import { Router } from "express";
import { authenticateUser } from "../../middleware/authenticate-user.js";
import {
  otpSendIpLimiter,
  otpVerifyLimiter,
} from "../../middleware/rate-limit.js";
import { validateBody } from "../../middleware/validate-request.js";
import {
  loginPasswordController,
  logoutController,
  meController,
  registerPasswordController,
  sendOtpController,
  setPasswordController,
  verifyOtpController,
} from "./auth.controller.js";
import {
  loginPasswordSchema,
  registerPasswordSchema,
  sendOtpSchema,
  setPasswordSchema,
  verifyOtpSchema,
} from "./auth.validation.js";

const router = Router();

router.post(
  "/register",
  otpVerifyLimiter,
  validateBody(registerPasswordSchema),
  registerPasswordController
);
router.post(
  "/login",
  otpVerifyLimiter,
  validateBody(loginPasswordSchema),
  loginPasswordController
);
router.post(
  "/set-password",
  authenticateUser,
  validateBody(setPasswordSchema),
  setPasswordController
);
router.post(
  "/send-otp",
  otpSendIpLimiter,
  validateBody(sendOtpSchema),
  sendOtpController
);
router.post(
  "/verify-otp",
  otpVerifyLimiter,
  validateBody(verifyOtpSchema),
  verifyOtpController
);
router.post("/logout", authenticateUser, logoutController);
router.get("/me", authenticateUser, meController);

export default router;
