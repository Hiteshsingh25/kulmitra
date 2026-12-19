import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "../..");

dotenv.config({ path: path.join(backendRoot, ".env") });

function isWeakSecret(secret) {
  if (!secret || secret.length < 24) return true;
  if (secret.includes("replace_with")) return true;
  return false;
}

export function loadEnv() {
  const nodeEnv = process.env.NODE_ENV || "development";
  const isProd = nodeEnv === "production";
  const isVercel = Boolean(process.env.VERCEL);

  const jwtSecret =
    process.env.JWT_SECRET ||
    (isProd ? "" : "dev_only_user_jwt_secret_change_before_prod_32ch");
  const adminSessionSecret =
    process.env.ADMIN_SESSION_SECRET ||
    (isProd ? "" : "dev_only_admin_session_secret_change_before_prod_32ch");

  const missingProdConfig = [];
  if (isProd) {
    if (!process.env.MONGODB_URI) {
      missingProdConfig.push("MONGODB_URI");
    }
    if (isWeakSecret(jwtSecret)) {
      missingProdConfig.push("JWT_SECRET");
    }
    if (isWeakSecret(adminSessionSecret) || adminSessionSecret === jwtSecret) {
      missingProdConfig.push("ADMIN_SESSION_SECRET");
    }
  }

  const vercelOrigins = [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]
    .filter(Boolean)
    .map((host) => (host.startsWith("http") ? host : `https://${host}`));

  const parsedClientUrls = (process.env.CLIENT_URL || "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const parsedAdminUrls = (process.env.ADMIN_URL || "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const defaultUploadDir = isVercel
    ? "/tmp/kulmitr-uploads"
    : path.resolve(backendRoot, process.env.UPLOAD_DIR || "uploads");

  return {
    port: Number(process.env.PORT || 5000),
    nodeEnv,
    isProd,
    isTest: nodeEnv === "test",
    isVercel,
    missingProdConfig,
    mongodbUri: process.env.MONGODB_URI || (isProd ? "" : "mongodb://127.0.0.1:27017/kulmitr"),
    jwtSecret,
    adminSessionSecret,
    clientUrls: [...new Set([...parsedClientUrls, ...vercelOrigins])],
    adminUrls: [...new Set([...parsedAdminUrls, ...vercelOrigins])],
    otpProvider: process.env.OTP_PROVIDER || (isProd ? "" : "mock"),
    otpApiKey: process.env.OTP_API_KEY || "",
    otpSenderId: process.env.OTP_SENDER_ID || "",
    devMockOtp: process.env.DEV_MOCK_OTP || "123456",
    uploadProvider: process.env.UPLOAD_PROVIDER || "local",
    uploadDir: process.env.UPLOAD_DIR
      ? path.resolve(backendRoot, process.env.UPLOAD_DIR)
      : defaultUploadDir,
    notificationProvider: process.env.NOTIFICATION_PROVIDER || "console",
    defaultTimezone: process.env.DEFAULT_TIMEZONE || "Asia/Kolkata",
    cookieSecure:
      process.env.COOKIE_SECURE === "true" ||
      (isProd && process.env.COOKIE_SECURE !== "false"),
  };
}

export const env = loadEnv();
