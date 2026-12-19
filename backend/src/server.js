import express from "express";
import { createApp } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { AppError } from "./utils/errors.js";

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");

let dbReadyPromise = null;

function ensureDbConnected() {
  if (env.missingProdConfig.length > 0) {
    throw new AppError(
      503,
      "BACKEND_CONFIG_MISSING",
      `Production environment variables missing on backend service: ${env.missingProdConfig.join(", ")}.`
    );
  }
  if (!dbReadyPromise) {
    dbReadyPromise = connectDatabase().catch((err) => {
      dbReadyPromise = null;
      throw err;
    });
  }
  return dbReadyPromise;
}

app.use(async (req, res, next) => {
  if (
    req.path === "/api/v1/health" ||
    req.path === "/api/v1/openapi.json" ||
    req.path.startsWith("/api/v1/docs")
  ) {
    return next();
  }
  try {
    await ensureDbConnected();
    return next();
  } catch (err) {
    console.error("DB_CONNECT_ERR:", err?.name, err?.message);
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({
        success: false,
        code: err.code,
        message: err.message,
      });
    }
    return res.status(503).json({
      success: false,
      code: "DATABASE_UNAVAILABLE",
      message: "Database connection failed. Check MONGODB_URI and Atlas Network Access.",
    });
  }
});

app.use(createApp());

if (!process.env.VERCEL) {
  ensureDbConnected()
    .then(() => {
      app.listen(env.port, () => {
        console.info(`KulMitr backend listening on http://127.0.0.1:${env.port}`);
      });
    })
    .catch((err) => {
      console.error("Failed to start KulMitr backend:", err);
      process.exit(1);
    });
}

export default app;
