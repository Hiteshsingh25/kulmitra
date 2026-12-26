import mongoose from "mongoose";
import { describe, expect, it } from "vitest";
import { inspectImageBuffer, inspectVideoBuffer } from "../src/config/storage.js";
import { Property } from "../src/models/Property.js";
import {
  loginPasswordSchema,
  registerPasswordSchema,
} from "../src/modules/auth/auth.validation.js";
import { userCreatePropertySchema } from "../src/modules/properties/properties.validation.js";
import {
  hashOtp,
  issueAdminToken,
  issueUserToken,
  verifyAdminToken,
  verifyUserToken,
} from "../src/utils/tokens.js";
import { normalizeMobile, sanitizeText } from "../src/utils/validators.js";
import {
  detectBlockedContactInfo,
  maskPhoneNumbers,
} from "../src/utils/chat-moderation.js";

describe("Backend Unit Tests", () => {
  it("normalizes Indian and international mobile numbers and rejects invalid ones", () => {
    expect(normalizeMobile("9876543210")).toBe("+919876543210");
    expect(normalizeMobile("+91 98765-43210")).toBe("+919876543210");
    expect(normalizeMobile("+911234567890")).toBeNull(); // Must start with 6-9 in +91
    expect(normalizeMobile("123")).toBeNull();
    expect(normalizeMobile("+447911123456")).toBe("+447911123456");
  });

  it("validates image magic bytes and rejects spoofed or executable buffers", () => {
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x03, 0x20, 0x00, 0x00, 0x02, 0x58,
    ]);
    const pngCheck = inspectImageBuffer(validPng, "image/png");
    expect(pngCheck.valid).toBe(true);
    expect(pngCheck.mimeType).toBe("image/png");
    expect(pngCheck.width).toBe(800);
    expect(pngCheck.height).toBe(600);

    const fakeExecutable = Buffer.from("MZ<script>alert(1)</script>");
    const badCheck = inspectImageBuffer(fakeExecutable, "image/jpeg");
    expect(badCheck.valid).toBe(false);

    const mimeMismatch = inspectImageBuffer(validPng, "image/jpeg");
    expect(mimeMismatch.valid).toBe(false);
  });

  it("keeps user tokens and admin tokens cryptographically isolated", () => {
    const userTok = issueUserToken({
      sessionId: "usr_1",
      userId: "u1",
      ttlMs: 60000,
    });
    const adminTok = issueAdminToken({
      sessionId: "adm_1",
      adminId: "a1",
      ttlMs: 60000,
    });

    expect(verifyUserToken(userTok)?.sub).toBe("u1");
    expect(verifyAdminToken(userTok)).toBeNull();
    expect(verifyAdminToken(adminTok)?.sub).toBe("a1");
    expect(verifyUserToken(adminTok)).toBeNull();
  });

  it("hashes OTP deterministically per challengeId and strips script tags", () => {
    const h1 = hashOtp("c1", "123456");
    const h2 = hashOtp("c2", "123456");
    expect(h1).not.toBe(h2);
    expect(h1).not.toContain("123456");
    expect(sanitizeText('<script>alert(1)</script>Hello <b>World</b>')).toBe(
      "Hello World"
    );
  });

  it("blocks and masks phone numbers and contact links in chat without false positives on prices or area", () => {
    expect(detectBlockedContactInfo("Call me at 9876543210").blocked).toBe(true);
    expect(detectBlockedContactInfo("Reach me on +91 98765-43210").blocked).toBe(true);
    expect(detectBlockedContactInfo("My number is 9 8 7 6 5 4 3 2 1 0").blocked).toBe(true);
    expect(detectBlockedContactInfo("Office 080-23456789").blocked).toBe(true);
    expect(detectBlockedContactInfo("Ping me at +44 7911 123456").blocked).toBe(true);
    expect(
      detectBlockedContactInfo("nine eight seven six five four three two one zero").blocked
    ).toBe(true);
    expect(detectBlockedContactInfo("Message me at wa.me/919876543210").blocked).toBe(true);

    // Legitimate property pricing, area, and dates should NOT be blocked
    expect(
      detectBlockedContactInfo("Is the 1850 sqft flat available for ₹1,85,00,000?").blocked
    ).toBe(false);
    expect(
      detectBlockedContactInfo("Monthly rent 45,000 and deposit 2,00,000 from Jan 2027.").blocked
    ).toBe(false);

    const masked = maskPhoneNumbers("Text 98765-43210 or wa.me/919876543210");
    expect(masked.masked).toBe(true);
    expect(masked.text).not.toContain("98765");
  });

  it("validates price/area ranges, lister roles, videos, and unlisted share properties", () => {
    const mp4Header = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
    ]);
    expect(inspectVideoBuffer(mp4Header, "video/mp4").valid).toBe(true);
    expect(inspectVideoBuffer(mp4Header, "video/webm").valid).toBe(false);

    const validRange = userCreatePropertySchema.safeParse({
      purpose: "sell",
      categoryId: "cat1",
      listerRole: "builder",
      listOnMarketplace: false,
      showListerContactOnShare: true,
      title: "Builder Project 2 & 3 BHK Residences",
      description: "Spacious residences with clubhouse, pool, and landscaped gardens.",
      priceMode: "range",
      salePriceMin: 8500000,
      salePriceMax: 12500000,
      areaMode: "range",
      areaValueMin: 1200,
      areaValueMax: 1850,
      areaUnit: "sqft",
      cityId: "city1",
      localityId: "loc1",
      videos: [{ kind: "link", url: "https://youtu.be/dQw4w9WgXcQ", title: "Tour" }],
    });
    expect(validRange.success).toBe(true);

    const invalidMaxLessThanMin = userCreatePropertySchema.safeParse({
      purpose: "sell",
      categoryId: "cat1",
      title: "Invalid Range Listing",
      description: "Spacious residences with clubhouse, pool, and landscaped gardens.",
      priceMode: "range",
      salePriceMin: 12500000,
      salePriceMax: 8500000,
      areaMode: "fixed",
      areaValue: 1200,
      areaUnit: "sqft",
      cityId: "city1",
      localityId: "loc1",
    });
    expect(invalidMaxLessThanMin.success).toBe(false);

    expect(
      registerPasswordSchema.safeParse({
        mobile: "+919876543210",
        password: "secret123",
        name: "Hitesh",
      }).success
    ).toBe(true);
    expect(
      registerPasswordSchema.safeParse({
        mobile: "+919876543210",
        password: "123",
      }).success
    ).toBe(false);
    expect(
      loginPasswordSchema.safeParse({
        mobile: "+919876543210",
        password: "secret123",
      }).success
    ).toBe(true);

    const oid = new mongoose.Types.ObjectId();
    const doc = new Property({
      title: "Builder Project 2 & 3 BHK Residences",
      slug: "builder-project-test",
      description: "Spacious residences with clubhouse, pool, and landscaped gardens.",
      purpose: "sell",
      source: "user",
      ownerUserId: oid,
      categoryId: oid,
      propertyTypeLabel: "Flat",
      priceMode: "range",
      salePrice: 8500000,
      salePriceMin: 8500000,
      salePriceMax: 12500000,
      areaMode: "range",
      areaValue: 1200,
      areaValueMin: 1200,
      areaValueMax: 1850,
      areaUnit: "sqft",
      stateId: oid,
      cityId: oid,
      localityId: oid,
      locationSnapshot: { state: "KA", city: "Bengaluru", locality: "Indiranagar" },
      status: "unlisted",
    });
    expect(doc.validateSync()).toBeUndefined();
  });
});
