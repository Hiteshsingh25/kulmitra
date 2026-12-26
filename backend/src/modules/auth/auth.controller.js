import { env } from "../../config/env.js";
import { USER_COOKIE_NAME } from "../../middleware/authenticate-user.js";
import { sendSuccess } from "../../utils/errors.js";
import {
  loginWithPassword,
  registerWithPassword,
  requestOtpChallenge,
  revokeUserSession,
  setUserPassword,
  verifyOtpChallenge,
} from "./auth.service.js";

function isHttpsRequest(req) {
  if (req.secure) return true;
  const proto = req.headers["x-forwarded-proto"];
  if (typeof proto === "string" && proto.split(",")[0].trim() === "https") {
    return true;
  }
  return false;
}

function cookieOptions(req, ttlMs) {
  const secure =
    process.env.COOKIE_SECURE === "true"
      ? true
      : process.env.COOKIE_SECURE === "false"
        ? false
        : env.isProd && isHttpsRequest(req);

  return {
    httpOnly: true,
    sameSite: "lax",
    secure,
    ...(typeof ttlMs === "number" ? { maxAge: ttlMs } : {}),
    path: "/",
  };
}

export async function sendOtpController(req, res, next) {
  try {
    const result = await requestOtpChallenge(req.validatedBody);
    return sendSuccess(res, result, "OTP sent if the number is eligible.");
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

    res.cookie(USER_COOKIE_NAME, result.token, cookieOptions(req, result.ttlMs));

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

export async function registerPasswordController(req, res, next) {
  try {
    const result = await registerWithPassword({
      ...req.validatedBody,
      requestId: req.requestId,
    });

    res.cookie(USER_COOKIE_NAME, result.token, cookieOptions(req, result.ttlMs));

    return sendSuccess(
      res,
      {
        user: result.user,
        isNewUser: true,
      },
      "Registration completed.",
      201
    );
  } catch (err) {
    return next(err);
  }
}

export async function loginPasswordController(req, res, next) {
  try {
    const result = await loginWithPassword(req.validatedBody);

    res.cookie(USER_COOKIE_NAME, result.token, cookieOptions(req, result.ttlMs));

    return sendSuccess(
      res,
      {
        user: result.user,
        isNewUser: false,
      },
      "Signed in successfully."
    );
  } catch (err) {
    return next(err);
  }
}

export async function setPasswordController(req, res, next) {
  try {
    await setUserPassword({
      userId: req.user._id,
      password: req.validatedBody.password,
    });
    return sendSuccess(res, {}, "Password updated successfully.");
  } catch (err) {
    return next(err);
  }
}

export async function logoutController(req, res, next) {
  try {
    await revokeUserSession(req.userSessionId);
    res.clearCookie(USER_COOKIE_NAME, cookieOptions(req));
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
