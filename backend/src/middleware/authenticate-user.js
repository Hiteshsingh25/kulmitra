import { Session } from "../models/Session.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/errors.js";
import { verifyUserToken } from "../utils/tokens.js";

export const USER_COOKIE_NAME = "km_user_session";

async function resolveSessionUser(req) {
  const cookieToken = req.cookies?.[USER_COOKIE_NAME];
  const authHeader = req.headers.authorization;
  const bearerToken =
    typeof authHeader === "string" && authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;

  const token = cookieToken || bearerToken;
  if (!token) {
    return { error: new AppError(401, "UNAUTHORIZED", "Authentication required.") };
  }

  const payload = verifyUserToken(token);
  if (!payload) {
    return { error: new AppError(401, "UNAUTHORIZED", "Invalid or expired session.") };
  }

  const session = await Session.findOne({
    sessionId: payload.sid,
    subjectType: "user",
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  }).lean();

  if (!session) {
    return {
      error: new AppError(401, "UNAUTHORIZED", "Session has expired or was signed out."),
    };
  }

  const user = await User.findById(session.subjectId).lean();
  if (!user) {
    return { error: new AppError(401, "UNAUTHORIZED", "Account no longer exists.") };
  }

  if (user.accountStatus === "suspended") {
    return {
      error: new AppError(
        403,
        "ACCOUNT_SUSPENDED",
        "Your account is currently suspended. Please contact KulMitra support."
      ),
    };
  }

  return { user, sessionId: session.sessionId, error: null };
}

export async function authenticateUser(req, _res, next) {
  try {
    const { user, sessionId, error } = await resolveSessionUser(req);
    if (error) return next(error);

    req.user = user;
    req.userSessionId = sessionId;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function optionalAuthenticateUser(req, _res, next) {
  try {
    const { user, sessionId, error } = await resolveSessionUser(req);
    if (!error && user) {
      req.user = user;
      req.userSessionId = sessionId;
    }
    return next();
  } catch {
    return next();
  }
}
