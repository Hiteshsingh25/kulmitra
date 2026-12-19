import { AdminAuditLog } from "../models/AdminAuditLog.js";

const REDACTED_KEYS = new Set([
  "password",
  "passwordHash",
  "otp",
  "otpHash",
  "token",
  "secret",
]);

function redactObject(value, seen = new WeakSet()) {
  if (!value || typeof value !== "object") return value;
  if (
    value instanceof Date ||
    value instanceof RegExp ||
    Buffer.isBuffer(value) ||
    typeof value.toHexString === "function"
  ) {
    return value instanceof Date ? value : String(value);
  }
  if (seen.has(value)) return "[Circular]";
  seen.add(value);

  const plain = typeof value.toObject === "function" ? value.toObject() : value;
  if (Array.isArray(plain)) return plain.map((item) => redactObject(item, seen));
  const out = {};
  for (const [k, v] of Object.entries(plain)) {
    if (REDACTED_KEYS.has(k)) {
      out[k] = "[REDACTED]";
    } else if (v && typeof v === "object") {
      out[k] = redactObject(v, seen);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export async function recordAuditEvent({
  actorType,
  actorId,
  action,
  entityType,
  entityId,
  requestId = "",
  beforeSummary = null,
  afterSummary = null,
  reason = "",
}) {
  try {
    await AdminAuditLog.create({
      actorType,
      actorId: String(actorId),
      action,
      entityType,
      entityId: String(entityId),
      requestId,
      beforeSummary: redactObject(beforeSummary),
      afterSummary: redactObject(afterSummary),
      reason: String(reason || "").slice(0, 600),
    });
  } catch (err) {
    // Audit logging failure should be surfaced to stderr without crashing safe non-critical reads
    console.error("Audit log write failed:", err.message);
  }
}
