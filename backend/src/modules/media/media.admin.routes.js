import { Router } from "express";
import multer from "multer";
import { inspectMediaBuffer, storageProvider } from "../../config/storage.js";
import { Category } from "../../models/Category.js";
import { MediaAsset } from "../../models/MediaAsset.js";
import { Service } from "../../models/Service.js";
import { WebsitePage } from "../../models/WebsitePage.js";
import { WebsiteSettings } from "../../models/WebsiteSettings.js";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { recordAuditEvent } from "../../utils/audit.js";
import { AppError, sendList, sendSuccess } from "../../utils/errors.js";
import {
  escapeRegex,
  isValidObjectId,
  parsePagination,
  sanitizeText,
} from "../../utils/validators.js";
import { ensureWebsiteDefaults } from "../website/website.routes.js";

const MAX_UPLOAD_CAP_BYTES = 35 * 1024 * 1024;

const mediaUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_CAP_BYTES,
    files: 5,
  },
});

const router = Router();
router.use(authenticateSuperAdmin);

router.get("/", async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 24, 100);
    const filter = {};
    if (
      req.query.fileType &&
      ["image", "video"].includes(String(req.query.fileType))
    ) {
      filter.fileType = String(req.query.fileType);
    }
    if (req.query.q && String(req.query.q).trim()) {
      const regex = new RegExp(escapeRegex(String(req.query.q).trim()), "i");
      filter.$or = [{ originalFilename: regex }, { altText: regex }];
    }

    const [items, total] = await Promise.all([
      MediaAsset.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      MediaAsset.countDocuments(filter),
    ]);

    return sendList(res, items, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    return next(err);
  }
});

router.post(
  "/upload",
  mediaUploadMiddleware.array("files", 5),
  async (req, res, next) => {
    try {
      const files = req.files;
      if (!Array.isArray(files) || files.length === 0) {
        return next(
          new AppError(400, "NO_FILES", "Please select at least one media file.")
        );
      }

      await ensureWebsiteDefaults();
      const settings = await WebsiteSettings.findOne({
        singletonKey: "MAIN_WEBSITE_SETTINGS",
      }).lean();
      const limits = settings?.mediaLimits || {};
      const imgMaxBytes = (limits.imageMaxSizeMb || 5) * 1024 * 1024;
      const imgMinWidth = limits.imageMinWidthPx ?? 800;
      const vidMaxBytes = (limits.videoMaxSizeMb || 30) * 1024 * 1024;
      const vidMaxSec = limits.videoMaxDurationSec || 30;
      const allowedImages = new Set(
        limits.imageAllowedFormats || ["image/jpeg", "image/png", "image/webp"]
      );
      const allowedVideos = new Set(
        limits.videoAllowedFormats || ["video/mp4", "video/webm"]
      );

      const inspected = [];
      for (const file of files) {
        const check = inspectMediaBuffer(file.buffer, file.mimetype);
        if (!check.valid) {
          throw new AppError(400, "INVALID_MEDIA_FILE", check.reason);
        }

        if (check.fileType === "image") {
          if (!allowedImages.has(check.mimeType)) {
            throw new AppError(
              400,
              "DISALLOWED_FORMAT",
              `Image format ${check.mimeType} is disabled in website media settings.`
            );
          }
          if (file.size > imgMaxBytes) {
            throw new AppError(
              400,
              "IMAGE_TOO_LARGE",
              `Image "${file.originalname}" exceeds the ${limits.imageMaxSizeMb || 5} MB limit.`
            );
          }
          if (
            imgMinWidth > 0 &&
            typeof check.width === "number" &&
            check.width < imgMinWidth
          ) {
            throw new AppError(
              400,
              "IMAGE_DIMENSIONS_TOO_SMALL",
              `Image "${file.originalname}" is ${check.width}px wide; minimum configured width is ${imgMinWidth}px.`
            );
          }
        } else {
          if (!allowedVideos.has(check.mimeType)) {
            throw new AppError(
              400,
              "DISALLOWED_FORMAT",
              `Video format ${check.mimeType} is disabled in website media settings.`
            );
          }
          if (file.size > vidMaxBytes) {
            throw new AppError(
              400,
              "VIDEO_TOO_LARGE",
              `Video "${file.originalname}" exceeds the ${limits.videoMaxSizeMb || 30} MB limit.`
            );
          }
          if (
            typeof check.duration === "number" &&
            check.duration > vidMaxSec
          ) {
            throw new AppError(
              400,
              "VIDEO_TOO_LONG",
              `Video "${file.originalname}" is ${check.duration}s long; maximum allowed duration is ${vidMaxSec}s.`
            );
          }
        }

        inspected.push({ file, check });
      }

      const altText = sanitizeText(String(req.body?.altText || ""));
      const created = [];

      for (const { file, check } of inspected) {
        const saved = await storageProvider.saveMediaFile(
          file.buffer,
          check.mimeType
        );
        const asset = await MediaAsset.create({
          url: saved.url,
          storageKey: saved.storageKey,
          originalFilename: sanitizeText(file.originalname || "media"),
          mimeType: check.mimeType,
          fileType: check.fileType,
          fileSize: file.size,
          width: check.width,
          height: check.height,
          duration: check.duration,
          altText,
          uploadedByAdminId: req.superAdmin._id,
        });
        created.push(asset.toObject());
      }

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "MEDIA_UPLOADED",
        entityType: "media_asset",
        entityId: String(created[0]._id),
        requestId: req.requestId,
        afterSummary: { count: created.length },
      });

      return sendSuccess(
        res,
        { assets: created },
        `${created.length} media file(s) uploaded.`,
        201
      );
    } catch (err) {
      return next(err);
    }
  }
);

router.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new AppError(400, "INVALID_ID", "Invalid media ID."));
    }
    const asset = await MediaAsset.findById(req.params.id);
    if (!asset) {
      return next(new AppError(404, "NOT_FOUND", "Media asset not found."));
    }

    // Check if URL is currently referenced by pages, settings, services, or categories
    const [pages, settings, servicesCount, categoriesCount] = await Promise.all([
      WebsitePage.find({})
        .select("draftConfig publishedConfig")
        .lean(),
      WebsiteSettings.findOne({ singletonKey: "MAIN_WEBSITE_SETTINGS" }).lean(),
      Service.countDocuments({ imageUrl: asset.url }),
      Category.countDocuments({ imageUrl: asset.url }),
    ]);

    const serializedConfig = JSON.stringify({ pages, settings });
    if (
      servicesCount > 0 ||
      categoriesCount > 0 ||
      serializedConfig.includes(asset.url)
    ) {
      return next(
        new AppError(
          409,
          "MEDIA_IN_USE",
          "Cannot delete media that is currently used in a website page, setting, service, or category."
        )
      );
    }

    await storageProvider.deleteObject(asset.storageKey);
    await asset.deleteOne();

    await recordAuditEvent({
      actorType: "admin",
      actorId: req.superAdmin._id,
      action: "MEDIA_DELETED",
      entityType: "media_asset",
      entityId: String(asset._id),
      requestId: req.requestId,
      beforeSummary: { filename: asset.originalFilename, url: asset.url },
    });

    return sendSuccess(res, {}, "Media asset deleted.");
  } catch (err) {
    return next(err);
  }
});

export default router;
