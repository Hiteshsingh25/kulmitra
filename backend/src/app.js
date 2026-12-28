import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import { openApiSpec } from "./config/openapi.js";
import { serveStoredUpload } from "./config/storage.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { requestIdMiddleware } from "./middleware/request-id.js";
import authRoutes from "./modules/auth/auth.routes.js";
import adminAuthRoutes from "./modules/admin-auth/admin-auth.routes.js";
import {
  adminCategoryRouter,
  publicCategoryRouter,
} from "./modules/categories/categories.routes.js";
import {
  adminLocationRouter,
  publicLocationRouter,
} from "./modules/locations/locations.routes.js";
import uploadsRoutes from "./modules/uploads/uploads.routes.js";
import publicPropertiesRoutes from "./modules/properties/properties.public.routes.js";
import userPropertiesRoutes from "./modules/properties/properties.user.routes.js";
import adminPropertiesRoutes from "./modules/properties/properties.admin.routes.js";
import {
  adminEnquiryRouter,
  publicContactRouter,
  publicEnquiryRouter,
} from "./modules/enquiries/enquiries.routes.js";
import { adminChatRouter, userChatRouter } from "./modules/chat/chat.routes.js";
import adminUsersRoutes from "./modules/users/users.admin.routes.js";
import {
  adminSiteContentRouter,
  publicSiteContentRouter,
} from "./modules/site-content/site-content.routes.js";
import {
  adminWebsiteRouter,
  publicWebsiteRouter,
} from "./modules/website/website.routes.js";
import {
  adminServicesRouter,
  publicServicesRouter,
} from "./modules/services/services.routes.js";
import {
  adminPropertyFormConfigRouter,
  publicPropertyFormConfigRouter,
} from "./modules/property-form-config/property-form-config.routes.js";
import adminMediaRouter from "./modules/media/media.admin.routes.js";
import {
  adminAnalyticsRouter,
  adminAuditLogRouter,
  adminDashboardRouter,
} from "./modules/analytics/analytics.admin.routes.js";
import { sendSuccess } from "./utils/errors.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(requestIdMiddleware);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  const allowedOrigins = new Set([...env.clientUrls, ...env.adminUrls]);
  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, { origin: true, credentials: true });
      }
      // Allow same-origin requests on custom domains or Vercel preview/production URLs
      const forwardedHost = req.headers["x-forwarded-host"];
      const host =
        (typeof forwardedHost === "string"
          ? forwardedHost.split(",")[0].trim()
          : "") || req.headers.host;
      if (host) {
        const forwardedProto = req.headers["x-forwarded-proto"];
        const proto =
          typeof forwardedProto === "string"
            ? forwardedProto.split(",")[0].trim()
            : req.protocol || "https";
        if (
          origin === `${proto}://${host}` ||
          origin === `https://${host}` ||
          origin === `http://${host}`
        ) {
          return callback(null, { origin: true, credentials: true });
        }
      }
      return callback(new Error("Origin not allowed by CORS policy."));
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false, limit: "1mb" }));

  // Serve local uploads safely, with MongoDB GridFS fallback across serverless instances
  if (env.uploadProvider === "local") {
    app.use(
      "/uploads",
      express.static(env.uploadDir, {
        fallthrough: true,
        setHeaders(res) {
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        },
      }),
      serveStoredUpload
    );
  }

  const v1 = express.Router();

  v1.get("/health", (_req, res) => {
    return sendSuccess(res, {
      status: env.missingProdConfig.length === 0 ? "ok" : "degraded",
      configured: env.missingProdConfig.length === 0,
      missingConfig: env.missingProdConfig,
      timestamp: new Date().toISOString(),
    });
  });

  v1.get("/openapi.json", (_req, res) => res.json(openApiSpec));
  v1.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // Public & User Auth
  v1.use("/auth", authRoutes);
  v1.use("/categories", publicCategoryRouter);
  v1.use("/locations", publicLocationRouter);
  v1.use("/properties", publicPropertiesRoutes);
  v1.use("/enquiries", publicEnquiryRouter);
  v1.use("/contact", publicContactRouter);
  v1.use("/site-content", publicSiteContentRouter);
  v1.use("/website", publicWebsiteRouter);
  v1.use("/services", publicServicesRouter);
  v1.use("/property-form-config", publicPropertyFormConfigRouter);

  // Regular User Area
  v1.use("/users", userPropertiesRoutes);
  v1.use("/chat", userChatRouter);

  // Uploads (User & Super Admin)
  v1.use("/uploads", uploadsRoutes);

  // Super Admin Area
  v1.use("/admin/auth", adminAuthRoutes);
  v1.use("/admin/dashboard", adminDashboardRouter);
  v1.use("/admin/users", adminUsersRoutes);
  v1.use("/admin/properties", adminPropertiesRoutes);
  v1.use("/admin/enquiries", adminEnquiryRouter);
  v1.use("/admin/chat", adminChatRouter);
  v1.use("/admin/categories", adminCategoryRouter);
  v1.use("/admin/locations", adminLocationRouter);
  v1.use("/admin/site-content", adminSiteContentRouter);
  v1.use("/admin/website", adminWebsiteRouter);
  v1.use("/admin/services", adminServicesRouter);
  v1.use("/admin/property-form-config", adminPropertyFormConfigRouter);
  v1.use("/admin/media", adminMediaRouter);
  v1.use("/admin/analytics", adminAnalyticsRouter);
  v1.use("/admin/audit-logs", adminAuditLogRouter);

  app.use("/api/v1", v1);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
