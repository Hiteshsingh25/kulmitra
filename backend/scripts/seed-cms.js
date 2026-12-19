import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { WebsitePage } from "../src/models/WebsitePage.js";
import { WebsiteSettings } from "../src/models/WebsiteSettings.js";
import { ensurePropertyFormDefaults } from "../src/modules/property-form-config/property-form-config.routes.js";
import { ensureWebsiteDefaults } from "../src/modules/website/website.routes.js";

function replaceBrandSpelling(val) {
  if (typeof val === "string") {
    return val
      .replace(/KulMitr(?!a)/g, "KulMitra")
      .replace(/kulmitr\.example/g, "kulmitra.com")
      .replace(/kulmitr\.com/g, "kulmitra.com");
  }
  if (Array.isArray(val)) return val.map(replaceBrandSpelling);
  if (val && typeof val === "object" && !(val instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = k === "_id" || k === "id" ? v : replaceBrandSpelling(v);
    }
    return out;
  }
  return val;
}

async function main() {
  await connectDatabase();
  await ensureWebsiteDefaults();
  await ensurePropertyFormDefaults();

  // Upgrade any existing seeded CMS docs from "KulMitr" / "kulmitr.example" to "KulMitra" / "kulmitra.com"
  const pages = await WebsitePage.find({});
  for (const page of pages) {
    const rawDraft = JSON.stringify(page.draftConfig || {});
    const rawPub = JSON.stringify(page.publishedConfig || {});
    if (/KulMitr(?!a)|kulmitr\.example/.test(rawDraft + rawPub)) {
      page.draftConfig = replaceBrandSpelling(page.draftConfig?.toObject?.() ?? page.draftConfig);
      page.publishedConfig = replaceBrandSpelling(page.publishedConfig?.toObject?.() ?? page.publishedConfig);
      await page.save();
    }
  }

  const settings = await WebsiteSettings.findOne({ singletonKey: "MAIN_WEBSITE_SETTINGS" });
  if (settings) {
    const raw = JSON.stringify(settings.toObject());
    if (/KulMitr(?!a)|kulmitr\.example/.test(raw)) {
      const updated = replaceBrandSpelling({
        branding: settings.branding?.toObject?.() ?? settings.branding,
        header: settings.header?.toObject?.() ?? settings.header,
        footer: settings.footer?.toObject?.() ?? settings.footer,
        contact: settings.contact?.toObject?.() ?? settings.contact,
        seoDefaults: settings.seoDefaults?.toObject?.() ?? settings.seoDefaults,
      });
      settings.branding = updated.branding;
      settings.header = updated.header;
      settings.footer = updated.footer;
      settings.contact = updated.contact;
      settings.seoDefaults = updated.seoDefaults;
      await settings.save();
    }
  }

  console.info(
    "Ensured WebsitePage, WebsiteSettings (migrating SiteContent/KulMitra spelling if present), and PropertyFormConfig defaults."
  );
  await disconnectDatabase();
}

main().catch(async (err) => {
  console.error(err);
  await disconnectDatabase();
  process.exit(1);
});
