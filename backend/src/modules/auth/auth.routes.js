import { Router } from "express";
import { authenticateUser } from "../../middleware/authenticate-user.js";
import {
  otpSendIpLimiter,
  otpVerifyLimiter,
} from "../../middleware/rate-limit.js";
import { validateBody } from "../../middleware/validate-request.js";
import {
  logoutController,
  meController,
  sendOtpController,
  verifyOtpController,
} from "./auth.controller.js";
import { sendOtpSchema, verifyOtpSchema } from "./auth.validation.js";

const router = Router();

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
