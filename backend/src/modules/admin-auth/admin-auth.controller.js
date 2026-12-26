import { env } from "../../config/env.js";
import { ADMIN_COOKIE_NAME } from "../../middleware/authenticate-super-admin.js";
import { sendSuccess } from "../../utils/errors.js";
import {
  changeSuperAdminPassword,
  loginSuperAdmin,
  logoutSuperAdmin,
} from "./admin-auth.service.js";

function adminCookieOptions(req, ttlMs) {
  const proto = req.headers["x-forwarded-proto"];
  const isHttps =
    req.secure ||
    (typeof proto === "string" && proto.split(",")[0].trim() === "https");
  const secure =
    process.env.COOKIE_SECURE === "true"
      ? true
      : process.env.COOKIE_SECURE === "false"
        ? false
        : env.isProd && isHttps;

  return {
    httpOnly: true,
    sameSite: "lax",
    secure,
    ...(typeof ttlMs === "number" ? { maxAge: ttlMs } : {}),
    path: "/",
  };
}

export async function adminLoginController(req, res, next) {
  try {
    const result = await loginSuperAdmin({
      ...req.validatedBody,
      requestId: req.requestId,
    });

    res.cookie(ADMIN_COOKIE_NAME, result.token, adminCookieOptions(req, result.ttlMs));

    return sendSuccess(
      res,
      { admin: result.admin },
      "Super Admin signed in successfully."
    );
  } catch (err) {
    return next(err);
  }
}

export async function adminLogoutController(req, res, next) {
  try {
    await logoutSuperAdmin(req.adminSessionId, req.superAdmin._id, req.requestId);
    res.clearCookie(ADMIN_COOKIE_NAME, adminCookieOptions(req));
    return sendSuccess(res, {}, "Super Admin signed out.");
  } catch (err) {
    return next(err);
  }
}

export async function adminMeController(req, res) {
  return sendSuccess(res, {
    admin: {
      id: req.superAdmin._id,
      username: req.superAdmin.username,
      lastLoginAt: req.superAdmin.lastLoginAt,
      createdAt: req.superAdmin.createdAt,
    },
  });
}

export async function adminChangePasswordController(req, res, next) {
  try {
    await changeSuperAdminPassword({
      adminId: req.superAdmin._id,
      currentSessionId: req.adminSessionId,
      ...req.validatedBody,
      requestId: req.requestId,
    });
    return sendSuccess(res, {}, "Password updated successfully.");
  } catch (err) {
    return next(err);
  }
}
