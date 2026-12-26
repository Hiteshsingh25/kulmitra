import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { env } from "../../config/env.js";
import { otpProvider } from "../../config/otp-provider.js";
import { OtpChallenge } from "../../models/OtpChallenge.js";
import { Session } from "../../models/Session.js";
import { User } from "../../models/User.js";
import { AppError } from "../../utils/errors.js";
import { recordAuditEvent } from "../../utils/audit.js";
import { hashOtp, issueUserToken } from "../../utils/tokens.js";
import { normalizeMobile, sanitizeText } from "../../utils/validators.js";

const OTP_EXPIRY_SECONDS = 300;
const RESEND_COOLDOWN_SECONDS = 30;
const MAX_OTP_ATTEMPTS = 5;
const MOBILE_WINDOW_MS = 15 * 60 * 1000;
const MAX_CHALLENGES_PER_MOBILE_WINDOW = 5;
const USER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function formatUserDto(user) {
  return {
    id: user._id,
    name: user.name,
    mobile: user.mobile,
    email: user.email || null,
    cityId: user.cityId || null,
    accountStatus: user.accountStatus,
    createdAt: user.createdAt,
  };
}

async function createUserSessionResponse(user, { isNewUser = false } = {}) {
  const now = new Date();
  const sessionId = `usr_${crypto.randomUUID()}`;
  const sessionExpiresAt = new Date(now.getTime() + USER_SESSION_TTL_MS);

  await Session.create({
    sessionId,
    subjectType: "user",
    subjectId: user._id,
    expiresAt: sessionExpiresAt,
  });

  const token = issueUserToken({
    sessionId,
    userId: user._id,
    ttlMs: USER_SESSION_TTL_MS,
  });

  return {
    token,
    ttlMs: USER_SESSION_TTL_MS,
    isNewUser,
    user: formatUserDto(user),
  };
}

export async function requestOtpChallenge({ mobile }) {
  const normalized = normalizeMobile(mobile);
  if (!normalized) {
    throw new AppError(400, "INVALID_MOBILE", "Please enter a valid mobile number.");
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() - MOBILE_WINDOW_MS);

  const recentCount = await OtpChallenge.countDocuments({
    mobile: normalized,
    createdAt: { $gte: windowStart },
  });
  if (recentCount >= MAX_CHALLENGES_PER_MOBILE_WINDOW) {
    throw new AppError(
      429,
      "OTP_RATE_LIMITED",
      "Too many OTP requests for this mobile number. Please try again later."
    );
  }

  const latestActive = await OtpChallenge.findOne({
    mobile: normalized,
    consumedAt: null,
    expiresAt: { $gt: now },
  })
    .sort({ createdAt: -1 })
    .lean();

  if (latestActive && latestActive.resendAvailableAt > now) {
    const waitSeconds = Math.ceil(
      (latestActive.resendAvailableAt.getTime() - now.getTime()) / 1000
    );
    throw new AppError(
      429,
      "OTP_RESEND_COOLDOWN",
      `Please wait ${waitSeconds} seconds before requesting another OTP.`
    );
  }

  const challengeId = `otp_${crypto.randomUUID()}`;
  const otp =
    !env.isProd && env.otpProvider === "mock"
      ? env.devMockOtp
      : String(crypto.randomInt(100000, 1000000));

  const otpHash = hashOtp(challengeId, otp);
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_SECONDS * 1000);
  const resendAvailableAt = new Date(now.getTime() + RESEND_COOLDOWN_SECONDS * 1000);

  await OtpChallenge.create({
    challengeId,
    mobile: normalized,
    otpHash,
    attempts: 0,
    maxAttempts: MAX_OTP_ATTEMPTS,
    expiresAt,
    resendAvailableAt,
  });

  try {
    await otpProvider.sendOtp({ mobile: normalized, otp });
  } catch (err) {
    // Clean up undelivered challenge so retries aren't blocked by cooldown/rate limits
    await OtpChallenge.deleteOne({ challengeId }).catch(() => {});
    throw err;
  }

  return {
    challengeId,
    expiresIn: OTP_EXPIRY_SECONDS,
    resendAfter: RESEND_COOLDOWN_SECONDS,
    ...(otpProvider.isMock && !env.isProd
      ? {
          developmentMode: true,
          devNote: `Development OTP provider active. Use configured dev OTP (${env.devMockOtp}).`,
        }
      : {}),
  };
}

export async function verifyOtpChallenge({
  challengeId,
  mobile,
  otp,
  name,
  requestId,
}) {
  const normalized = normalizeMobile(mobile);
  if (!normalized) {
    throw new AppError(400, "INVALID_MOBILE", "Please enter a valid mobile number.");
  }

  const challenge = await OtpChallenge.findOne({
    challengeId,
    mobile: normalized,
  });

  if (!challenge) {
    throw new AppError(400, "INVALID_OTP_CHALLENGE", "Verification challenge not found.");
  }

  if (challenge.consumedAt) {
    throw new AppError(400, "OTP_ALREADY_USED", "This OTP has already been used.");
  }

  const now = new Date();
  if (challenge.expiresAt <= now) {
    throw new AppError(400, "OTP_EXPIRED", "OTP has expired. Please request a new code.");
  }

  if (challenge.attempts >= challenge.maxAttempts) {
    throw new AppError(
      429,
      "OTP_ATTEMPTS_EXCEEDED",
      "Maximum verification attempts exceeded. Please request a new OTP."
    );
  }

  const candidateHash = hashOtp(challengeId, otp);
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(challenge.otpHash, "hex");
  const matches = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!matches) {
    challenge.attempts += 1;
    await challenge.save();
    const remaining = Math.max(0, challenge.maxAttempts - challenge.attempts);
    throw new AppError(
      400,
      "INVALID_OTP",
      remaining > 0
        ? `Invalid OTP code. ${remaining} attempt(s) remaining.`
        : "Maximum verification attempts exceeded. Please request a new OTP."
    );
  }

  challenge.consumedAt = now;
  await challenge.save();

  let user = await User.findOne({ mobile: normalized });
  let isNewUser = false;

  if (!user) {
    isNewUser = true;
    user = await User.create({
      mobile: normalized,
      name: name ? sanitizeText(name) : "",
      accountStatus: "active",
    });

    await recordAuditEvent({
      actorType: "user",
      actorId: user._id,
      action: "USER_REGISTERED",
      entityType: "user",
      entityId: user._id,
      requestId,
      afterSummary: { mobileMasked: `${normalized.slice(0, 4)}****${normalized.slice(-2)}` },
    });
  } else if (user.accountStatus === "suspended") {
    throw new AppError(
      403,
      "ACCOUNT_SUSPENDED",
      "Your account is suspended. Please contact KulMitra support."
    );
  } else if (name && !user.name) {
    user.name = sanitizeText(name);
    await user.save();
  }

  return createUserSessionResponse(user, { isNewUser });
}

export async function registerWithPassword({
  mobile,
  password,
  name,
  email,
  requestId,
}) {
  const normalized = normalizeMobile(mobile);
  if (!normalized) {
    throw new AppError(400, "INVALID_MOBILE", "Please enter a valid mobile number.");
  }

  const existing = await User.findOne({ mobile: normalized }).lean();
  if (existing) {
    throw new AppError(
      409,
      "ACCOUNT_EXISTS",
      "An account with this mobile number already exists. Please sign in instead."
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    mobile: normalized,
    name: name ? sanitizeText(name) : "",
    email: email && email.trim() ? email.trim().toLowerCase() : undefined,
    passwordHash,
    accountStatus: "active",
  });

  await recordAuditEvent({
    actorType: "user",
    actorId: user._id,
    action: "USER_REGISTERED",
    entityType: "user",
    entityId: user._id,
    requestId,
    afterSummary: {
      method: "password",
      mobileMasked: `${normalized.slice(0, 4)}****${normalized.slice(-2)}`,
    },
  });

  return createUserSessionResponse(user, { isNewUser: true });
}

export async function loginWithPassword({ mobile, password }) {
  const normalized = normalizeMobile(mobile);
  if (!normalized) {
    throw new AppError(400, "INVALID_MOBILE", "Please enter a valid mobile number.");
  }

  const user = await User.findOne({ mobile: normalized }).select("+passwordHash");
  if (!user) {
    throw new AppError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid mobile number or password."
    );
  }

  if (!user.passwordHash) {
    throw new AppError(
      400,
      "PASSWORD_NOT_SET",
      "This account does not have a password set yet. Please sign in using OTP or register with a new number."
    );
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid mobile number or password."
    );
  }

  if (user.accountStatus === "suspended") {
    throw new AppError(
      403,
      "ACCOUNT_SUSPENDED",
      "Your account is suspended. Please contact KulMitra support."
    );
  }

  return createUserSessionResponse(user, { isNewUser: false });
}

export async function setUserPassword({ userId, password }) {
  const passwordHash = await bcrypt.hash(password, 10);
  await User.updateOne({ _id: userId }, { $set: { passwordHash } });
}

export async function revokeUserSession(sessionId) {
  if (!sessionId) return;
  await Session.updateOne(
    { sessionId, subjectType: "user", revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}
