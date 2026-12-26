import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { Category } from "../src/models/Category.js";
import { City, Locality, State } from "../src/models/Location.js";
import { OtpChallenge } from "../src/models/OtpChallenge.js";
import { SuperAdmin } from "../src/models/SuperAdmin.js";

const TEST_DB_URI = "mongodb://127.0.0.1:27017/kulmitr_test";

const VALID_JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
]);

let app;
let categoryFlatId;
let cityId;
let localityId;

describe("KulMitra Phase 2 API Integration Tests", () => {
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
    });
    categoryFlatId = String(cat._id);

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
      name: "Indiranagar",
      slug: "indiranagar",
      isActive: true,
    });
    localityId = String(loc._id);

    const passwordHash = await bcrypt.hash("SuperSecretAdmin#2026", 10);
    await SuperAdmin.create({
      singletonKey: "SINGLE_SUPER_ADMIN",
      username: "superadmin",
      passwordHash,
      isEnabled: true,
    });
  });

  afterAll(async () => {
    const mongoose = (await import("mongoose")).default;
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });

  it("handles OTP registration, prevents replay, enforces ownership, moderation, admin permissions, enquiries, and suspension", async () => {
    const userAAgent = request.agent(app);
    const userBAgent = request.agent(app);
    const adminAgent = request.agent(app);

    // 1. User A sends OTP
    const otpRes = await userAAgent
      .post("/api/v1/auth/send-otp")
      .send({ mobile: "+919876543210" });
    expect(otpRes.status).toBe(200);
    const challengeIdA = otpRes.body.data.challengeId;
    expect(challengeIdA).toBeTruthy();

    // 2. Resend within cooldown fails with 429
    const resendTooFast = await userAAgent
      .post("/api/v1/auth/send-otp")
      .send({ mobile: "+919876543210" });
    expect(resendTooFast.status).toBe(429);

    // 3. Invalid OTP fails & increments attempt counter
    const badVerify = await userAAgent
      .post("/api/v1/auth/verify-otp")
      .send({ challengeId: challengeIdA, mobile: "+919876543210", otp: "999999" });
    expect(badVerify.status).toBe(400);

    // 4. Valid OTP succeeds and creates User A
    const verifyRes = await userAAgent
      .post("/api/v1/auth/verify-otp")
      .send({
        challengeId: challengeIdA,
        mobile: "+919876543210",
        otp: "123456",
        name: "Asha Rao",
      });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.isNewUser).toBe(true);

    // 5. OTP replay is rejected
    const replayRes = await userAAgent
      .post("/api/v1/auth/verify-otp")
      .send({
        challengeId: challengeIdA,
        mobile: "+919876543210",
        otp: "123456",
      });
    expect(replayRes.status).toBe(400);
    expect(replayRes.body.code).toBe("OTP_ALREADY_USED");

    // 5b. Mobile + password registration, duplicate check, login, and wrong-password rejection
    const userCAgent = request.agent(app);
    const pwRegisterRes = await userCAgent
      .post("/api/v1/auth/register")
      .send({
        mobile: "+919876511111",
        password: "Password#2026",
        name: "Kiran Broker",
      });
    expect(pwRegisterRes.status).toBe(201);
    expect(pwRegisterRes.body.data.user.mobile).toBe("+919876511111");

    const dupRegisterRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        mobile: "+919876511111",
        password: "Password#2026",
      });
    expect(dupRegisterRes.status).toBe(409);
    expect(dupRegisterRes.body.code).toBe("ACCOUNT_EXISTS");

    const badPwLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({
        mobile: "+919876511111",
        password: "WrongPassword",
      });
    expect(badPwLogin.status).toBe(401);

    const goodPwLogin = await userCAgent
      .post("/api/v1/auth/login")
      .send({
        mobile: "+919876511111",
        password: "Password#2026",
      });
    expect(goodPwLogin.status).toBe(200);
    const meCheck = await userCAgent.get("/api/v1/auth/me");
    expect(meCheck.status).toBe(200);
    expect(meCheck.body.data.user.mobile).toBe("+919876511111");

    // 6. User A uploads a valid image and verifies invalid upload is rejected
    const invalidUpload = await userAAgent
      .post("/api/v1/uploads/property-images")
      .attach("images", Buffer.from("not-an-image"), {
        filename: "evil.jpg",
        contentType: "image/jpeg",
      });
    expect(invalidUpload.status).toBe(400);
    expect(invalidUpload.body.code).toBe("INVALID_IMAGE_FILE");

    const validUpload = await userAAgent
      .post("/api/v1/uploads/property-images")
      .attach("images", VALID_JPEG, {
        filename: "living.jpg",
        contentType: "image/jpeg",
      });
    expect(validUpload.status).toBe(201);
    const uploadIdA = validUpload.body.data.uploads[0].uploadId;
    const storageKeyA = validUpload.body.data.uploads[0].storageKey;

    // 7. User A submits a property (attempting to spoof source/status fails silently via server derivation)
    const createPropRes = await userAAgent
      .post("/api/v1/users/me/properties")
      .send({
        purpose: "sell",
        categoryId: categoryFlatId,
        title: "Sunlit 3 BHK Apartment in Indiranagar",
        description:
          "Spacious three-bedroom home with wide balcony, ventilation, and dedicated parking.",
        salePrice: 18500000,
        cityId,
        localityId,
        areaValue: 1850,
        areaUnit: "sqft",
        bedrooms: 3,
        bathrooms: 3,
        images: [uploadIdA],
        source: "kulmitr",
        status: "published",
      });
    expect(createPropRes.status).toBe(201);
    const propA = createPropRes.body.data.property;
    expect(propA.source).toBe("user");
    expect(propA.status).toBe("pending");

    // 8. Public API hides pending listing
    const publicBeforeApprove = await request(app).get("/api/v1/properties");
    expect(publicBeforeApprove.status).toBe(200);
    expect(publicBeforeApprove.body.data.length).toBe(0);

    // 9. User B authenticates and cannot edit, delete, or steal User A's property or upload
    const otpB = await userBAgent
      .post("/api/v1/auth/send-otp")
      .send({ mobile: "+919876500000" });
    await userBAgent.post("/api/v1/auth/verify-otp").send({
      challengeId: otpB.body.data.challengeId,
      mobile: "+919876500000",
      otp: "123456",
    });

    const editOther = await userBAgent
      .patch(`/api/v1/users/me/properties/${propA._id}`)
      .send({ title: "Hijacked Title Here" });
    expect(editOther.status).toBe(404);

    const deleteOther = await userBAgent.delete(
      `/api/v1/users/me/properties/${propA._id}`
    );
    expect(deleteOther.status).toBe(404);

    const attachOtherUpload = await userBAgent
      .post("/api/v1/users/me/properties")
      .send({
        purpose: "rent",
        categoryId: categoryFlatId,
        title: "Attempted Upload Theft Listing",
        description:
          "Trying to attach another user upload must be blocked cleanly by backend.",
        monthlyRent: 40000,
        cityId,
        localityId,
        areaValue: 1200,
        areaUnit: "sqft",
        images: [uploadIdA],
      });
    expect(attachOtherUpload.status).toBe(403);

    // 10. Regular user cannot access Super Admin endpoints
    const nonAdminAttempt = await userAAgent.get("/api/v1/admin/dashboard/overview");
    expect(nonAdminAttempt.status).toBe(401);

    // 11. Super Admin logs in separately
    const adminLogin = await adminAgent
      .post("/api/v1/admin/auth/login")
      .send({ username: "superadmin", password: "SuperSecretAdmin#2026" });
    expect(adminLogin.status).toBe(200);

    // 12. Super Admin approves User A's listing -> now visible publicly without private owner data
    const approveRes = await adminAgent.post(
      `/api/v1/admin/properties/${propA._id}/approve`
    );
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.property.status).toBe("published");

    const publicAfterApprove = await request(app).get("/api/v1/properties");
    expect(publicAfterApprove.body.data.length).toBe(1);
    const listedItem = publicAfterApprove.body.data[0];
    expect(listedItem.sourceLabel).toBe("User Listing");
    expect(listedItem.ownerUserId).toBeUndefined();

    // 13. Public visitor submits callback enquiry -> saved with preferredTimeSlot, trackable; admin updates callback & adds note
    const enquiryRes = await request(app).post("/api/v1/enquiries").send({
      propertyId: propA._id,
      customerName: "Vikram Patel",
      mobile: "9811122233",
      email: "vikram@example.com",
      contactIntent: "callback",
      preferredTimeSlot: "morning",
      preferredDate: "2027-01-15",
      message: "Interested in viewing this apartment.",
    });
    expect(enquiryRes.status).toBe(201);
    expect(enquiryRes.body.data.enquiryCode).toMatch(/^KM-ENQ-/);
    expect(enquiryRes.body.data.callbackStatus).toBe("requested");
    expect(enquiryRes.body.data.preferredTimeSlot).toBe("morning");
    expect(enquiryRes.body.data.internalNotes).toBeUndefined();

    const trackRes = await request(app).post("/api/v1/enquiries/track").send({
      enquiryCode: enquiryRes.body.data.enquiryCode,
      mobile: "9811122233",
    });
    expect(trackRes.status).toBe(200);
    expect(trackRes.body.data.enquiry.callbackStatus).toBe("requested");

    const adminEnquiries = await adminAgent.get("/api/v1/admin/enquiries");
    expect(adminEnquiries.body.data.length).toBe(1);
    const enqId = adminEnquiries.body.data[0]._id;

    const cbUpdateRes = await adminAgent
      .patch(`/api/v1/admin/enquiries/${enqId}/callback`)
      .send({
        callbackStatus: "scheduled",
        callbackStatusNote: "Call scheduled at 10:30 AM.",
      });
    expect(cbUpdateRes.status).toBe(200);

    const noteRes = await adminAgent
      .post(`/api/v1/admin/enquiries/${enqId}/notes`)
      .send({ note: "Called visitor; visit scheduled." });
    expect(noteRes.status).toBe(201);

    // 13b. Chat feature: User B chats with User A on propA; phone numbers are blocked and mobiles are never exposed
    const selfChatRes = await userAAgent
      .post("/api/v1/chat/threads")
      .send({ propertyId: propA._id });
    expect(selfChatRes.status).toBe(400);
    expect(selfChatRes.body.code).toBe("CANNOT_CHAT_OWN_PROPERTY");

    const startChatRes = await userBAgent
      .post("/api/v1/chat/threads")
      .send({
        propertyId: propA._id,
        initialMessage: "Hi, is this apartment still available?",
      });
    expect(startChatRes.status).toBe(201);
    const threadId = startChatRes.body.data.thread.id;
    expect(JSON.stringify(startChatRes.body.data)).not.toContain("9876543210");

    const blockedPhoneChat = await userBAgent
      .post(`/api/v1/chat/threads/${threadId}/messages`)
      .send({ body: "Call me on 9876543210" });
    expect(blockedPhoneChat.status).toBe(400);
    expect(blockedPhoneChat.body.code).toBe("PHONE_NUMBER_BLOCKED");

    const ownerReplyRes = await userAAgent
      .post(`/api/v1/chat/threads/${threadId}/messages`)
      .send({ body: "Yes, it is available for visit this weekend." });
    expect(ownerReplyRes.status).toBe(201);

    // 14. Material edit by User A sends published listing back to pending
    const editMine = await userAAgent
      .patch(`/api/v1/users/me/properties/${propA._id}`)
      .send({ salePrice: 19000000 });
    expect(editMine.status).toBe(200);
    expect(editMine.body.data.property.status).toBe("pending");

    // Re-approve for suspension test
    await adminAgent.post(`/api/v1/admin/properties/${propA._id}/approve`);

    // 14b. Broker/Builder creates an unlisted share-only property with price/size ranges & video link
    const shareOnlyRes = await userBAgent
      .post("/api/v1/users/me/properties")
      .send({
        purpose: "sell",
        categoryId: categoryFlatId,
        listerRole: "broker",
        listOnMarketplace: false,
        showListerContactOnShare: true,
        listerContact: {
          displayName: "Rohan Broker",
          companyOrProject: "Metro Homes",
          phone: "+919876500000",
        },
        title: "Private Share Only 2 & 3 BHK Residences",
        description:
          "Exclusive pre-launch units shared privately via link with price and size range.",
        priceMode: "range",
        salePriceMin: 8000000,
        salePriceMax: 12000000,
        areaMode: "range",
        areaValueMin: 1100,
        areaValueMax: 1750,
        areaUnit: "sqft",
        cityId,
        localityId,
        videos: [{ kind: "link", url: "https://youtu.be/dQw4w9WgXcQ", title: "Tour" }],
      });
    expect(shareOnlyRes.status).toBe(201);
    const shareOnlyProp = shareOnlyRes.body.data.property;
    expect(shareOnlyProp.status).toBe("unlisted");
    expect(shareOnlyProp.shareToken).toMatch(/^km-/);

    // Must NOT appear in public marketplace search
    const publicListCheck = await request(app).get("/api/v1/properties");
    expect(
      publicListCheck.body.data.some((p) => p.id === String(shareOnlyProp._id))
    ).toBe(false);

    // MUST be accessible via /api/v1/properties/share/:token with listerContact
    const sharedFetch = await request(app).get(
      `/api/v1/properties/share/${shareOnlyProp.shareToken}`
    );
    expect(sharedFetch.status).toBe(200);
    expect(sharedFetch.body.data.property.listerContact.displayName).toBe(
      "Rohan Broker"
    );
    expect(sharedFetch.body.data.property.salePriceMax).toBe(12000000);

    // 15. Super Admin creates KulMitra inventory (rent) and verifies mark-sold is rejected on rent
    const kulmitrRent = await adminAgent.post("/api/v1/admin/properties").send({
      purpose: "rent",
      categoryId: categoryFlatId,
      title: "KulMitra Managed 2 BHK Lease",
      description:
        "Managed residential flat available for long-term lease with transparent terms.",
      monthlyRent: 45000,
      cityId,
      localityId,
      areaValue: 1300,
      areaUnit: "sqft",
      status: "published",
      featured: true,
    });
    expect(kulmitrRent.status).toBe(201);
    expect(kulmitrRent.body.data.property.source).toBe("kulmitr");

    const invalidSold = await adminAgent.post(
      `/api/v1/admin/properties/${kulmitrRent.body.data.property._id}/mark-sold`
    );
    expect(invalidSold.status).toBe(400);

    // 16. Suspending User A unpublishes their listings and blocks user endpoints
    const userIdA = verifyRes.body.data.user.id;
    const suspendRes = await adminAgent
      .patch(`/api/v1/admin/users/${userIdA}/status`)
      .send({ accountStatus: "suspended" });
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data.unpublishedListingsCount).toBe(1);

    // Existing active session is immediately revoked -> 401
    const blockedMe = await userAAgent.get("/api/v1/users/me/properties");
    expect(blockedMe.status).toBe(401);

    // Re-login attempt by suspended user is rejected with 403 ACCOUNT_SUSPENDED
    const suspendedOtp = await request(app)
      .post("/api/v1/auth/send-otp")
      .send({ mobile: "+919876543210" });
    if (suspendedOtp.status === 200) {
      const suspendedVerify = await request(app)
        .post("/api/v1/auth/verify-otp")
        .send({
          challengeId: suspendedOtp.body.data.challengeId,
          mobile: "+919876543210",
          otp: "123456",
        });
      expect(suspendedVerify.status).toBe(403);
      expect(suspendedVerify.body.code).toBe("ACCOUNT_SUSPENDED");
    }

    // 17. Dashboard KPIs reflect real DB records
    const kpiRes = await adminAgent.get("/api/v1/admin/dashboard/overview");
    expect(kpiRes.status).toBe(200);
    expect(kpiRes.body.data.kpis.totalUsers).toBe(3);
    expect(kpiRes.body.data.kpis.kulmitrProperties).toBe(1);
    expect(kpiRes.body.data.kpis.userProperties).toBe(2);
    expect(kpiRes.body.data.kpis.totalEnquiries).toBe(1);

    // Clean up test uploaded file
    const uploadedDiskPath = path.resolve("uploads", storageKeyA);
    if (fs.existsSync(uploadedDiskPath)) {
      fs.unlinkSync(uploadedDiskPath);
    }
    await OtpChallenge.deleteMany({});
  });
});
