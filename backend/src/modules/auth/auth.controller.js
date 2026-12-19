import { env } from "../../config/env.js";
import { USER_COOKIE_NAME } from "../../middleware/authenticate-user.js";
import { sendSuccess } from "../../utils/errors.js";
import {
  requestOtpChallenge,
  revokeUserSession,
  verifyOtpChallenge,
} from "./auth.service.js";

function cookieOptions(ttlMs) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.cookieSecure,
    maxAge: ttlMs,
    path: "/",
  };
}

export async function sendOtpController(req, res, next) {
  try {
    const result = await requestOtpChallenge(req.validatedBody);
    return sendSuccess(
      res,
      result,
      "OTP sent if the number is eligible."
    );
  } catch (err) {
    return next(err);
  }
}

export async function verifyOtpController(req, res, next) {
  try {
    const result = await verifyOtpChallenge({
      ...req.validatedBody,
      requestId: req.requestId,
    });

    res.cookie(USER_COOKIE_NAME, result.token, cookieOptions(result.ttlMs));

    return sendSuccess(
      res,
      {
        user: result.user,
        isNewUser: result.isNewUser,
      },
      result.isNewUser ? "Registration completed." : "Signed in successfully."
    );
  } catch (err) {
    return next(err);
  }
}

export async function logoutController(req, res, next) {
  try {
    await revokeUserSession(req.userSessionId);
    res.clearCookie(USER_COOKIE_NAME, { path: "/" });
    return sendSuccess(res, {}, "Signed out successfully.");
  } catch (err) {
    return next(err);
  }
}

export async function meController(req, res) {
  return sendSuccess(res, {
    user: {
      id: req.user._id,
      name: req.user.name,
      mobile: req.user.mobile,
      email: req.user.email || null,
      cityId: req.user.cityId || null,
      accountStatus: req.user.accountStatus,
      createdAt: req.user.createdAt,
    },
  });
}
