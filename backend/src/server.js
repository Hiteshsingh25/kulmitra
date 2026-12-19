import express from "express";
import { createApp } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
let dbReadyPromise = null;

function ensureDbConnected() {
  if (!dbReadyPromise) {
    dbReadyPromise = connectDatabase().catch((err) => {
      dbReadyPromise = null;
      throw err;
    });
  }
  return dbReadyPromise;
}

app.use(async (_req, _res, next) => {
  try {
    await ensureDbConnected();
    return next();
  } catch (err) {
    return next(err);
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
} else {
  app.listen(env.port, () => {
    console.info(`KulMitr backend ready for Vercel on port ${env.port}`);
  });
}

export default app;
