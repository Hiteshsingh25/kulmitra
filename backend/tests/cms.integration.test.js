import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { Category } from "../src/models/Category.js";
import { City, Locality, State } from "../src/models/Location.js";
import { SuperAdmin } from "../src/models/SuperAdmin.js";
import { Property } from "../src/models/Property.js";
import { DEFAULT_WEBSITE_SETTINGS } from "../src/modules/website/website.defaults.js";
import { ensureWebsiteDefaults } from "../src/modules/website/website.routes.js";
import { ensurePropertyFormDefaults } from "../src/modules/property-form-config/property-form-config.routes.js";

const TEST_DB_URI = "mongodb://127.0.0.1:27017/kulmitr_cms_test";

function makePngBuffer(width, height) {
  const buf = Buffer.alloc(32, 0);
  // PNG signature
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  // IHDR chunk length (13) + type
  buf.writeUInt32BE(13, 8);
  buf.write("IHDR", 12, "ascii");
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

function makeMp4Buffer(durationSeconds) {
  const buf = Buffer.alloc(48, 0);
  buf.writeUInt32BE(16, 0);
  buf.write("ftyp", 4, "ascii");
  buf.write("isom", 8, "ascii");
  // mvhd box starting at offset 16
  buf.write("mvhd", 16, "ascii");
  buf[20] = 0; // version 0
  buf.writeUInt32BE(1000, 32); // timescale (idx + 16)
  buf.writeUInt32BE(durationSeconds * 1000, 36); // duration (idx + 20)
  return buf;
}

let app;
let categoryId;
let unusedCategoryId;
let cityId;
let localityId;
const uploadedDiskPaths = [];

describe("KulMitra Website Customization & Admin CMS Integration Tests", () => {
  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    process.env.OTP_PROVIDER = "mock";
    process.env.DEV_MOCK_OTP = "123456";

    await connectDatabase(TEST_DB_URI);
    await (await import("mongoose")).default.connection.dropDatabase();

    app = createApp();

    const cat = await Category.create({
      name: "Flat / Apartment",
      slug: "flat",
      sortOrder: 1,
      isActive: true,
      supportsBedrooms: true,
      supportsBathrooms: true,
      supportsFurnishing: true,
    });
    categoryId = String(cat._id);

    const unusedCat = await Category.create({
      name: "Studio Suites",
      slug: "studio-suites",
      sortOrder: 9,
      isActive: true,
    });
    unusedCategoryId = String(unusedCat._id);

    const st = await State.create({
      country: "India",
      name: "Karnataka",
      slug: "karnataka",
      isActive: true,
    });
    const city = await City.create({
      stateId: st._id,
      name: "Bengaluru",
      slug: "bengaluru",
      isActive: true,
    });
    cityId = String(city._id);
    const loc = await Locality.create({
      stateId: st._id,
      cityId: city._id,
      name: "Koramangala",
      slug: "koramangala",
      isActive: true,
    });
    localityId = String(loc._id);

    await ensureWebsiteDefaults();
    await ensurePropertyFormDefaults();

    const passwordHash = await bcrypt.hash("CmsAdminSecret#2026", 10);
    await SuperAdmin.create({
      singletonKey: "SINGLE_SUPER_ADMIN",
      username: "cmsadmin",
      passwordHash,
      isEnabled: true,
    });
  });

  afterAll(async () => {
    for (const p of uploadedDiskPaths) {
      try {
        if (fs.existsSync(p)) fs.unlinkSync(p);
      } catch {
        // Ignore cleanup
      }
    }
    const mongoose = (await import("mongoose")).default;
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });

  it("enforces admin auth on CMS endpoints, keeps drafts private, previews, publishes & restores revisions, validates hero/media/form config/services/categories", async () => {
    // 1. Public request to admin CMS must fail with 401
    const unauthPages = await request(app).get("/api/v1/admin/website/pages");
    expect(unauthPages.status).toBe(401);

    // 2. Super Admin logs in
    const adminAgent = request.agent(app);
    const loginRes = await adminAgent
      .post("/api/v1/admin/auth/login")
      .send({ username: "cmsadmin", password: "CmsAdminSecret#2026" });
    expect(loginRes.status).toBe(200);

    // 3. Upload valid image & video; reject undersized image, overly long video, and spoofed buffer
    const smallImgRes = await adminAgent
      .post("/api/v1/admin/media/upload")
      .attach("files", makePngBuffer(400, 300), {
        filename: "too-small.png",
        contentType: "image/png",
      });
    expect(smallImgRes.status).toBe(400);

    const longVideoRes = await adminAgent
      .post("/api/v1/admin/media/upload")
      .attach("files", makeMp4Buffer(45), {
        filename: "too-long.mp4",
        contentType: "video/mp4",
      });
    expect(longVideoRes.status).toBe(400);

    const spoofRes = await adminAgent
      .post("/api/v1/admin/media/upload")
      .attach("files", Buffer.from("not-an-image-script"), {
        filename: "fake.png",
        contentType: "image/png",
      });
    expect(spoofRes.status).toBe(400);

    const validImgRes = await adminAgent
      .post("/api/v1/admin/media/upload")
      .field("altText", "Hero Sunset Residence")
      .attach("files", makePngBuffer(1600, 900), {
        filename: "hero-wide.png",
        contentType: "image/png",
      });
    expect(validImgRes.status).toBe(201);
    const heroImageAsset = validImgRes.body.data.assets[0];
    expect(heroImageAsset.width).toBe(1600);
    expect(heroImageAsset.height).toBe(900);
    uploadedDiskPaths.push(path.join(process.cwd(), "uploads", heroImageAsset.storageKey));

    const validVideoRes = await adminAgent
      .post("/api/v1/admin/media/upload")
      .attach("files", makeMp4Buffer(15), {
        filename: "hero-video.mp4",
        contentType: "video/mp4",
      });
    expect(validVideoRes.status).toBe(201);
    const heroVideoAsset = validVideoRes.body.data.assets[0];
    expect(heroVideoAsset.duration).toBe(15);
    uploadedDiskPaths.push(path.join(process.cwd(), "uploads", heroVideoAsset.storageKey));

    // 4. Draft vs Published isolation & Hero layout switching
    const pageRes = await adminAgent.get("/api/v1/admin/website/pages/home");
    expect(pageRes.status).toBe(200);
    const homePage = pageRes.body.data.page;
    const updatedSections = homePage.draftConfig.sections.map((sec) => {
      if (sec.type !== "hero") return sec;
      return {
        ...sec,
        variant: "full-bg-video",
        content: {
          ...sec.content,
          layout: "full-bg-video",
          heading: "Draft Hero Heading Only",
          backgroundImageUrl: heroImageAsset.url,
          backgroundVideoUrl: heroVideoAsset.url,
        },
      };
    });

    const saveDraftRes = await adminAgent
      .patch("/api/v1/admin/website/pages/home")
      .send({ sections: updatedSections, seo: homePage.draftConfig.seo });
    expect(saveDraftRes.status).toBe(200);

    // Public site MUST NOT show unpublished draft changes yet
    const publicBeforePublish = await request(app).get("/api/v1/website/pages/home");
    expect(publicBeforePublish.status).toBe(200);
    const pubHeroBefore = publicBeforePublish.body.data.page.sections.find(
      (s) => s.type === "hero"
    );
    expect(pubHeroBefore.content.heading).not.toBe("Draft Hero Heading Only");

    // Preview endpoint returns draft changes
    const previewRes = await adminAgent.post("/api/v1/admin/website/pages/home/preview");
    expect(previewRes.status).toBe(200);
    const previewHero = previewRes.body.data.preview.sections.find(
      (s) => s.type === "hero"
    );
    expect(previewHero.content.heading).toBe("Draft Hero Heading Only");
    expect(previewHero.variant).toBe("full-bg-video");

    // Blocking deletion of used media asset
    const blockedDeleteRes = await adminAgent.delete(
      `/api/v1/admin/media/${heroImageAsset._id}`
    );
    expect(blockedDeleteRes.status).toBe(409);

    // Publish makes draft live on public endpoint
    const publishRes = await adminAgent.post("/api/v1/admin/website/pages/home/publish");
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.page.version).toBe(2);

    const publicAfterPublish = await request(app).get("/api/v1/website/pages/home");
    const pubHeroAfter = publicAfterPublish.body.data.page.sections.find(
      (s) => s.type === "hero"
    );
    expect(pubHeroAfter.content.heading).toBe("Draft Hero Heading Only");
    expect(pubHeroAfter.content.backgroundVideoUrl).toBe(heroVideoAsset.url);

    // Restore revision v1 & publish immediately
    const restoreRes = await adminAgent
      .post("/api/v1/admin/website/pages/home/restore")
      .send({ version: 1, publishImmediately: true });
    expect(restoreRes.status).toBe(200);
    const restoredHero = restoreRes.body.data.page.publishedConfig.sections.find(
      (s) => s.type === "hero"
    );
    expect(restoredHero.content.heading).not.toBe("Draft Hero Heading Only");

    // Now heroImageAsset is unused in both draft & published -> deletion succeeds
    const deleteUnusedMediaRes = await adminAgent.delete(
      `/api/v1/admin/media/${heroImageAsset._id}`
    );
    expect(deleteUnusedMediaRes.status).toBe(200);

    // 5. Strip HTML tags and reject unsafe javascript: URLs in CMS sections
    const sanitizedHtmlRes = await adminAgent
      .patch("/api/v1/admin/website/pages/home")
      .send({
        sections: [
          {
            ...homePage.draftConfig.sections[0],
            content: {
              heading: "<script>alert(1)</script>Clean Heading",
            },
          },
        ],
      });
    expect(sanitizedHtmlRes.status).toBe(200);
    expect(
      sanitizedHtmlRes.body.data.page.draftConfig.sections[0].content.heading
    ).not.toContain("<script>");

    const unsafeUrlRes = await adminAgent
      .patch("/api/v1/admin/website/pages/home")
      .send({
        sections: [
          {
            ...homePage.draftConfig.sections[0],
            content: {
              primaryCtaHref: "javascript:alert(1)",
            },
          },
        ],
      });
    expect(unsafeUrlRes.status).toBe(400);

    // 6. Hero lead form submits into existing Enquiry backend
    const leadRes = await request(app).post("/api/v1/contact").send({
      customerName: "Aarav Mehta",
      mobile: "+919829012345",
      email: "aarav@example.com",
      contactIntent: "buying",
      propertyRequirement: "3 BHK Villa",
      preferredLocation: "Koramangala",
      message: "Looking for site visit this weekend.",
    });
    expect(leadRes.status).toBe(201);
    const adminEnquiries = await adminAgent.get("/api/v1/admin/enquiries");
    expect(adminEnquiries.status).toBe(200);
    expect(
      adminEnquiries.body.data.some((e) => e.customerName === "Aarav Mehta")
    ).toBe(true);

    // 7. WebsiteSettings Branding, Header, Footer, Contact persistence
    const updateSettingsRes = await adminAgent
      .patch("/api/v1/admin/website/settings")
      .send({
        branding: {
          ...DEFAULT_WEBSITE_SETTINGS.branding,
          websiteName: "KulMitra Estates",
          primaryColor: "#1E3A2F",
        },
        contact: {
          ...DEFAULT_WEBSITE_SETTINGS.contact,
          primaryPhone: "+91 98290 99999",
          city: "Jaipur",
        },
      });
    expect(updateSettingsRes.status).toBe(200);

    const publicSettingsRes = await request(app).get("/api/v1/website/settings");
    expect(publicSettingsRes.status).toBe(200);
    expect(publicSettingsRes.body.data.settings.branding.websiteName).toBe(
      "KulMitra Estates"
    );
    expect(publicSettingsRes.body.data.settings.contact.primaryPhone).toBe(
      "+91 98290 99999"
    );

    // 8. Services CRUD & live public filtering
    const createSvcRes = await adminAgent.post("/api/v1/admin/services").send({
      title: "Legal Documentation Guidance",
      description: "Assistance checking title deeds and sale agreements.",
      ctaLabel: "Book Call",
      ctaHref: "/contact",
      isActive: true,
      sortOrder: 1,
    });
    expect(createSvcRes.status).toBe(201);
    const svcId = createSvcRes.body.data.service._id;

    const pubSvcRes = await request(app).get("/api/v1/services");
    expect(pubSvcRes.status).toBe(200);
    expect(pubSvcRes.body.data.services.length).toBe(1);

    await adminAgent
      .patch(`/api/v1/admin/services/${svcId}`)
      .send({ isActive: false });
    const pubSvcInactive = await request(app).get("/api/v1/services");
    expect(pubSvcInactive.body.data.services.length).toBe(0);

    await adminAgent.delete(`/api/v1/admin/services/${svcId}`);

    // 9. PropertyFormConfig backend enforcement & Category safe delete
    const cfgListRes = await adminAgent.get("/api/v1/admin/property-form-config");
    expect(cfgListRes.status).toBe(200);
    const sellConfig = cfgListRes.body.data.configs.find(
      (c) => c.purpose === "sell" && !c.categoryId
    );
    const tightFields = sellConfig.fields.map((f) =>
      f.key === "salePrice" ? { ...f, required: true, minValue: 500000 } : f
    );
    const updCfgRes = await adminAgent
      .put(`/api/v1/admin/property-form-config/${sellConfig._id}`)
      .send({ fields: tightFields, imageRules: sellConfig.imageRules });
    expect(updCfgRes.status).toBe(200);

    // User authenticates and submits property violating minValue (500000) -> rejected by backend
    const userAgent = request.agent(app);
    const otpRes = await userAgent
      .post("/api/v1/auth/send-otp")
      .send({ mobile: "+919876500001" });
    expect(otpRes.status).toBe(200);
    const verifyRes = await userAgent.post("/api/v1/auth/verify-otp").send({
      challengeId: otpRes.body.data.challengeId,
      mobile: "+919876500001",
      otp: "123456",
      name: "Owner",
    });
    expect(verifyRes.status).toBe(200);

    const invalidPropRes = await userAgent
      .post("/api/v1/users/me/properties")
      .send({
        purpose: "sell",
        categoryId,
        title: "Budget Flat Near Koramangala",
        description: "Clean residential apartment near main market and metro station.",
        salePrice: 100000, // below minValue 500000
        cityId,
        localityId,
        areaValue: 1100,
        areaUnit: "sqft",
      });
    expect(invalidPropRes.status).toBe(400);

    const validPropRes = await userAgent
      .post("/api/v1/users/me/properties")
      .send({
        purpose: "sell",
        categoryId,
        title: "Sunlit 2 BHK Flat in Koramangala",
        description: "Clean residential apartment near main market and metro station.",
        salePrice: 6500000,
        cityId,
        localityId,
        areaValue: 1100,
        areaUnit: "sqft",
      });
    expect(validPropRes.status).toBe(201);
    const createdProp = await Property.findById(validPropRes.body.data.property._id);
    expect(createdProp.source).toBe("user");
    expect(createdProp.status).toBe("pending");

    // Category in use cannot be deleted; unused category can be deleted
    const blockedCatDel = await adminAgent.delete(
      `/api/v1/admin/categories/${categoryId}`
    );
    expect(blockedCatDel.status).toBe(409);

    const okCatDel = await adminAgent.delete(
      `/api/v1/admin/categories/${unusedCategoryId}`
    );
    expect(okCatDel.status).toBe(200);
  }, 20000);
});
