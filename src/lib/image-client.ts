"use client";

const SUPPORTED_OUTPUT_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const HEIC_EXT_REGEX = /\.(heic|heif)$/i;
const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|heic|heif)$/i;

export function isLikelyImageFile(file: File): boolean {
  if (file.type && file.type.startsWith("image/")) return true;
  return IMAGE_EXT_REGEX.test(file.name || "");
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not decode image."));
    };
    img.src = objectUrl;
  });
}

/**
 * Normalizes and compresses iPhone/mobile photos (including HEIC/HEIF and large
 * 12MP-48MP JPEGs) into a web-safe JPEG <= maxTargetBytes and <= maxDimension px.
 * Prevents iOS upload failures and Vercel 4.5 MB payload rejections.
 */
export async function preparePropertyImageForUpload(
  file: File,
  {
    maxDimension = 1920,
    maxTargetBytes = 1.6 * 1024 * 1024,
    allowedMimes = SUPPORTED_OUTPUT_MIMES,
  }: {
    maxDimension?: number;
    maxTargetBytes?: number;
    allowedMimes?: Set<string>;
  } = {}
): Promise<File> {
  if (!isLikelyImageFile(file)) {
    throw new Error(
      `Unsupported file "${file.name}". Please select a JPEG, PNG, WebP, or iPhone HEIC photo.`
    );
  }

  const isHeic =
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    HEIC_EXT_REGEX.test(file.name || "");

  const isAlreadySafe =
    !isHeic &&
    file.type &&
    allowedMimes.has(file.type) &&
    file.size <= maxTargetBytes;

  if (isAlreadySafe) {
    return file;
  }

  let width = 0;
  let height = 0;
  let drawSource: CanvasImageSource;
  let cleanupBitmap: (() => void) | null = null;

  try {
    if (typeof createImageBitmap === "function") {
      const bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
      drawSource = bitmap;
      cleanupBitmap = () => bitmap.close();
    } else {
      const img = await loadHtmlImage(file);
      width = img.naturalWidth || img.width;
      height = img.naturalHeight || img.height;
      drawSource = img;
    }
  } catch {
    try {
      const img = await loadHtmlImage(file);
      width = img.naturalWidth || img.width;
      height = img.naturalHeight || img.height;
      drawSource = img;
    } catch {
      if (isHeic) {
        throw new Error(
          `Could not convert HEIC photo "${file.name}" in this browser. Please select a JPEG/PNG photo or set iPhone Camera > Formats to "Most Compatible".`
        );
      }
      throw new Error(`Unable to process "${file.name}". Please try another photo.`);
    }
  }

  try {
    if (!width || !height) {
      throw new Error(`Invalid image dimensions for "${file.name}".`);
    }

    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas image processing is unavailable in this browser.");
    }
    ctx.drawImage(drawSource, 0, 0, targetW, targetH);

    const outputMime =
      file.type === "image/webp" && allowedMimes.has("image/webp")
        ? "image/webp"
        : "image/jpeg";
    const ext = outputMime === "image/webp" ? ".webp" : ".jpg";

    let quality = 0.85;
    let blob: Blob | null = null;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, outputMime, quality)
      );
      if (blob && blob.size <= maxTargetBytes) {
        break;
      }
      quality -= 0.12;
    }

    if (!blob) {
      throw new Error(`Failed to compress "${file.name}".`);
    }

    const baseName = (file.name || "photo").replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}${ext}`, {
      type: outputMime,
      lastModified: Date.now(),
    });
  } finally {
    if (cleanupBitmap) cleanupBitmap();
  }
}
