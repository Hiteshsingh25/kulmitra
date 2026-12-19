import { Session } from "../models/Session.js";
import { SuperAdmin } from "../models/SuperAdmin.js";
import { AppError } from "../utils/errors.js";
import { verifyAdminToken } from "../utils/tokens.js";

export const ADMIN_COOKIE_NAME = "km_admin_session";

export async function authenticateSuperAdmin(req, _res, next) {
  try {
    const cookieToken = req.cookies?.[ADMIN_COOKIE_NAME];
    const authHeader = req.headers.authorization;
    const bearerToken =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null;

    const token = cookieToken || bearerToken;
    if (!token) {
      return next(
        new AppError(401, "ADMIN_UNAUTHORIZED", "Super Admin authentication required.")
      );
    }

    const payload = verifyAdminToken(token);
    if (!payload) {
      return next(
        new AppError(401, "ADMIN_UNAUTHORIZED", "Invalid or expired admin session.")
      );
    }

    const session = await Session.findOne({
      sessionId: payload.sid,
      subjectType: "admin",
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }).lean();

    if (!session) {
      return next(
        new AppError(401, "ADMIN_UNAUTHORIZED", "Admin session has expired or was logged out.")
      );
    }

    const admin = await SuperAdmin.findById(session.subjectId)
      .select("_id username isEnabled lastLoginAt createdAt")
      .lean();

    if (!admin || !admin.isEnabled) {
      return next(
        new AppError(403, "ADMIN_DISABLED", "Super Admin account is disabled.")
      );
    }

    req.superAdmin = admin;
    req.adminSessionId = session.sessionId;
    return next();
  } catch (err) {
    return next(err);
  }
}
