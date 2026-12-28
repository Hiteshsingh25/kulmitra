import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { env } from "./env.js";

const EXTENSION_BY_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

function parseJpegDimensions(buffer) {
  let offset = 2;
  while (offset + 8 < buffer.length) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1];
    if (
      marker === 0xc0 ||
      marker === 0xc1 ||
      marker === 0xc2 ||
      marker === 0xc3
    ) {
      const height = buffer.readUInt16BE(offset + 5);
      const width = buffer.readUInt16BE(offset + 7);
      return { width, height };
    }
    if (marker === 0xd9 || marker === 0xda) break;
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (segmentLength < 2) break;
    offset += 2 + segmentLength;
  }
  return {};
}

function parseWebpDimensions(buffer) {
  if (buffer.length < 30) return {};
  const chunkHeader = buffer.subarray(12, 16).toString("ascii");
  if (chunkHeader === "VP8X" && buffer.length >= 30) {
    const width = 1 + buffer.readUIntLE(24, 3);
    const height = 1 + buffer.readUIntLE(27, 3);
    return { width, height };
  }
  if (chunkHeader === "VP8 " && buffer.length >= 30) {
    const width = buffer.readUInt16LE(26) & 0x3fff;
    const height = buffer.readUInt16LE(28) & 0x3fff;
    return { width, height };
  }
  if (chunkHeader === "VP8L" && buffer.length >= 25) {
    const bits = buffer.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { width, height };
  }
  return {};
}

/**
 * Inspects file magic bytes to confirm actual image format and extract dimensions
 * without executing native binaries.
 */
export function inspectImageBuffer(buffer, declaredMime) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return { valid: false, reason: "Invalid or empty file buffer." };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    if (
      declaredMime &&
      declaredMime !== "image/jpeg" &&
      declaredMime !== "image/jpg"
    ) {
      return { valid: false, reason: "MIME type mismatch for JPEG image." };
    }
    const dims = parseJpegDimensions(buffer);
    return {
      valid: true,
      fileType: "image",
      mimeType: "image/jpeg",
      ext: ".jpg",
      ...dims,
    };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    if (declaredMime && declaredMime !== "image/png") {
      return { valid: false, reason: "MIME type mismatch for PNG image." };
    }
    const width = buffer.length >= 24 ? buffer.readUInt32BE(16) : undefined;
    const height = buffer.length >= 24 ? buffer.readUInt32BE(20) : undefined;
    return {
      valid: true,
      fileType: "image",
      mimeType: "image/png",
      ext: ".png",
      width,
      height,
    };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    if (declaredMime && declaredMime !== "image/webp") {
      return { valid: false, reason: "MIME type mismatch for WebP image." };
    }
    const dims = parseWebpDimensions(buffer);
    return {
      valid: true,
      fileType: "image",
      mimeType: "image/webp",
      ext: ".webp",
      ...dims,
    };
  }

  return {
    valid: false,
    reason:
      "Unsupported file signature. Only JPEG, PNG, and WebP images are allowed.",
  };
}

function parseMp4DurationSeconds(buffer) {
  const idx = buffer.indexOf("mvhd");
  if (idx === -1 || idx + 24 >= buffer.length) return undefined;
  const version = buffer[idx + 4];
  if (version === 0 && idx + 24 < buffer.length) {
    const timescale = buffer.readUInt32BE(idx + 16);
    const duration = buffer.readUInt32BE(idx + 20);
    if (timescale > 0) return Math.round(duration / timescale);
  } else if (version === 1 && idx + 36 < buffer.length) {
    const timescale = buffer.readUInt32BE(idx + 24);
    const durationHigh = buffer.readUInt32BE(idx + 28);
    const durationLow = buffer.readUInt32BE(idx + 32);
    const duration = durationHigh * 2 ** 32 + durationLow;
    if (timescale > 0) return Math.round(duration / timescale);
  }
  return undefined;
}

export function inspectVideoBuffer(buffer, declaredMime) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return { valid: false, reason: "Invalid or empty video buffer." };
  }

  // MP4: ftyp box at offset 4..8
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    if (declaredMime && declaredMime !== "video/mp4") {
      return { valid: false, reason: "MIME type mismatch for MP4 video." };
    }
    const duration = parseMp4DurationSeconds(buffer);
    return {
      valid: true,
      fileType: "video",
      mimeType: "video/mp4",
      ext: ".mp4",
      duration,
    };
  }

  // WebM / Matroska: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    if (declaredMime && declaredMime !== "video/webm") {
      return { valid: false, reason: "MIME type mismatch for WebM video." };
    }
    return {
      valid: true,
      fileType: "video",
      mimeType: "video/webm",
      ext: ".webm",
    };
  }

  return {
    valid: false,
    reason: "Unsupported video signature. Only MP4 and WebM videos are allowed.",
  };
}

export function inspectMediaBuffer(buffer, declaredMime) {
  if (declaredMime && declaredMime.startsWith("video/")) {
    return inspectVideoBuffer(buffer, declaredMime);
  }
  const img = inspectImageBuffer(buffer, declaredMime);
  if (img.valid) return img;
  if (!declaredMime) {
    const vid = inspectVideoBuffer(buffer, "");
    if (vid.valid) return vid;
  }
  return img;
}

class LocalDiskStorageProvider {
  constructor(baseDir) {
    this.baseDir = baseDir;
  }

  getGridFsBucket() {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      return null;
    }
    return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: "uploads",
    });
  }

  async saveToGridFs(storageKey, buffer, mimeType) {
    const bucket = this.getGridFsBucket();
    if (!bucket) return false;

    await new Promise((resolve, reject) => {
      const uploadStream = bucket.openUploadStream(storageKey, {
        contentType: mimeType,
        metadata: { mimeType },
      });
      uploadStream.on("error", reject);
      uploadStream.on("finish", resolve);
      uploadStream.end(buffer);
    });
    return true;
  }

  async saveObject(buffer, mimeType, folder = "properties") {
    const ext = EXTENSION_BY_MIME[mimeType];
    if (!ext) {
      throw new Error(`Unsupported mimeType: ${mimeType}`);
    }
    const safeFolder = folder === "media" ? "media" : "properties";
    const randomKey = `${crypto.randomUUID()}${ext}`;
    const storageKey = `${safeFolder}/${randomKey}`;
    const fullPath = path.resolve(this.baseDir, storageKey);
    if (!fullPath.startsWith(path.resolve(this.baseDir))) {
      throw new Error("Invalid storage path.");
    }

    const savedInDb = await this.saveToGridFs(storageKey, buffer, mimeType);

    try {
      await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.promises.writeFile(fullPath, buffer);
    } catch (err) {
      // On serverless (e.g. Vercel /tmp), allow GridFS persistence to succeed even if ephemeral disk fails
      if (!savedInDb || !env.isVercel) {
        throw err;
      }
    }

    return {
      storageKey,
      url: `/uploads/${storageKey}`,
    };
  }

  async savePropertyImage(buffer, mimeType) {
    return this.saveObject(buffer, mimeType, "properties");
  }

  async saveMediaFile(buffer, mimeType) {
    return this.saveObject(buffer, mimeType, "media");
  }

  async deleteObject(storageKey) {
    if (!storageKey) return;
    const normalized = storageKey.replace(/^\/+/, "");
    const fullPath = path.resolve(this.baseDir, normalized);
    if (!fullPath.startsWith(path.resolve(this.baseDir))) {
      throw new Error("Invalid storage path.");
    }
    try {
      await fs.promises.unlink(fullPath);
    } catch (err) {
      if (err?.code !== "ENOENT") throw err;
    }

    const bucket = this.getGridFsBucket();
    if (bucket) {
      const files = await bucket.find({ filename: normalized }).toArray();
      for (const f of files) {
        await bucket.delete(f._id);
      }
    }
  }
}

export async function serveStoredUpload(req, res, next) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return next();
  }

  const storageKey = String(req.path || "").replace(/^\/+/, "");
  if (
    !storageKey ||
    storageKey.includes("..") ||
    storageKey.includes("\\") ||
    (!storageKey.startsWith("properties/") && !storageKey.startsWith("media/"))
  ) {
    return next();
  }

  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return next();
  }

  try {
    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: "uploads",
    });
    const file = await bucket
      .find({ filename: storageKey })
      .sort({ uploadDate: -1 })
      .limit(1)
      .next();

    if (!file) {
      return next();
    }

    const total = file.length;
    const mimeType =
      file.metadata?.mimeType || file.contentType || "application/octet-stream";

    res.setHeader("Content-Type", mimeType);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");

    const rangeHeader = req.headers.range;
    if (typeof rangeHeader === "string" && rangeHeader.startsWith("bytes=") && total > 0) {
      const [startStr, endStr] = rangeHeader.replace(/^bytes=/, "").split("-");
      let start = startStr ? Number.parseInt(startStr, 10) : NaN;
      let end = endStr ? Number.parseInt(endStr, 10) : NaN;

      if (Number.isNaN(start) && !Number.isNaN(end)) {
        // Suffix byte range: bytes=-500
        start = Math.max(0, total - end);
        end = total - 1;
      } else if (!Number.isNaN(start) && Number.isNaN(end)) {
        end = total - 1;
      }

      if (
        Number.isNaN(start) ||
        Number.isNaN(end) ||
        start < 0 ||
        end >= total ||
        start > end
      ) {
        res.setHeader("Content-Range", `bytes */${total}`);
        return res.status(416).end();
      }

      res.status(206);
      res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
      res.setHeader("Content-Length", String(end - start + 1));

      if (req.method === "HEAD") {
        return res.end();
      }

      const stream = bucket.openDownloadStream(file._id, {
        start,
        end: end + 1,
      });
      stream.on("error", next);
      return stream.pipe(res);
    }

    res.status(200);
    res.setHeader("Content-Length", String(total));
    if (req.method === "HEAD") {
      return res.end();
    }

    const stream = bucket.openDownloadStream(file._id);
    stream.on("error", next);
    return stream.pipe(res);
  } catch (err) {
    return next(err);
  }
}

export function createStorageProvider() {
  if (env.uploadProvider === "local") {
    return new LocalDiskStorageProvider(env.uploadDir);
  }
  throw new Error(
    `UPLOAD_PROVIDER="${env.uploadProvider}" requires cloud adapter configuration before use.`
  );
}

export const storageProvider = createStorageProvider();
