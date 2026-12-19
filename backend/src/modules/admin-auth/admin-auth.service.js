import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { Session } from "../../models/Session.js";
import { SuperAdmin } from "../../models/SuperAdmin.js";
import { recordAuditEvent } from "../../utils/audit.js";
import { AppError } from "../../utils/errors.js";
import { issueAdminToken } from "../../utils/tokens.js";

const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export async function loginSuperAdmin({ username, password, requestId }) {
  const normalizedUsername = username.trim().toLowerCase();
  const admin = await SuperAdmin.findOne({ username: normalizedUsername });

  if (!admin) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid username or password.");
  }

  if (!admin.isEnabled) {
    throw new AppError(403, "ADMIN_DISABLED", "Super Admin account is disabled.");
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid username or password.");
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  const sessionId = `adm_${crypto.randomUUID()}`;
  const expiresAt = new Date(Date.now() + ADMIN_SESSION_TTL_MS);

  await Session.create({
    sessionId,
    subjectType: "admin",
    subjectId: admin._id,
    expiresAt,
  });

  const token = issueAdminToken({
    sessionId,
    adminId: admin._id,
    ttlMs: ADMIN_SESSION_TTL_MS,
  });

  await recordAuditEvent({
    actorType: "admin",
    actorId: admin._id,
    action: "ADMIN_LOGIN",
    entityType: "super_admin",
    entityId: admin._id,
    requestId,
  });

  return {
    token,
    ttlMs: ADMIN_SESSION_TTL_MS,
    admin: {
      id: admin._id,
      username: admin.username,
      lastLoginAt: admin.lastLoginAt,
    },
  };
}

export async function logoutSuperAdmin(sessionId, adminId, requestId) {
  if (sessionId) {
    await Session.updateOne(
      { sessionId, subjectType: "admin", revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }
  if (adminId) {
    await recordAuditEvent({
      actorType: "admin",
      actorId: adminId,
      action: "ADMIN_LOGOUT",
      entityType: "super_admin",
      entityId: adminId,
      requestId,
    });
  }
}

export async function changeSuperAdminPassword({
  adminId,
  currentSessionId,
  currentPassword,
  newPassword,
  requestId,
}) {
  const admin = await SuperAdmin.findById(adminId);
  if (!admin || !admin.isEnabled) {
    throw new AppError(403, "ADMIN_DISABLED", "Super Admin account unavailable.");
  }

  const valid = await bcrypt.compare(currentPassword, admin.passwordHash);
  if (!valid) {
    throw new AppError(400, "INVALID_PASSWORD", "Current password is incorrect.");
  }

  if (currentPassword === newPassword) {
    throw new AppError(
      400,
      "PASSWORD_UNCHANGED",
      "New password must differ from current password."
    );
  }

  admin.passwordHash = await bcrypt.hash(newPassword, 12);
  await admin.save();

  // Revoke other admin sessions
  await Session.updateMany(
    {
      subjectType: "admin",
      subjectId: admin._id,
      sessionId: { $ne: currentSessionId },
      revokedAt: null,
    },
    { $set: { revokedAt: new Date() } }
  );

  await recordAuditEvent({
    actorType: "admin",
    actorId: admin._id,
    action: "ADMIN_PASSWORD_CHANGED",
    entityType: "super_admin",
    entityId: admin._id,
    requestId,
  });

  return { updated: true };
}
