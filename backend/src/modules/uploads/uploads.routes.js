import { Router } from "express";
import multer from "multer";
import {
  inspectImageBuffer,
  inspectVideoBuffer,
  storageProvider,
} from "../../config/storage.js";
import { Upload } from "../../models/Upload.js";
import { WebsiteSettings } from "../../models/WebsiteSettings.js";
import { Session } from "../../models/Session.js";
import { SuperAdmin } from "../../models/SuperAdmin.js";
import { User } from "../../models/User.js";
import { ADMIN_COOKIE_NAME } from "../../middleware/authenticate-super-admin.js";
import { USER_COOKIE_NAME } from "../../middleware/authenticate-user.js";
import { AppError, sendSuccess } from "../../utils/errors.js";
import { verifyAdminToken, verifyUserToken } from "../../utils/tokens.js";
import { isValidObjectId } from "../../utils/validators.js";

const MAX_MULTER_SIZE_BYTES = 35 * 1024 * 1024;
const MAX_FILES_PER_REQUEST = 15;

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_MULTER_SIZE_BYTES,
    files: MAX_FILES_PER_REQUEST,
  },
});

async function authenticateUserOrAdmin(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    const bearer =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null;

    const adminCookie = req.cookies?.[ADMIN_COOKIE_NAME];
    const adminToken = adminCookie || bearer;
    if (adminToken) {
      const adminPayload = verifyAdminToken(adminToken);
      if (adminPayload) {
        const session = await Session.findOne({
          sessionId: adminPayload.sid,
          subjectType: "admin",
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        }).lean();
        if (session) {
          const admin = await SuperAdmin.findById(session.subjectId).lean();
          if (admin && admin.isEnabled) {
            req.actor = { type: "admin", id: admin._id };
            return next();
          }
        }
      }
    }

    const userCookie = req.cookies?.[USER_COOKIE_NAME];
    const userToken = userCookie || bearer;
    if (userToken) {
      const userPayload = verifyUserToken(userToken);
      if (userPayload) {
        const session = await Session.findOne({
          sessionId: userPayload.sid,
          subjectType: "user",
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        }).lean();
        if (session) {
          const user = await User.findById(session.subjectId).lean();
          if (user && user.accountStatus === "active") {
            req.actor = { type: "user", id: user._id };
            return next();
          }
          if (user && user.accountStatus === "suspended") {
            return next(
              new AppError(403, "ACCOUNT_SUSPENDED", "Suspended users cannot upload images.")
            );
          }
        }
      }
    }

    return next(new AppError(401, "UNAUTHORIZED", "Authentication required to upload files."));
  } catch (err) {
    return next(err);
  }
}

const router = Router();

router.post(
  "/property-images",
  authenticateUserOrAdmin,
  uploadMiddleware.array("images", MAX_FILES_PER_REQUEST),
  async (req, res, next) => {
    try {
      const files = req.files;
      if (!Array.isArray(files) || files.length === 0) {
        return next(
          new AppError(400, "NO_FILES", "Please select at least one image file to upload.")
        );
      }

      const settingsDoc = await WebsiteSettings.findOne({
        singletonKey: "MAIN_WEBSITE_SETTINGS",
      }).lean();
      const maxMb = settingsDoc?.mediaLimits?.imageMaxSizeMb || 5;
      const allowedFormats = settingsDoc?.mediaLimits?.imageAllowedFormats?.length
        ? settingsDoc.mediaLimits.imageAllowedFormats
        : ["image/jpeg", "image/png", "image/webp"];

      const inspected = files.map((file) => {
        if (file.size > maxMb * 1024 * 1024) {
          throw new AppError(
            400,
            "FILE_TOO_LARGE",
            `Image "${file.originalname}" exceeds maximum allowed size of ${maxMb} MB.`
          );
        }
        const check = inspectImageBuffer(file.buffer, file.mimetype);
        if (!check.valid) {
          throw new AppError(400, "INVALID_IMAGE_FILE", check.reason);
        }
        if (!allowedFormats.includes(check.mimeType)) {
          throw new AppError(
            400,
            "UNSUPPORTED_FORMAT",
            `Image format "${check.mimeType}" is currently disabled in Website Settings.`
          );
        }
        return { file, check };
      });

      const createdUploads = [];
      for (const { file, check } of inspected) {
        const saved = await storageProvider.savePropertyImage(
          file.buffer,
          check.mimeType
        );
        const doc = await Upload.create({
          uploadedByType: req.actor.type,
          uploadedById: req.actor.id,
          storageKey: saved.storageKey,
          url: saved.url,
          fileType: "image",
          mimeType: check.mimeType,
          sizeBytes: file.size,
          width: check.width,
          height: check.height,
        });
        createdUploads.push({
          uploadId: doc._id,
          url: doc.url,
          storageKey: doc.storageKey,
          fileType: "image",
          mimeType: doc.mimeType,
          sizeBytes: doc.sizeBytes,
        });
      }

      return sendSuccess(
        res,
        { uploads: createdUploads },
        `${createdUploads.length} image(s) uploaded successfully.`,
        201
      );
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  "/property-videos",
  authenticateUserOrAdmin,
  uploadMiddleware.array("videos", 2),
  async (req, res, next) => {
    try {
      const files = req.files;
      if (!Array.isArray(files) || files.length === 0) {
        return next(
          new AppError(400, "NO_FILES", "Please select a video file to upload.")
        );
      }

      const settingsDoc = await WebsiteSettings.findOne({
        singletonKey: "MAIN_WEBSITE_SETTINGS",
      }).lean();
      const maxMb = settingsDoc?.mediaLimits?.videoMaxSizeMb || 30;
      const allowedFormats = settingsDoc?.mediaLimits?.videoAllowedFormats?.length
        ? settingsDoc.mediaLimits.videoAllowedFormats
        : ["video/mp4", "video/webm"];

      const inspected = files.map((file) => {
        if (file.size > maxMb * 1024 * 1024) {
          throw new AppError(
            400,
            "FILE_TOO_LARGE",
            `Video "${file.originalname}" exceeds maximum allowed size of ${maxMb} MB.`
          );
        }
        const check = inspectVideoBuffer(file.buffer, file.mimetype);
        if (!check.valid) {
          throw new AppError(400, "INVALID_VIDEO_FILE", check.reason);
        }
        if (!allowedFormats.includes(check.mimeType)) {
          throw new AppError(
            400,
            "UNSUPPORTED_FORMAT",
            `Video format "${check.mimeType}" is currently disabled in Website Settings.`
          );
        }
        return { file, check };
      });

      const createdUploads = [];
      for (const { file, check } of inspected) {
        const saved = await storageProvider.saveObject(
          file.buffer,
          check.mimeType,
          "properties"
        );
        const doc = await Upload.create({
          uploadedByType: req.actor.type,
          uploadedById: req.actor.id,
          storageKey: saved.storageKey,
          url: saved.url,
          fileType: "video",
          mimeType: check.mimeType,
          sizeBytes: file.size,
          duration: check.duration,
        });
        createdUploads.push({
          uploadId: doc._id,
          url: doc.url,
          storageKey: doc.storageKey,
          fileType: "video",
          mimeType: doc.mimeType,
          sizeBytes: doc.sizeBytes,
          duration: doc.duration,
        });
      }

      return sendSuccess(
        res,
        { uploads: createdUploads },
        `${createdUploads.length} video(s) uploaded successfully.`,
        201
      );
    } catch (err) {
      return next(err);
    }
  }
);

router.delete("/:uploadId", authenticateUserOrAdmin, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.uploadId)) {
      return next(new AppError(400, "INVALID_ID", "Invalid upload ID."));
    }

    const uploadDoc = await Upload.findById(req.params.uploadId);
    if (!uploadDoc) {
      return next(new AppError(404, "NOT_FOUND", "Upload not found."));
    }

    const isOwner =
      uploadDoc.uploadedByType === req.actor.type &&
      String(uploadDoc.uploadedById) === String(req.actor.id);

    if (req.actor.type !== "admin" && !isOwner) {
      return next(
        new AppError(403, "FORBIDDEN", "You do not have permission to delete this upload.")
      );
    }

    await storageProvider.deleteObject(uploadDoc.storageKey);
    await uploadDoc.deleteOne();

    return sendSuccess(res, {}, "Upload deleted.");
  } catch (err) {
    return next(err);
  }
});

export default router;
