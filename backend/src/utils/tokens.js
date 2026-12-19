import crypto from "node:crypto";
import { env } from "../config/env.js";

function base64UrlEncode(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64url");
}

function base64UrlDecode(str) {
  return JSON.parse(Buffer.from(str, "base64url").toString("utf8"));
}

function signPayload(payload, secret) {
  const encoded = base64UrlEncode(payload);
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const payload = base64UrlDecode(encoded);
    if (!payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function issueUserToken({ sessionId, userId, ttlMs }) {
  return signPayload(
    {
      sid: sessionId,
      sub: String(userId),
      typ: "user",
      exp: Date.now() + ttlMs,
    },
    env.jwtSecret
  );
}

export function verifyUserToken(token) {
  const payload = verifyToken(token, env.jwtSecret);
  if (!payload || payload.typ !== "user") return null;
  return payload;
}

export function issueAdminToken({ sessionId, adminId, ttlMs }) {
  return signPayload(
    {
      sid: sessionId,
      sub: String(adminId),
      typ: "admin",
      exp: Date.now() + ttlMs,
    },
    env.adminSessionSecret
  );
}

export function verifyAdminToken(token) {
  const payload = verifyToken(token, env.adminSessionSecret);
  if (!payload || payload.typ !== "admin") return null;
  return payload;
}

export function hashOtp(challengeId, otp) {
  return crypto
    .createHmac("sha256", env.jwtSecret)
    .update(`${challengeId}:${otp}`)
    .digest("hex");
}
