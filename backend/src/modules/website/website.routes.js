import { Router } from "express";
import { SiteContent } from "../../models/SiteContent.js";
import { WebsitePage } from "../../models/WebsitePage.js";
import { WebsiteSettings } from "../../models/WebsiteSettings.js";
import { authenticateSuperAdmin } from "../../middleware/authenticate-super-admin.js";
import { validateBody } from "../../middleware/validate-request.js";
import { recordAuditEvent } from "../../utils/audit.js";
import { AppError, sendSuccess } from "../../utils/errors.js";
import { isValidObjectId, sanitizeText } from "../../utils/validators.js";
import {
  DEFAULT_WEBSITE_PAGES,
  DEFAULT_WEBSITE_SETTINGS,
} from "./website.defaults.js";
import {
  HERO_VARIANTS,
  restoreRevisionSchema,
  sanitizeDeepContent,
  updatePageDraftSchema,
  updateWebsiteSettingsSchema,
} from "./website.validation.js";

export async function ensureWebsiteDefaults() {
  // Ensure pages exist (idempotent)
  const existingPagesCount = await WebsitePage.countDocuments({});
  if (existingPagesCount === 0) {
    for (const page of DEFAULT_WEBSITE_PAGES) {
      await WebsitePage.updateOne(
        { slug: page.slug },
        {
          $setOnInsert: {
            slug: page.slug,
            name: page.name,
            draftConfig: page.config,
            publishedConfig: page.config,
            version: 1,
            publishedAt: new Date(),
            revisions: [
              {
                version: 1,
                config: page.config,
                publishedAt: new Date(),
              },
            ],
          },
        },
        { upsert: true }
      );
    }
  } else {
    // Ensure any missing default page slug is inserted
    for (const page of DEFAULT_WEBSITE_PAGES) {
      await WebsitePage.updateOne(
        { slug: page.slug },
        {
          $setOnInsert: {
            slug: page.slug,
            name: page.name,
            draftConfig: page.config,
            publishedConfig: page.config,
            version: 1,
            publishedAt: new Date(),
            revisions: [
              {
                version: 1,
                config: page.config,
                publishedAt: new Date(),
              },
            ],
          },
        },
        { upsert: true }
      );
    }
  }

  // Ensure singleton WebsiteSettings exists, migrating legacy SiteContent if present
  const existingSettings = await WebsiteSettings.findOne({
    singletonKey: "MAIN_WEBSITE_SETTINGS",
  });

  if (!existingSettings) {
    const legacyDocs = await SiteContent.find({}).lean();
    const legacyMap = new Map(legacyDocs.map((d) => [d.key, d.payload || {}]));
    const seed = structuredClone(DEFAULT_WEBSITE_SETTINGS);

    const legacyContact = legacyMap.get("contact");
    if (legacyContact) {
      if (legacyContact.phone) seed.contact.primaryPhone = String(legacyContact.phone);
      if (legacyContact.email) seed.contact.email = String(legacyContact.email);
      if (legacyContact.officeAddress) {
        seed.contact.officeAddress = String(legacyContact.officeAddress);
      }
    }
    const legacyFooter = legacyMap.get("footer");
    if (legacyFooter) {
      if (legacyFooter.description) {
        seed.footer.description = String(legacyFooter.description);
      }
      if (legacyFooter.copyrightName) {
        seed.footer.copyrightText = `${legacyFooter.copyrightName}. All rights reserved.`;
      }
    }
    const legacySeo = legacyMap.get("seo");
    if (legacySeo) {
      if (legacySeo.siteTitle) seed.seoDefaults.defaultTitle = String(legacySeo.siteTitle);
      if (legacySeo.siteDescription) {
        seed.seoDefaults.defaultDescription = String(legacySeo.siteDescription);
      }
    }

    await WebsiteSettings.create(seed);
  } else {
    let changed = false;
    if (!existingSettings.branding?.logoUrl) {
      existingSettings.branding.logoUrl = DEFAULT_WEBSITE_SETTINGS.branding.logoUrl;
      changed = true;
    }
    if (!existingSettings.branding?.faviconUrl) {
      existingSettings.branding.faviconUrl = DEFAULT_WEBSITE_SETTINGS.branding.faviconUrl;
      changed = true;
    }
    if (changed) {
      await existingSettings.save();
    }
  }
}

export const publicWebsiteRouter = Router();

publicWebsiteRouter.get("/pages/:slug", async (req, res, next) => {
  try {
    await ensureWebsiteDefaults();
    const slug = String(req.params.slug || "").trim().toLowerCase();
    const page = await WebsitePage.findOne({ slug }).lean();
    if (!page) {
      return next(new AppError(404, "PAGE_NOT_FOUND", "Website page not found."));
    }

    const publishedSections = (page.publishedConfig?.sections || [])
      .filter((s) => s.enabled)
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    return sendSuccess(res, {
      page: {
        slug: page.slug,
        name: page.name,
        version: page.version,
        publishedAt: page.publishedAt,
        seo: page.publishedConfig?.seo || {},
        sections: publishedSections,
      },
    });
  } catch (err) {
    return next(err);
  }
});

publicWebsiteRouter.get("/settings", async (_req, res, next) => {
  try {
    await ensureWebsiteDefaults();
    const settings = await WebsiteSettings.findOne({
      singletonKey: "MAIN_WEBSITE_SETTINGS",
    }).lean();

    return sendSuccess(res, { settings });
  } catch (err) {
    return next(err);
  }
});

export const adminWebsiteRouter = Router();
adminWebsiteRouter.use(authenticateSuperAdmin);

adminWebsiteRouter.get("/pages", async (_req, res, next) => {
  try {
    await ensureWebsiteDefaults();
    const pages = await WebsitePage.find({})
      .select("slug name version publishedAt updatedAt draftConfig publishedConfig")
      .sort({ slug: 1 })
      .lean();

    return sendSuccess(res, { pages });
  } catch (err) {
    return next(err);
  }
});

adminWebsiteRouter.get("/pages/:id", async (req, res, next) => {
  try {
    await ensureWebsiteDefaults();
    const query = isValidObjectId(req.params.id)
      ? { _id: req.params.id }
      : { slug: String(req.params.id).trim().toLowerCase() };

    const page = await WebsitePage.findOne(query).lean();
    if (!page) {
      return next(new AppError(404, "PAGE_NOT_FOUND", "Website page not found."));
    }
    return sendSuccess(res, { page });
  } catch (err) {
    return next(err);
  }
});

adminWebsiteRouter.patch(
  "/pages/:id",
  validateBody(updatePageDraftSchema),
  async (req, res, next) => {
    try {
      const query = isValidObjectId(req.params.id)
        ? { _id: req.params.id }
        : { slug: String(req.params.id).trim().toLowerCase() };

      const page = await WebsitePage.findOne(query);
      if (!page) {
        return next(new AppError(404, "PAGE_NOT_FOUND", "Website page not found."));
      }

      const sanitizedSections = req.validatedBody.sections.map((sec, idx) => {
        if (sec.type === "hero" && !HERO_VARIANTS.includes(sec.variant)) {
          throw new AppError(
            400,
            "INVALID_HERO_VARIANT",
            `Unsupported hero layout variant "${sec.variant}".`
          );
        }
        return {
          ...sec,
          label: sanitizeText(sec.label),
          order: sec.order ?? idx + 1,
          content: sanitizeDeepContent(sec.content || {}),
        };
      });

      const currentSeo = page.draftConfig?.seo || {};
      const nextSeo = req.validatedBody.seo
        ? {
            title: sanitizeText(req.validatedBody.seo.title ?? currentSeo.title ?? ""),
            description: sanitizeText(
              req.validatedBody.seo.description ?? currentSeo.description ?? ""
            ),
            ogImageUrl:
              req.validatedBody.seo.ogImageUrl ?? currentSeo.ogImageUrl ?? "",
            canonicalUrl:
              req.validatedBody.seo.canonicalUrl ?? currentSeo.canonicalUrl ?? "",
          }
        : currentSeo;

      page.draftConfig = {
        sections: sanitizedSections,
        seo: nextSeo,
      };
      page.updatedByAdminId = req.superAdmin._id;
      await page.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "WEBSITE_PAGE_DRAFT_SAVED",
        entityType: "website_page",
        entityId: page.slug,
        requestId: req.requestId,
        afterSummary: {
          sectionCount: sanitizedSections.length,
          enabledCount: sanitizedSections.filter((s) => s.enabled).length,
        },
      });

      return sendSuccess(res, { page }, "Draft saved (not yet published).");
    } catch (err) {
      return next(err);
    }
  }
);

adminWebsiteRouter.post("/pages/:id/preview", async (req, res, next) => {
  try {
    const query = isValidObjectId(req.params.id)
      ? { _id: req.params.id }
      : { slug: String(req.params.id).trim().toLowerCase() };

    const page = await WebsitePage.findOne(query).lean();
    if (!page) {
      return next(new AppError(404, "PAGE_NOT_FOUND", "Website page not found."));
    }

    const previewSections = (page.draftConfig?.sections || [])
      .filter((s) => s.enabled)
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    return sendSuccess(res, {
      preview: {
        slug: page.slug,
        name: page.name,
        isDraft: true,
        seo: page.draftConfig?.seo || {},
        sections: previewSections,
      },
    });
  } catch (err) {
    return next(err);
  }
});

adminWebsiteRouter.post("/pages/:id/publish", async (req, res, next) => {
  try {
    const query = isValidObjectId(req.params.id)
      ? { _id: req.params.id }
      : { slug: String(req.params.id).trim().toLowerCase() };

    const page = await WebsitePage.findOne(query);
    if (!page) {
      return next(new AppError(404, "PAGE_NOT_FOUND", "Website page not found."));
    }

    const now = new Date();
    const nextVersion = (page.version || 0) + 1;
    const snapshotConfig = JSON.parse(JSON.stringify(page.draftConfig));

    page.publishedConfig = snapshotConfig;
    page.version = nextVersion;
    page.publishedAt = now;
    page.updatedByAdminId = req.superAdmin._id;
    page.revisions.push({
      version: nextVersion,
      config: snapshotConfig,
      publishedAt: now,
      publishedByAdminId: req.superAdmin._id,
    });
    if (page.revisions.length > 15) {
      page.revisions = page.revisions.slice(-15);
    }

    await page.save();

    await recordAuditEvent({
      actorType: "admin",
      actorId: req.superAdmin._id,
      action: "WEBSITE_PAGE_PUBLISHED",
      entityType: "website_page",
      entityId: page.slug,
      requestId: req.requestId,
      afterSummary: { version: nextVersion, publishedAt: now },
    });

    return sendSuccess(
      res,
      { page },
      `Published "${page.name}" (v${nextVersion}).`
    );
  } catch (err) {
    return next(err);
  }
});

adminWebsiteRouter.post(
  "/pages/:id/restore",
  validateBody(restoreRevisionSchema),
  async (req, res, next) => {
    try {
      const query = isValidObjectId(req.params.id)
        ? { _id: req.params.id }
        : { slug: String(req.params.id).trim().toLowerCase() };

      const page = await WebsitePage.findOne(query);
      if (!page) {
        return next(new AppError(404, "PAGE_NOT_FOUND", "Website page not found."));
      }

      const rev = (page.revisions || []).find(
        (r) => r.version === req.validatedBody.version
      );
      if (!rev) {
        return next(
          new AppError(404, "REVISION_NOT_FOUND", "Requested revision not found.")
        );
      }

      const restoredConfig = JSON.parse(JSON.stringify(rev.config));
      page.draftConfig = restoredConfig;
      if (req.validatedBody.publishImmediately) {
        const nextVersion = (page.version || 0) + 1;
        page.publishedConfig = restoredConfig;
        page.version = nextVersion;
        page.publishedAt = new Date();
        page.revisions.push({
          version: nextVersion,
          config: restoredConfig,
          publishedAt: page.publishedAt,
          publishedByAdminId: req.superAdmin._id,
        });
      }
      page.updatedByAdminId = req.superAdmin._id;
      await page.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "WEBSITE_PAGE_REVISION_RESTORED",
        entityType: "website_page",
        entityId: page.slug,
        requestId: req.requestId,
        afterSummary: {
          restoredFromVersion: rev.version,
          publishedImmediately: req.validatedBody.publishImmediately,
        },
      });

      return sendSuccess(
        res,
        { page },
        req.validatedBody.publishImmediately
          ? `Restored and published v${rev.version}.`
          : `Loaded v${rev.version} into draft.`
      );
    } catch (err) {
      return next(err);
    }
  }
);

adminWebsiteRouter.get("/settings", async (_req, res, next) => {
  try {
    await ensureWebsiteDefaults();
    const settings = await WebsiteSettings.findOne({
      singletonKey: "MAIN_WEBSITE_SETTINGS",
    }).lean();
    return sendSuccess(res, { settings });
  } catch (err) {
    return next(err);
  }
});

adminWebsiteRouter.patch(
  "/settings",
  validateBody(updateWebsiteSettingsSchema),
  async (req, res, next) => {
    try {
      await ensureWebsiteDefaults();
      const settings = await WebsiteSettings.findOne({
        singletonKey: "MAIN_WEBSITE_SETTINGS",
      });

      const body = req.validatedBody;
      const beforeSummary = {
        websiteName: settings.branding?.websiteName,
        email: settings.contact?.email,
      };

      if (body.branding) {
        settings.branding = {
          ...settings.branding,
          ...sanitizeDeepContent(body.branding),
        };
      }
      if (body.header) {
        settings.header = {
          ...settings.header,
          ...sanitizeDeepContent(body.header),
        };
      }
      if (body.footer) {
        settings.footer = {
          ...settings.footer,
          ...sanitizeDeepContent(body.footer),
        };
      }
      if (body.contact) {
        settings.contact = {
          ...settings.contact,
          ...sanitizeDeepContent(body.contact),
        };
      }
      if (body.seoDefaults) {
        settings.seoDefaults = {
          ...settings.seoDefaults,
          ...sanitizeDeepContent(body.seoDefaults),
        };
      }
      if (body.mediaLimits) {
        settings.mediaLimits = {
          ...settings.mediaLimits,
          ...body.mediaLimits,
        };
      }

      settings.updatedByAdminId = req.superAdmin._id;
      await settings.save();

      await recordAuditEvent({
        actorType: "admin",
        actorId: req.superAdmin._id,
        action: "WEBSITE_SETTINGS_UPDATED",
        entityType: "website_settings",
        entityId: "MAIN_WEBSITE_SETTINGS",
        requestId: req.requestId,
        beforeSummary,
        afterSummary: {
          updatedSections: Object.keys(body),
          websiteName: settings.branding?.websiteName,
        },
      });

      return sendSuccess(
        res,
        { settings },
        "Website settings saved and applied."
      );
    } catch (err) {
      return next(err);
    }
  }
);

