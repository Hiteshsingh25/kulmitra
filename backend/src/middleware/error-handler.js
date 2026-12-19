import { env } from "../config/env.js";
import { AppError, sendError } from "../utils/errors.js";

export function notFoundHandler(req, res) {
  return sendError(
    res,
    404,
    "NOT_FOUND",
    `Route ${req.method} ${req.originalUrl} not found.`
  );
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.errors);
  }

  if (err?.name === "MulterError") {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file exceeds maximum allowed size (5 MB)."
        : err.code === "LIMIT_FILE_COUNT"
          ? "Too many files uploaded at once (max 10)."
          : err.message;
    return sendError(res, 400, "UPLOAD_ERROR", message);
  }

  if (err?.code === 11000) {
    const duplicateFields = Object.keys(err.keyPattern || {});
    return sendError(
      res,
      409,
      "DUPLICATE_RECORD",
      `A record with the same ${duplicateFields.join(", ") || "value"} already exists.`
    );
  }

  if (err?.name === "ValidationError") {
    const errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(res, 400, "VALIDATION_ERROR", "Validation failed.", errors);
  }

  if (err?.name === "CastError") {
    return sendError(res, 400, "INVALID_ID", "Invalid resource identifier.");
  }

  if (!env.isTest) {
    console.error(`[${req.requestId || "no-req-id"}] Unhandled error:`, err);
  }

  return sendError(
    res,
    500,
    "INTERNAL_ERROR",
    env.isProd ? "An unexpected error occurred." : err.message || "Internal server error."
  );
}
