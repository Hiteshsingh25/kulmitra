# KulMitra Real Estate Marketplace & Website CMS

KulMitra is a real-estate brokerage and open property marketplace built with **Next.js 15 (App Router, TypeScript, Tailwind CSS)** and a modular **Express + MongoDB (Mongoose)** backend, complete with an integrated **Super Admin Website CMS**.

## Architecture Overview

- **Public Website (`/`, `/buy`, `/rent`, `/property/[slug]`, `/services`, `/about`, `/contact`, `/login`, `/register`)**:
  - Browse published KulMitra brokerage inventory (`source = "kulmitr"`) and approved user-submitted listings (`source = "user"`).
  - Server-side search, filters, sorting, pagination, and public property/contact enquiry submission.
- **Regular User Area (`/dashboard`, `/dashboard/properties/new`, `/dashboard/properties/[id]/edit`, `/dashboard/profile`)**:
  - Mobile-number + OTP authentication (HTTP-only signed session cookie).
  - Uniform user capabilities (no regular-user roles or RBAC).
  - Users can create, view, edit, and soft-delete only their own properties (`status = "pending"` by default until Super Admin approval).
- **Super Admin Panel (`/admin`, `/admin/login`)**:
  - Separate authentication and session secret for the **single Super Admin** account.
  - Manage users (suspend/reactivate), all properties & moderation queue, KulMitra inventory, enquiries + internal notes, categories, normalized locations, real MongoDB analytics, and append-only audit logs.
  - **Website Management CMS**: Homepage & Page Section Management (`home`, `buy`, `rent`, `services`, `about`, `contact`), 6-layout Hero Customizer (images, MP4/WebM videos, overlay, typography, lead form), Branding, Header & Footer, Contact Details, Services CRUD, Property Listing Form Config (server-enforced per Sell/Rent and Category), Media Library (magic-byte + dimension/duration validation), Global/Page SEO, Draft -> Desktop/Tablet/Mobile Preview -> Publish workflow, and Revision History Restore.

## Prerequisites

- **Node.js** `>= 20.18`
- **MongoDB** `>= 7.0` running locally or via Atlas

## Setup & Environment Variables

### 1. Backend Setup (`backend/`)

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` with your MongoDB URI, distinct random secrets (`JWT_SECRET`, `ADMIN_SESSION_SECRET`), and initial Super Admin credentials (`ADMIN_INITIAL_USERNAME`, `ADMIN_INITIAL_PASSWORD`).

Seed reference categories, locations, Website CMS defaults, and provision the single Super Admin:

```powershell
npm run seed:categories
npm run seed:locations
npm run seed:cms
npm run admin:create
```

Start the backend API server (default port `5000`):

```powershell
npm run dev
```

Interactive OpenAPI / Swagger documentation is available at:
- `http://127.0.0.1:5000/api/v1/docs`
- `http://127.0.0.1:5000/api/v1/openapi.json`

### 2. Frontend & Combined Development Setup (repository root)

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

`npm run dev` starts both the Express backend (`http://127.0.0.1:5000`) and the Next.js frontend (`http://localhost:3000`) together (or run `npm run dev:backend` and `npm run dev:frontend` separately). Next.js proxies `/api/v1/*` and `/uploads/*` to `BACKEND_INTERNAL_URL` (`http://127.0.0.1:5000`) via `next.config.ts` so HTTP-only cookies work same-origin.

## Provider Configuration (Before Production)

1. **OTP SMS Provider (`OTP_PROVIDER`, `OTP_API_KEY`, `OTP_SENDER_ID`)**:
   - In `development` / `test`, `OTP_PROVIDER=mock` uses `DEV_MOCK_OTP` (`123456` in `.env.example`). Mock OTP is blocked when `NODE_ENV=production`.
   - Implement your production SMS gateway inside `backend/src/config/otp-provider.js`.
2. **Cloud Image Storage (`UPLOAD_PROVIDER`)**:
   - `local` disk storage (`backend/uploads/properties/`) is intended for local development only. Configure an S3-compatible or Cloudinary adapter in `backend/src/config/storage.js` for production.
3. **Notification Channel (`NOTIFICATION_PROVIDER`)**:
   - Configure email/SMS/WhatsApp enquiry alerts in `backend/src/config/notification-provider.js`. Enquiry persistence succeeds even if notification delivery fails.

## Scripts & Testing

```powershell
# Backend unit & API integration tests (uses mongodb://127.0.0.1:27017/kulmitr_test)
cd backend
npm test

# Frontend checks & production build (from repo root)
npx tsc --noEmit
npm run lint
npm run build
```
