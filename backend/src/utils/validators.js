import mongoose from "mongoose";

export function normalizeMobile(input, defaultCountryCode = "+91") {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  let normalized = trimmed.replace(/[\s()-]/g, "");
  if (!normalized.startsWith("+")) {
    const digitsOnly = normalized.replace(/\D/g, "");
    if (digitsOnly.length === 10 && /^[6-9]/.test(digitsOnly)) {
      normalized = `${defaultCountryCode}${digitsOnly}`;
    } else if (digitsOnly.length >= 7 && digitsOnly.length <= 15) {
      normalized = `+${digitsOnly}`;
    } else {
      return null;
    }
  } else {
    const rest = normalized.slice(1).replace(/\D/g, "");
    if (rest.length < 7 || rest.length > 15) return null;
    normalized = `+${rest}`;
  }

  // Strict check for +91 Indian numbers
  if (normalized.startsWith("+91")) {
    const national = normalized.slice(3);
    if (!/^[6-9]\d{9}$/.test(national)) {
      return null;
    }
  }

  return normalized;
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

/**
 * Strips potentially dangerous HTML tags/scripts from plain or rich text fields.
 */
export function sanitizeText(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/<\/?[^>]+(>|$)/g, "")
    .trim();
}

export function parsePagination(query, defaultLimit = 20, maxLimit = 100) {
  const pageRaw = Number.parseInt(String(query.page || "1"), 10);
  const limitRaw = Number.parseInt(String(query.limit || String(defaultLimit)), 10);
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1;
  const limit =
    Number.isFinite(limitRaw) && limitRaw >= 1
      ? Math.min(limitRaw, maxLimit)
      : defaultLimit;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}
