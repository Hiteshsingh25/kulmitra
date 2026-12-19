# KulMitra Super Admin Panel Guide

The **KulMitra Admin Panel** (`/admin`) is a dedicated control center for managing both **day-to-day marketplace operations** and **dynamic website customization (CMS)** across the KulMitra Real Estate platform.

---

## 1. Access & Authentication

- **Admin Login Page**: `/admin/login` (e.g., `http://localhost:3000/admin/login`)
- **Single Super Admin Isolation**: Uses a separate `SuperAdmin` identity, separate session signing secret (`ADMIN_SESSION_SECRET`), and separate HTTP-only cookie from regular public marketplace users.
- **No Self-Registration**: Super Admin accounts cannot be created via public signup; credentials are provisioned on the backend via `npm run admin:create` using `ADMIN_INITIAL_USERNAME` and `ADMIN_INITIAL_PASSWORD` in `backend/.env`.
- **View Live Website Shortcut**: The top bar includes a direct link to preview the public site at `/`, plus a secure **Logout** action.

---

## 2. Operations & Marketplace Modules

Accessible from the top **Operations** section of the Admin Sidebar:

### Dashboard (`/admin`)
- Displays live platform KPIs loaded from MongoDB: total & new registered users, total properties (`kulmitr` vs. `user` sources), Buy/Rent counts, Pending approval queue, Published/Sold/Rented counts, and total/open Enquiries.
- Filters metrics by date range (`from`/`to`), city, and listing source (`all`, `kulmitr`, `user`).
- Visualizes recent daily trends (registrations, listings, enquiries) and an activity feed sourced from audit logs.

### Users (`/admin/users`)
- Search and filter registered mobile users by name, mobile number, account status (`active` / `suspended`), and registration date range.
- Inspect a user's profile and all listings they submitted.
- Suspend or reactivate user accounts (with optional admin notes). Suspending an account also unpublishes their active public listings.

### Properties (`/admin/properties`, `/admin/properties/new`, `/admin/properties/[id]/edit`)
- Browse, search, and filter both **KulMitra brokerage inventory** (`source: "kulmitr"`) and **user-submitted listings** (`source: "user"`) across statuses (`pending`, `published`, `rejected`, `inactive`, `sold`, `rented`).
- Create and edit official KulMitra listings using the configured Property Form rules.
- Moderate user submissions: **Approve / Publish**, **Reject** (with reason), **Unpublish**, **Mark Sold / Rented**, **Soft-Delete / Restore**, and toggle **Feature on Homepage** with priority ordering (`featuredOrder`).

### Enquiries (`/admin/enquiries`)
- Centralized inbox for all property enquiries, callback requests, Contact Us submissions, and Homepage Hero Lead Form submissions.
- Filter by status (`new`, `contacted`, `follow_up`, `closed`, `spam`), type (`property` / `contact`), listing purpose, source, or search query.
- Update lead status and attach timestamped **internal admin notes**.

### Locations (`/admin/locations`)
- Manage the normalized location hierarchy (**State → City → Locality**) shared by property listings, search filters, and analytics.
- Search locations, add new States, Cities, or Localities, and activate/deactivate entries.

### Analytics (`/admin/analytics`)
- Live MongoDB aggregations breaking down:
  - Listings by Source, Purpose, Status, and Property Category
  - Listings by City and Top Localities, plus User Registrations by City
  - Enquiries by Status, Source, Purpose, and Type

### Activity / Audit Logs (`/admin/audit-logs`)
- Append-only audit trail recording administrative and system actions (login, moderation decisions, settings updates, CMS draft saves, page publishing, revision restores, media uploads/deletions, category/service edits, and form configuration changes), filterable by actor type and entity type.

### Account Settings (`/admin/settings`)
- Change the Super Admin password (requires current password and a new password of at least 10 characters).

---

## 3. Website Management (CMS) Modules

Accessible under **Website Management** in the Admin Sidebar. All CMS configurations persist in MongoDB (`WebsitePage`, `WebsiteSettings`, `Service`, `Category`, `PropertyFormConfig`, `MediaAsset`) without editing source code.

### Homepage & Pages (`/admin/website/pages`)
Customize the structured sections and SEO of KulMitra's existing public pages:
- **Pages Supported**: `home`, `buy`, `rent`, `services`, `about`, `contact`.
- **Section Controls**:
  - Enable/disable individual predefined sections and reorder them up/down.
  - Edit headings, descriptions, eyebrows, CTAs, labels, spacing (`compact` / `normal` / `spacious`), alignment (`left` / `center` / `right`), colors, layout variants, and images via **Media Picker**.
- **Hero Section Customizer** (Homepage `hero` section):
  - Switch between **6 layouts**:
    - `split` (text + image side by side)
    - `full-bg-image` (background photo + overlay + positioned copy)
    - `full-bg-video` (autoplay muted MP4/WebM background + poster + mobile fallback image)
    - `bg-image-side-form` (background photo + side lead form)
    - `text-image-form` (copy + lead form opposite hero image)
    - `minimal` (typography-led clean hero)
  - Customize headlines, highlighted accent text, primary/secondary CTA buttons & links, height, content width, overlay opacity, border radius, and typography sizing.
  - Configure the embedded **Hero Lead Form** (enable/disable, position, width, title, button label, success message, and ordered/required fields from `name`, `mobile`, `email`, `propertyRequirement`, `preferredLocation`, `message`), which submits directly into the backend Enquiry system (`/api/v1/contact`).
- **Draft, Preview, Publish & Revision History**:
  - **Save Draft**: saves edits to `draftConfig` in MongoDB; public visitors never see unpublished drafts.
  - **Save & Refresh Preview**: validates and previews the draft live across **Desktop**, **Tablet (768px)**, and **Mobile (390px)** viewports inside the admin workspace.
  - **Publish Live**: copies `draftConfig` to `publishedConfig`, increments the page version, and saves a revision snapshot.
  - **Revisions Tab**: restore any previous published snapshot into Draft or republish it immediately.
- **Page SEO Tab**: configure page-specific `<title>`, meta description, Open Graph image, and canonical URL.

> Note: Legacy `/admin/content` redirects directly to `/admin/website/pages`.

### Branding Settings (`/admin/website/branding`)
- Manage **Website Name**, **Tagline**, **Logo URL**, **Favicon URL** (via Media Picker), color tokens (**Primary**, **Secondary Surface**, **Accent**), and supported font pairings (**Heading Font** and **Body Font**).

### Header & Footer (`/admin/website/navigation`)
- Configure header logo visibility, **sticky header** behavior, background/text colors, CTA button visibility/label/destination, and ordered desktop/mobile navigation links.
- Configure footer logo visibility, background/text colors, description, copyright line, and ordered **Quick Links** and **Explore Links** columns.

### Services Management (`/admin/services`)
- Create, edit, reorder, activate/deactivate, and delete KulMitra services (`title`, `slug`, `description`, `imageUrl`, `icon`, `ctaLabel`, `ctaHref`, `sortOrder`, `isActive`).
- Only **active** services appear on `/services` and in the homepage Services Showcase section. No sample services are published automatically unless added/activated by the Admin.

### Property Categories (`/admin/categories`)
- Add, edit, activate/deactivate, reorder, and delete property categories (`Plot / Land`, `Flat / Apartment`, `Villa`, `Independent House`, `Commercial Property`, or custom categories).
- Configure category `imageUrl`, icon, description, and supported attributes (`supportsBedrooms`, `supportsBathrooms`, `supportsFurnishing`).
- Used consistently across Homepage categories, Buy/Rent search filters, Property details, and User/Admin Property Forms. Deletion is blocked (`409`) if properties still reference the category.

### Contact Information (`/admin/website/contact`)
- Single source of truth for **Business Name**, **Primary & Alternate Mobile Numbers**, **WhatsApp Number**, **Email**, **Office Address**, **City/State**, **Google Maps URL**, **Business Hours**, and **Social Media Links** (`facebook`, `instagram`, `linkedin`, `youtube`, `x`).
- Updates propagate automatically to the Footer, Contact Us page (`/contact`), and CTA sections.

### Listing Form Config (`/admin/property-form-config`)
- Configure the **Add / Edit Property Form** separately by **Purpose** (`sell` vs. `rent`) and optional **Category Overrides**.
- For each property field (`title`, `description`, `salePrice`, `monthlyRent`, `securityDeposit`, `availableFrom`, `areaValue`, `areaUnit`, `bedrooms`, `bathrooms`, `furnishing`, `amenities`, `addressLine`, `showAddressPublicly`), configure:
  - **Enabled** / **Required** flags
  - Custom **Label** and **Placeholder**
  - Field **Order** (move up/down)
  - Numeric **Min / Max** bounds and comma-separated dropdown **Options**
- Configure **Image Upload Rules** (`minImages`, `maxImages`, `maxFileSizeMb`, `recommendedDimensions`, and allowed formats `JPEG` / `PNG` / `WebP`).
- Rules are **enforced on both the frontend form and the backend API**.

### Media Management (`/admin/media`)
- Upload, search, filter (`All` / `Images` / `Videos`), preview, copy URLs, and reuse media across Hero backgrounds, Category cards, Services, Promo banners, and Open Graph metadata.
- Backend validates file signatures (magic bytes), MIME types, dimensions (images), duration (MP4/WebM videos), and size limits.
- **Safe Delete**: prevents deleting any media asset still referenced in a page's draft/published config, settings, service, or category.

### SEO Settings (`/admin/website/seo`)
- Configure global fallback SEO defaults (**Default Title**, **Default Meta Description**, **Default Open Graph Image**, **Canonical Base URL**).
- Configure backend **Media Upload Validation Limits** (`imageMaxSizeMb`, `imageMinWidthPx`, `videoMaxSizeMb`, `videoMaxDurationSec`).

---

## 4. Security & Scope Boundaries

- Designed strictly as a **controlled CMS for the single KulMitra Real Estate website** (not a multi-tenant website builder).
- Arbitrary `<script>` tags, executable HTML/JS, and unsafe `javascript:` URLs are stripped or rejected by backend Zod validation and sanitization.
- Existing marketplace rules—including single Super Admin auth isolation, uniform public user accounts, listing ownership, moderation (`pending` → `published`), and source immutability (`kulmitr` vs `user`)—remain unchanged.
