export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "KulMitra Real Estate Marketplace API",
    version: "2.0.0",
    description:
      "Phase 2 API for KulMitra brokerage inventory, user property marketplace, enquiries, and single Super Admin management.",
  },
  servers: [{ url: "/api/v1" }],
  tags: [
    { name: "Auth", description: "Regular user mobile + OTP authentication" },
    { name: "Public", description: "Public property discovery, categories, locations, enquiries" },
    { name: "User", description: "Authenticated user profile and owned listings" },
    { name: "Uploads", description: "Authenticated property image uploads" },
    { name: "AdminAuth", description: "Separate Super Admin authentication" },
    { name: "Admin", description: "Single Super Admin operations" },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["Public"],
        summary: "Health check",
        responses: { 200: { description: "Service is healthy" } },
      },
    },
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register user with mobile number and password",
        responses: { 201: { description: "Registered and signed in" }, 409: { description: "Account already exists" } },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Sign in user with mobile number and password",
        responses: { 200: { description: "Signed in" }, 401: { description: "Invalid credentials" } },
      },
    },
    "/auth/send-otp": {
      post: {
        tags: ["Auth"],
        summary: "Send OTP challenge to mobile number",
        responses: { 200: { description: "Challenge created" }, 429: { description: "Rate limited" } },
      },
    },
    "/auth/verify-otp": {
      post: {
        tags: ["Auth"],
        summary: "Verify OTP and issue user session cookie",
        responses: { 200: { description: "Authenticated" }, 400: { description: "Invalid OTP" } },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Revoke active user session",
        responses: { 200: { description: "Signed out" } },
      },
    },
    "/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Get current authenticated user profile",
        responses: { 200: { description: "User profile" }, 401: { description: "Unauthorized" } },
      },
    },
    "/properties": {
      get: {
        tags: ["Public"],
        summary: "Search and filter published properties",
        responses: { 200: { description: "Paginated published properties" } },
      },
    },
    "/properties/featured": {
      get: {
        tags: ["Public"],
        summary: "Get featured published properties",
        responses: { 200: { description: "Featured properties" } },
      },
    },
    "/properties/slug/{slug}": {
      get: {
        tags: ["Public"],
        summary: "Get published property details by slug",
        responses: { 200: { description: "Property detail" }, 404: { description: "Not found" } },
      },
    },
    "/enquiries": {
      post: {
        tags: ["Public"],
        summary: "Submit a property enquiry or callback request",
        responses: { 201: { description: "Enquiry saved" } },
      },
    },
    "/enquiries/track": {
      post: {
        tags: ["Public"],
        summary: "Track callback/enquiry status using reference code and mobile",
        responses: { 200: { description: "Enquiry status" }, 404: { description: "Not found" } },
      },
    },
    "/chat/threads": {
      get: {
        tags: ["User"],
        summary: "List user property chat threads",
        responses: { 200: { description: "Chat threads" } },
      },
      post: {
        tags: ["User"],
        summary: "Start or open a property chat thread (phone numbers blocked)",
        responses: { 201: { description: "Chat thread created" } },
      },
    },
    "/users/me/callbacks": {
      get: {
        tags: ["User"],
        summary: "List signed-in user's callback requests and status",
        responses: { 200: { description: "User callbacks" } },
      },
    },
    "/contact": {
      post: {
        tags: ["Public"],
        summary: "Submit a general contact enquiry",
        responses: { 201: { description: "Contact enquiry saved" } },
      },
    },
    "/users/me/properties": {
      get: {
        tags: ["User"],
        summary: "List signed-in user's own properties",
        responses: { 200: { description: "User's properties" } },
      },
      post: {
        tags: ["User"],
        summary: "Submit a new property listing (defaults to pending)",
        responses: { 201: { description: "Submitted for review" } },
      },
    },
    "/uploads/property-images": {
      post: {
        tags: ["Uploads"],
        summary: "Upload up to 10 validated JPEG/PNG/WebP property images",
        responses: { 201: { description: "Uploaded" } },
      },
    },
    "/admin/auth/login": {
      post: {
        tags: ["AdminAuth"],
        summary: "Authenticate single Super Admin",
        responses: { 200: { description: "Admin signed in" } },
      },
    },
    "/admin/dashboard/overview": {
      get: {
        tags: ["Admin"],
        summary: "Real MongoDB KPI totals",
        responses: { 200: { description: "KPIs" } },
      },
    },
    "/admin/properties": {
      get: {
        tags: ["Admin"],
        summary: "List all properties across statuses",
        responses: { 200: { description: "Admin property list" } },
      },
      post: {
        tags: ["Admin"],
        summary: "Create KulMitra-sourced property",
        responses: { 201: { description: "Created" } },
      },
    },
  },
};
