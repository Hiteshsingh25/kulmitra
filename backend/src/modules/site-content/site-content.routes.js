import { Router } from "express";
import { z } from "zod";
import { SiteContent } from "../../models/SiteContent.js";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { validateBody } from "../../middleware/validate-request.js";
import { recordAuditEvent } from "../../utils/audit.js";
import { AppError, sendSuccess } from "../../utils/errors.js";
import { sanitizeText } from "../../utils/validators.js";

const VALID_KEYS = ["hero", "about", "services", "contact", "footer", "seo", "banner"];

export const DEFAULT_SITE_CONTENT = {
  hero: {
    eyebrow: "FIND A PLACE TO CALL YOUR OWN",
    headline: "The right property. The right move.",
    subtitle:
      "Explore thoughtfully selected properties for buying and renting, with guidance from the KulMitra team.",
    primaryCtaLabel: "Explore Properties",
    secondaryCtaLabel: "Talk to Our Team",
    showFeaturedSection: true,
    showLatestSection: true,
  },
  about: {
    headline: "Making property discovery straightforward and trustworthy.",
    intro:
      "KulMitra operates as both a real-estate brokerage and an open property marketplace where registered owners and KulMitra representatives showcase properties for buying and renting.",
    details:
      "Every property listing goes through moderation review before appearing publicly, while enquiries are coordinated directly through KulMitra.",
  },
  services: {
    headline: "Property categories & guided discovery",
    intro:
      "KulMitra supports buyers, renters, and property owners—connecting home seekers with plots, villas, flats, and independent houses.",
  },
  contact: {
    phone: "+91 00000 00000",
    email: "hello@kulmitra.com",
    officeAddress: "Office address to be confirmed",
    isPlaceholderNotice: true,
  },
  footer: {
    description:
      "KulMitra is a real-estate brokerage and property marketplace connecting buyers and renters with KulMitra-managed inventory and registered owner listings.",
    copyrightName: "KulMitra Real Estate",
  },
  seo: {
    siteTitle: "KulMitra | Real Estate Brokerage & Property Discovery",
    siteDescription:
      "Discover residential plots, villas, flats, and independent houses for buying and renting on KulMitra.",
  },
  banner: {
    enabled: false,
    text: "",
    imageUrl: "",
    imageAlt: "",
  },
};

function sanitizePayloadObject(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw new AppError(400, "INVALID_CONTENT", "Content payload must be an object.");
  }
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === "string") {
      if (k.toLowerCase().includes("url") && v.trim() !== "") {
        const trimmed = v.trim();
        if (
          !trimmed.startsWith("/") &&
          !trimmed.startsWith("https://") &&
          !trimmed.startsWith("http://")
        ) {
          throw new AppError(400, "INVALID_URL", `Invalid URL in field ${k}.`);
        }
        clean[k] = trimmed;
      } else {
        clean[k] = sanitizeText(v);
      }
    } else if (typeof v === "boolean" || typeof v === "number") {
      clean[k] = v;
    }
  }
  return clean;
}

const updateSiteContentSchema = z.object({
  payload: z.record(z.unknown()),
  isPublished: z.boolean().optional(),
});

export const publicSiteContentRouter = Router();

publicSiteContentRouter.get("/", async (_req, res, next) => {
  try {
    const docs = await SiteContent.find({ isPublished: true }).lean();
    const content = { ...DEFAULT_SITE_CONTENT };
    for (const doc of docs) {
      content[doc.key] = {
        ...(DEFAULT_SITE_CONTENT[doc.key] || {}),
        ...(doc.payload || {}),
      };
    }
    return sendSuccess(res, { content });
  } catch (err) {
    return next(err);
  }
});

export const adminSiteContentRouter = Router();
adminSiteContentRouter.use(authenticateSuperAdmin);

adminSiteContentRouter.get("/", async (_req, res, next) => {
  try {
    const docs = await SiteContent.find({}).lean();
    const docMap = new Map(docs.map((d) => [d.key, d]));
    const sections = VALID_KEYS.map((key) => {
      const existing = docMap.get(key);
      return {
        key,
        payload: existing?.payload || DEFAULT_SITE_CONTENT[key],
        isPublished: existing ? existing.isPublished : true,
        updatedAt: existing?.updatedAt || null,
      };
    });
    return sendSuccess(res, { sections });
  } catch (err) {
    return next(err);
  }
});

adminSiteContentRouter.patch(
  "/:key",
  validateBody(updateSiteContentSchema),
  async (req, res, next) => {
    try {
      const { key } = req.params;
      if (!VALID_KEYS.includes(key)) {
        return next(new AppError(400, "INVALID_CONTENT_KEY", "Unsupported content key."));
      }

      const sanitizedPayload = sanitizePayloadObject(req.validatedBody.payload);
      const existing = await SiteContent.findOne({ key }).lean();

      const updated = await SiteContent.findOneAndUpdate(
        { key },
        {
          $set: {
            key,
            payload: sanitizedPayload,
            isPublished: req.validatedBody.isPublished ?? true,
            updatedByAdminId: req.superAdmin._id,
          },
        },
        { upsert: true, new: true }
      ).lean();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "SITE_CONTENT_UPDATED",
        entityType: "site_content",
        entityId: key,
        requestId: req.requestId,
        beforeSummary: existing?.payload || DEFAULT_SITE_CONTENT[key],
        afterSummary: updated.payload,
      });

      return sendSuccess(res, { section: updated }, "Website content updated.");
    } catch (err) {
      return next(err);
    }
  }
);
