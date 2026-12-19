import { AppError } from "../utils/errors.js";

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));
      return next(new AppError(400, "VALIDATION_ERROR", "Validation failed.", errors));
    }
    req.validatedBody = parsed.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "query",
        message: issue.message,
      }));
      return next(new AppError(400, "VALIDATION_ERROR", "Invalid query parameters.", errors));
    }
    req.validatedQuery = parsed.data;
    return next();
  };
}
