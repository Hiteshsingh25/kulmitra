import rateLimit from "express-rate-limit";

function makeRateLimitHandler(message) {
  return (_req, res) => {
    res.status(429).json({
      success: false,
      message,
      code: "RATE_LIMIT_EXCEEDED",
    });
  };
}

export const otpSendIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: makeRateLimitHandler(
    "Too many OTP requests from this IP. Please try again later."
  ),
});

export const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: makeRateLimitHandler(
    "Too many verification attempts. Please try again later."
  ),
});

export const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: makeRateLimitHandler(
    "Too many login attempts. Please wait before trying again."
  ),
});

export const publicEnquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: makeRateLimitHandler(
    "Too many enquiry submissions. Please wait a few minutes before retrying."
  ),
});
