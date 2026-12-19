export class AppError extends Error {
  constructor(statusCode, code, message, errors = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
  }
}

export function sendSuccess(res, data = {}, message = "Request completed.", statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendList(res, data, pagination, message = "Request completed.") {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination,
  });
}

export function sendError(res, statusCode, code, message, errors = undefined) {
  const payload = {
    success: false,
    message,
    code,
  };
  if (errors && errors.length > 0) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
}
