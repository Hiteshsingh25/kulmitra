# KulMitra Real Estate Platform — Complete Architecture & Feature Guide

**KulMitra** is a full-stack real-estate brokerage and open property marketplace with an integrated **Website Customization CMS**. It connects home buyers, renters, registered property owners, and KulMitra's internal brokerage operations on a unified **Next.js 15 + Express + MongoDB** platform.

> For a dedicated deep dive into every Admin sidebar screen, see [ADMIN_PANEL_GUIDE.md](file:///C:/Users/shekh/OneDrive/Desktop/personal%20Project/goal/kulmitra-real/ADMIN_PANEL_GUIDE.md).

---

## 1. Technology Stack & Architecture

- **Frontend**: Next.js 15 (App Router, TypeScript, Tailwind CSS)
  - Server-side rendered (`force-dynamic`) public pages load published CMS configurations, website branding/navigation/contact settings, active categories, services, and live MongoDB listings.
  - Next.js rewrites `/api/v1/*` and `/uploads/*` to `BACKEND_INTERNAL_URL` (default `http://127.0.0.1:5000`) so HTTP-only authentication cookies operate same-origin.
- **Backend**: Node.js + Express (`backend/src/app.js`) under `/api/v1`
  - Security & Middleware: `helmet`, CORS allowlist (`CLIENT_URL`, `ADMIN_URL`), `cookie-parser`, request ID tagging, rate limiting, Zod schema validation, sanitized error responses, Swagger UI (`/api/v1/docs`), and OpenAPI JSON (`/api/v1/openapi.json`).
- **Database**: MongoDB (`mongoose`), local or Atlas (`MONGODB_URI`).
- **File Uploads**: Pluggable `storage.js` provider (`local` disk under `backend/uploads/` in development; swap for S3/Cloudinary before production).

---

## 2. Three Core Surfaces of the Platform

### A. Public Website
Routes accessible without authentication:
- **`/` (Homepage)**: Dynamically assembled from published `WebsitePage` sections via `PageSectionRenderer` (6 hero layout modes with optional video/image/lead form, Property Search bar, Discovery Shortcuts, Property Categories grid, Featured Properties, Latest Published Properties, Why KulMitra, How It Works, Services Showcase, Promo Banner, Live Statistics, and Contact CTA).
- **`/buy` & `/rent`**: Filterable, searchable, paginated property catalogs (`PropertyCatalogClient`) covering **KulMitra brokerage inventory** (`source = "kulmitr"`) and **approved owner listings** (`source = "user"`), clearly badged by listing source.
- **`/property/[slug]`**: Full property detail view with photo gallery (`PropertyGallery`), pricing/area/furnishing/amenities specs, normalized State → City → Locality address display (honoring `showAddressPublicly`), similar published listings, and the **Property Enquiry / Callback Form** (`EnquiryPanel`). Owner mobile numbers are never exposed publicly; all leads go through KulMitra.
- **`/services`**: Live published KulMitra brokerage services (`Service`) alongside active Property Categories and live category listing samples.
- **`/about` & `/contact`**: CMS-managed About Us story/principles and Contact Us page combining `ContactForm` (`/api/v1/contact`) with live `WebsiteSettings.contact` office phones, email, address, WhatsApp, business hours, and Google Maps link.
- **`/privacy` & `/terms`**: Legal informational routes.
- **`/login` & `/register`**: Mobile number + OTP authentication (`MobileAuthFlow`) with country-code selector (`src/lib/phone.ts`).

### B. Registered User Marketplace Area (`/dashboard`)
Protected by regular-user JWT HTTP-only session cookie:
- **Uniform Capabilities**: Every regular user has identical capabilities—there are no tiered user roles or RBAC permissions.
- **Dashboard (`/dashboard`)**: Status counters (`All`, `Pending`, `Published`, `Rejected`, `Inactive`, `Sold`, `Rented`), listing list, edit shortcuts, and soft-delete for own properties.
- **Add / Edit Listing (`/dashboard/properties/new`, `/dashboard/properties/[id]/edit`)**:
  - Dynamically reads `GET /api/v1/property-form-config` for the selected **Purpose** (`sell`/`rent`) and **Property Category**, applying admin-configured field visibility, labels, placeholders, order, min/max values, dropdown options, and image upload limits (`minImages`, `maxImages`, `allowedFormats`, `maxFileSizeMb`).
  - Users can only view, edit, and soft-delete **their own** properties (`ownerUserId`).
  - User-submitted listings default to `source = "user"` and `status = "pending"` until approved by the Super Admin. Editing core fields on an already-published listing returns it to `pending` moderation.
- **Profile (`/dashboard/profile`)**: Update display name, optional email, and city preference.

### C. Super Admin Panel (`/admin`)
Protected by a **separate single Super Admin** account (`SuperAdmin`), session secret (`ADMIN_SESSION_SECRET`), and cookie:
- **Operations Modules**: Dashboard KPIs & Trends (`/admin`), User Management & Suspension (`/admin/users`), All Properties & Moderation Queue (`/admin/properties`), Enquiries CRM & Internal Notes (`/admin/enquiries`), Normalized Locations (`/admin/locations`), MongoDB Analytics (`/admin/analytics`), Audit Logs (`/admin/audit-logs`), and Account Password Settings (`/admin/settings`).
- **Website Management CMS**: Homepage & Page Section Customizer + 6-Layout Hero Editor (`/admin/website/pages`), Branding & Fonts (`/admin/website/branding`), Header & Footer (`/admin/website/navigation`), Services CRUD (`/admin/services`), Property Categories (`/admin/categories`), Contact Details (`/admin/website/contact`), Property Listing Form Rules (`/admin/property-form-config`), Media Library (`/admin/media`), and Global SEO & Upload Limits (`/admin/website/seo`).

---

## 3. MongoDB Data Model Inventory (`backend/src/models/`)

| Model File | Responsibility |
| :--- | :--- |
| `User.js` | Registered marketplace users (mobile, profile, city, `active`/`suspended` status). |
| `OtpChallenge.js` | Single-use hashed OTP challenges with expiry, resend cooldown, and attempt limits. |
| `SuperAdmin.js` | Single privileged administrator record (`SINGLE_SUPER_ADMIN`). |
| `Session.js` | Server-side revocable session store for both users and Super Admin (`subjectType`). |
| `Category.js` | Property categories (`name`, `slug`, `imageUrl`, `icon`, attribute toggles `supportsBedrooms`/`Bathrooms`/`Furnishing`). |
| `Location.js` | Normalized `State`, `City`, and `Locality` collections with active flags. |
| `Property.js` | Property listings (`source`: `kulmitr`/`user`, `status`: `pending`/`published`/`rejected`/`inactive`/`sold`/`rented`, `ownerUserId`, specs, images, `featured`). |
| `Upload.js` | Uploaded property listing image metadata and ownership tracking. |
| `Enquiry.js` | Property enquiries, callback requests, Contact Us submissions, and Hero Lead Form leads (`enquiryCode`, `status`, `internalNotes`). |
| `WebsitePage.js` | CMS configuration per page (`draftConfig`, `publishedConfig`, `revisions[]`, `version`, `seo`). |
| `WebsiteSettings.js` | Singleton (`MAIN_WEBSITE_SETTINGS`) storing branding, header, footer, contact details, SEO defaults, and media upload limits. |
| `Service.js` | Live KulMitra service offerings managed from `/admin/services`. |
| `PropertyFormConfig.js` | Dynamic field rules and image validation rules per purpose (`sell`/`rent`) and optional category override. |
| `MediaAsset.js` | Validated CMS image and video metadata (`url`, `storageKey`, `mimeType`, dimensions, MP4/WebM duration). |
| `AdminAuditLog.js` | Append-only audit events with automatic sensitive-key redaction. |
| `SiteContent.js` | Legacy content collection retained only for one-time migration into `WebsiteSettings` via `seed:cms`. |

---

## 4. Backend REST API Overview (`/api/v1`)

| Prefix | Audience | Purpose |
| :--- | :--- | :--- |
| `/health`, `/docs`, `/openapi.json` | Public / Ops | Health check and interactive Swagger/OpenAPI spec. |
| `/auth` | Public / User | Mobile OTP send/verify, current user `/me`, logout. |
| `/categories`, `/locations` | Public | Active categories and normalized State/City/Locality trees. |
| `/properties` | Public | Featured listings, filtered/paginated catalog, detail by slug. |
| `/enquiries`, `/contact` | Public | Property callback/enquiry submission and general/hero contact leads. |
| `/website`, `/services`, `/property-form-config` | Public | Published page configs, global website settings, active services, and form validation rules. |
| `/users` | Authenticated User | User profile, dashboard counts, and user-owned property CRUD. |
| `/uploads` | User or Admin | Property image uploads (enforcing magic bytes and `WebsiteSettings.mediaLimits`) and cleanup. |
| `/admin/auth` | Super Admin | Admin login, logout, current admin session, password change. |
| `/admin/dashboard`, `/admin/analytics`, `/admin/audit-logs` | Super Admin | Live KPIs, daily trends, aggregations, and audit history. |
| `/admin/users`, `/admin/properties`, `/admin/enquiries` | Super Admin | User moderation, property approval/publishing/featuring, and enquiry CRM. |
| `/admin/categories`, `/admin/locations` | Super Admin | Category CRUD (safe delete) and location hierarchy management. |
| `/admin/website`, `/admin/services`, `/admin/property-form-config`, `/admin/media` | Super Admin | Draft/Preview/Publish/Restore CMS workflow, settings, services CRUD, form rules, and image/video library. |

---

## 5. Key Validation, Security & Integrity Rules

1. **Draft vs. Published CMS Isolation**: Public `/api/v1/website/pages/:slug` only reads `publishedConfig`; edits remain private in `draftConfig` until explicitly published.
2. **XSS / Script Protection**: Arbitrary HTML/JS/CSS injection is disallowed; string fields pass through HTML sanitization (`sanitizeDeepContent`), hex color checks, and strict URL scheme checks (`/` or `http(s)://`, blocking `javascript:`).
3. **Media Verification**: Both CMS media (`/admin/media/upload`) and property photos (`/uploads/property-images`) inspect file magic-byte signatures, MIME matching, file size caps, image width requirements, and MP4/WebM durations rather than trusting file extensions.
4. **Server-Side Form Rule Enforcement**: Hidden/disabled fields, required fields, min/max numeric constraints, allowed options, and image counts configured in `PropertyFormConfig` are validated server-side in `properties.service.js`, not just on the browser.
5. **Safe Deletion Guards**: Categories referenced by active properties and media assets referenced in active/draft CMS configs, settings, services, or categories return `409 Conflict` when deletion is attempted.
6. **Marketplace Ownership & Moderation**: Regular users cannot forge `source = "kulmitr"` or `status = "published"`, cannot access other users' properties or admin routes, and OTP challenges cannot be replayed.

---

## 6. Setup, Seeding & Verification Commands

```powershell
# 1. Seed backend data (from backend/)
npm run seed:categories
npm run seed:locations
npm run seed:cms
npm run admin:create

# 2. Run backend unit + integration tests (from backend/, requires local MongoDB)
npm test

# 3. Start both backend (:5000) & frontend (:3000) from repository root
npm run dev

# 4. Frontend type-check, lint & production build (from repository root)
npx tsc --noEmit
npm run lint
npm run build
```
