# Implementation Log — Mustika 88 Integrated Showroom

## Phase 1 — Project Foundation

**Tanggal:** 2026-11-26  
**Branch:** `chore/phase-1-foundation`  
**Status:** Selesai & Tervalidasi Penuh (siap direview untuk merge ke `main`).

### 1. Ringkasan Pekerjaan

- Membuat `.gitignore` untuk memastikan `node_modules/`, `.env`, `.env.*` (kecuali `.env.example`), `dist/`, dan log tidak masuk ke Git.
- Membuat backend Express + TypeScript (`backend/`) lengkap dengan struktur modular (`config/`, `controllers/`, `services/`, `routes/`, `middlewares/`, `workers/`, `validators/`, `utils/`), validasi environment berbasis Zod, `AppError`, `notFoundHandler`, `errorHandler`, helper `Decimal(15, 0)` (`decimal.ts`), helper `Asia/Jakarta` `Intl.DateTimeFormat.formatToParts()` (`dateWib.ts`), dan endpoint `GET /api/health`.
- Menyusun `backend/prisma/schema.prisma` (13 model, 14 enum) sesuai Technical Design Baseline v1.2.2 + Approved Operational Patches serta memvalidasi schema menggunakan `prisma validate`.
- Menghasilkan SQL DDL awal via `prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script` dan menyusun `backend/prisma/migrations/20261126000000_init/migration.sql` beserta ketiga Partial Unique Indexes wajib (PRD Section 11.2):
  1. `idx_unique_primary_image_per_vehicle`
  2. `idx_unique_active_sale_per_vehicle`
  3. `idx_unique_active_cleanup_per_path`
- Menerapkan migration `20261126000000_init` ke PostgreSQL 18 (`mustika88_db`, port `5432`) melalui `prisma migrate deploy`.
- Menyusun dan menjalankan seed idempotent (`backend/prisma/seed.ts`) untuk `Admin` (via `ADMIN_SEED_EMAIL` & `ADMIN_SEED_PASSWORD` di `backend/.env` dengan hash `bcryptjs`), `RoundRobinState (id=1)`, dan `WebsiteSetting (id=1)`.
- Membuat frontend React + TypeScript + Vite + Tailwind CSS (`frontend/`) lengkap dengan React Router (semua route PRD 3.3), `PublicLayout`, `AdminLayout` (desktop-only `min-w-[1240px]`, fixed left sidebar `250px`), Axios client (`withCredentials: true`), formatter Rupiah string, dan pengecekan live `/api/health`.
- Menambahkan test suite Phase 1 (`backend/tests/phase1.foundation.test.ts`), termasuk verifikasi 13 tabel, 3 partial unique indexes (eksistensi dan negative enforcement), `RoundRobinState` `ON DELETE SET NULL`, serta dokumentasi di `README.md` dan `docs/`.

### 2. Hasil Verifikasi & Testing Aktual

- **PostgreSQL Connection (`prisma migrate status`)**: Terhubung ke `PostgreSQL 18.7` (`localhost:5432/mustika88_db`), `Database schema is up to date!`.
- **Prisma Migration (`prisma migrate deploy`)**: Migration `20261126000000_init` berhasil diterapkan.
- **Verifikasi Tabel & Indexes**:
  - `13` tabel terverifikasi pada schema `public`: `Admin`, `AuditLog`, `DailySequence`, `HermesOutbox`, `LeadNotification`, `Marketing`, `RoundRobinState`, `SalesRecord`, `StorageCleanupJob`, `Vehicle`, `VehicleMedia`, `WebhookEventLog`, `WebsiteSetting`.
  - `3` partial unique indexes terverifikasi pada `pg_indexes`: `idx_unique_primary_image_per_vehicle`, `idx_unique_active_sale_per_vehicle`, `idx_unique_active_cleanup_per_path`.
- **Database Seed (`prisma db seed`)**: Berhasil (`admins: 1`, `roundRobinId: 1`, `websiteSettingId: 1`).
- **Backend Test Suite (`vitest run`)**: **11 passed (11)** (`Test Files: 1 passed`), mencakup 5 unit & Express tests serta 6 PostgreSQL integration & partial unique index enforcement tests.
- **Backend Typecheck & Build**: `tsc --noEmit`, `tsc`, dan typecheck untuk `prisma/seed.ts` serta `tests/phase1.foundation.test.ts` lulus tanpa error.
- **Frontend Typecheck & Build**: `tsc --noEmit && vite build` lulus (`1666 modules transformed`).
- **Live `/api/health` & Frontend–Backend Connectivity**:
  - Direct `GET http://localhost:5000/api/health` → `200 OK` (`status: "ok"`, `database: "connected"`).
  - Frontend `GET http://localhost:5173/` → `200 OK`, proxy `GET http://localhost:5173/api/health` → `200 OK` (`status: "ok"`, `database: "connected"`).

### 3. Kendala yang Ditemukan & Solusi Selama Phase 1

1. **PowerShell ExecutionPolicy memblokir `npm.ps1` / `npx.ps1`**: Diselesaikan dengan menggunakan `npm.cmd` dan `npx.cmd`.
2. **npm 11 `allowScripts` memblokir postinstall `@prisma/engines` & `@prisma/client`**: Diselesaikan dengan `npm.cmd install-scripts approve @prisma/client @prisma/engines prisma esbuild` diikuti `npx.cmd prisma generate`.
3. **PowerShell 5.1 `Invoke-WebRequest` tidak mendukung `-SkipHttpErrorCheck`**: Diselesaikan menggunakan probe HTTP berbasis Node `fetch()` saat verifikasi end-to-end Vite ↔ Express.
4. **Error autentikasi `P1000` awal pada `mustika88_dev`**: Teratasi setelah reset password role `mustika88_dev` pada PostgreSQL 18 (port `5432`) dan sinkronisasi dengan `backend/.env`.

---

## Phase 2 — Workstream 2A: Security, Authentication, CSRF, Rate Limiting & Core Middlewares

**Tanggal:** 2026-11-26  
**Branch:** `feature/authentication` *(bercabang dari `chore/phase-1-foundation`)*  
**Status:** Selesai & Tervalidasi; menunggu review sebelum lanjut ke Workstream 2B (`feature/vehicle-management`).

### 1. Ringkasan Pekerjaan

- Memasang dependencies baru di `backend/`: `jsonwebtoken`, `express-rate-limit`, dan `@types/jsonwebtoken`.
- Memperluas konfigurasi environment pada `backend/src/config/env.ts` & `backend/.env.example` untuk JWT, HttpOnly cookie flags (`COOKIE_SECURE`, `AUTH_COOKIE_NAME`), CSRF (`CSRF_COOKIE_NAME`, `CSRF_SECRET` / HMAC domain separation), `TRUST_PROXY`, dan rate limiting.
- Mengimplementasikan JWT helper (`backend/src/utils/jwt.ts` — `HS256`, validasi payload & expiry), middleware autentikasi Admin (`backend/src/middlewares/auth.middleware.ts`), dan proteksi CSRF HMAC double-submit cookie (`backend/src/middlewares/csrf.middleware.ts`) untuk seluruh mutasi (`POST`, `PUT`, `PATCH`, `DELETE`).
- Mengimplementasikan rate limiting factory & instances (`backend/src/middlewares/rateLimit.middleware.ts`) untuk endpoint login dan persiapan endpoint public lead.
- Menambahkan `validateRequest` Zod middleware (`backend/src/middlewares/validate.middleware.ts`), memperluas `errorHandler.ts` untuk `INVALID_JSON` serta error Prisma (`P2002`, `P2025`, `P2003`), serta membuat `auditLog.service.ts` dengan sanitasi field sensitif otomatis.
- Mengimplementasikan modul Auth (`auth.validator.ts`, `auth.service.ts`, `auth.controller.ts`, `auth.route.ts`) dan memasang proteksi terpusat `requireAdminAuth` + `requireCsrfForMutations` pada `/api/admin` di `backend/src/app.ts`.

### 2. Hasil Verifikasi & Testing Aktual

- **Backend Test Suite (`npm.cmd test`)**: **21 passed (21)** (`Test Files: 2 passed (2)`):
  - `tests/phase1.foundation.test.ts`: `11 passed`
  - `tests/phase2.auth.test.ts`: `10 passed` (CSRF token cookie, invalid JSON & payload, invalid/inactive login, HttpOnly + SameSite=Lax cookie tanpa kebocoran token/hash, expired/tampered/inactive JWT, proteksi `/api/admin/*` untuk `POST`/`PUT`/`PATCH`/`DELETE`, logout + CSRF, rate limiting `429`, AuditLog sanitization, dan `validateRequest` middleware).
- **Backend Typecheck & Build**: `npm.cmd run typecheck`, `npm.cmd run build`, serta `tsc --noEmit` untuk `prisma/seed.ts`, `tests/phase1.foundation.test.ts`, dan `tests/phase2.auth.test.ts` lulus tanpa error.

---

## Phase 2 — Workstream 2B: Vehicle Management, Public Catalog & Media Management

**Tanggal:** 2026-11-26  
**Branch:** `feature/vehicle-management` *(bercabang dari `feature/authentication` commit `e3d7eb1`)*  
**Status:** Selesai & Tervalidasi; menunggu review sebelum lanjut ke Workstream 2C (`feature/sales-management`).

### 1. Ringkasan Pekerjaan

- Memasang dependencies baru di `backend/`: `multer`, `@supabase/supabase-js`, dan `@types/multer`.
- Memperbarui `backend/prisma/schema.prisma` dan menerapkan migration `20261126063500_vehicle_category_to_string` (`ALTER COLUMN "category" TYPE TEXT` + `DROP TYPE "VehicleCategory"`) dengan menjaga `Vehicle_category_idx` dan seluruh 3 partial unique indexes tetap utuh.
- Mengimplementasikan abstraksi `StorageProvider` (`SupabaseStorageAdapter` untuk produksi/non-test dan `MockStorageAdapter` khusus `NODE_ENV=test` tanpa fallback diam-diam di non-test), `enqueueStorageCleanupJobs` idempotent (`ON CONFLICT ... WHERE ... DO NOTHING`), serta `uploadVehicleImagesMiddleware` (MIME + magic-bytes validation).
- Mengimplementasikan Admin Vehicle CRUD, status management (`DRAFT`/`AVAILABLE`/`BOOKING`, penolakan `SOLD` langsung & penolakan ubah unit `SOLD`), soft delete (`isArchived = true`) vs hard delete + `StorageCleanupJob(VEHICLE_DELETED)`, `AuditLog`, serialisasi `catalogPrice` sebagai `String`, serta Public Catalog & Detail API (menyembunyikan `DRAFT`, `SOLD`, `isArchived = true` dengan `404`).
- Mengimplementasikan Vehicle Media Management: multi-image upload + `UPLOAD_ROLLBACK`, reorder, atomic primary switch, delete image (`MEDIA_DELETED`) + auto-promote gambar `sortOrder` terkecil bila primary dihapus, serta video external URL (`storagePath = null`).

### 2. Hasil Verifikasi & Testing Aktual

- **Prisma Migration & Client**: `20261126063500_vehicle_category_to_string` berhasil diterapkan (`Database schema is up to date!`), `prisma generate` berhasil (`v6.19.3`), kolom `Vehicle.category` bertipe `text`, `Vehicle_category_idx` dan seluruh 3 partial unique indexes terverifikasi aktif.
- **Backend Test Suite (`npm.cmd test`)**: **29 passed (29)** (`Test Files: 3 passed (3)`):
  - `tests/phase1.foundation.test.ts`: `11 passed`
  - `tests/phase2.auth.test.ts`: `10 passed`
  - `tests/phase2.vehicle-media.test.ts`: `8 passed`
- **Backend Typecheck & Build**: `npm.cmd run typecheck`, `npm.cmd run build`, serta `tsc --noEmit` untuk `prisma/seed.ts` dan seluruh 3 file test lulus (`exit code 0`).

---

## Phase 2 — Workstream 2C: Sales Management & Dashboard Overview

**Tanggal:** 2026-11-26  
**Branch:** `feature/sales-management` *(bercabang dari `feature/vehicle-management` commit `268b03f`)*  
**Status:** Selesai & Tervalidasi; menunggu review sebelum lanjut ke Workstream 2D (`feature/marketing-management`).

### 1. Ringkasan Pekerjaan

- Memperluas [dateWib.ts](file:///c:/Mustika88-Marketing-Center/backend/src/utils/dateWib.ts) dengan helper batas awal/akhir hari dan bulan (`getWibCurrentMonthWindow`, `getWibLastNMonths`, `getWibDayStartUtc`, `getWibDayEndExclusiveUtc`) pada zona waktu `Asia/Jakarta`.
- Mengimplementasikan `POST /api/admin/vehicles/:id/mark-sold` ([sales.service.ts](file:///c:/Mustika88-Marketing-Center/backend/src/services/sales.service.ts)): transaksi atomik `SELECT ... FOR UPDATE` pada `Vehicle`, validasi status hanya `AVAILABLE`/`BOOKING` dan `!isArchived`, validasi `marketingId` wajib (`isActive = true`, mengizinkan `OFFLINE`/`ON_LEAVE`), pengambilan snapshot kendaraan & marketing langsung dari DB, kalkulasi `negotiationDiff` via `subtractRupiah`, nullable `buyerName` & `paymentMethod` (Pending #2 & #3), pencatatan `AuditLog` (`SALE_CLOSED`), dan guard `idx_unique_active_sale_per_vehicle`.
- Mengimplementasikan `GET /api/admin/sales` (list, filter tanggal WIB/`marketingId`/`vehicleId`, pagination, dan agregasi Dual Price `COMPLETED`) serta `GET /api/admin/sales/:id`.
- Mengimplementasikan `GET /api/admin/dashboard/overview` ([dashboard.service.ts](file:///c:/Mustika88-Marketing-Center/backend/src/services/dashboard.service.ts)) berbasis data PostgreSQL aktual: 4 KPI utama (`availableStock`, `vehiclesSoldThisMonth`, `totalActualRevenue` & `monthlyActualRevenue` sebagai `String`, `incomingWhatsappLeads` bulan berjalan WIB), grafik 6 bulan terakhir (`Lead Volume` vs `Completed Sales`), `Marketing Leaderboard`, dan `recentSales`.
- Pending Decision #7 (`VOID` transaksi `SOLD`) ditunda sesuai keputusan; `schema.prisma` dan `frontend/` tidak disentuh.

### 2. Kendala yang Ditemukan & Solusi Selama Workstream 2C

- **PostgreSQL `TIMESTAMP(3)` vs Zona Waktu `Asia/Jakarta`**: Pada uji batas waktu WIB (`2025-11-30T17:15:00Z` = `2025-12-01 00:15 WIB`), ekspresi SQL awal `to_char("createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM')` memperlakukan timestamp naive UTC seolah-olah waktu lokal WIB. Diperbaiki menjadi `to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM')` dan terverifikasi lulus pada boundary test.

### 3. Hasil Verifikasi & Testing Aktual

- **Backend Test Suite (`npm.cmd test`)**: **35 passed (35)** (`Test Files: 4 passed (4)`):
  - `tests/phase1.foundation.test.ts`: `11 passed`
  - `tests/phase2.auth.test.ts`: `10 passed`
  - `tests/phase2.vehicle-media.test.ts`: `8 passed`
  - `tests/phase2.sales.test.ts`: `6 passed` (termasuk auth/CSRF, validation/status guards, Dual Price string serialization, immutable snapshot, simultaneous closing `Promise.all` concurrency test, agregasi & filter tanggal WIB, serta dashboard boundary test UTC vs `Asia/Jakarta`).
- **Backend Typecheck & Build**: `npm.cmd run typecheck`, `npm.cmd run build`, serta `tsc --noEmit` untuk `prisma/seed.ts` dan seluruh 4 file test lulus (`exit code 0`).

---

## Phase 2 — Workstream 2D: Marketing Management, Round Robin, LeadNotification & Website Settings

**Tanggal:** 2026-11-26  
**Branch:** `feature/marketing-management` *(bercabang dari `feature/sales-management` commit `9595ee4`)*  
**Status:** Selesai & Tervalidasi Penuh (seluruh Workstream 2A–2D Phase 2 selesai).

### 1. Ringkasan Pekerjaan

- Memperbarui `backend/prisma/schema.prisma` dan menerapkan migration `20261126071600_add_lead_notification_read_tracking` (`LeadNotification.isRead`, `readAt`, `LeadNotification_isRead_idx`), dengan tetap menjaga 13 tabel dan ketiga partial unique indexes.
- Mengimplementasikan Admin & Public Marketing Management (`marketing.validator.ts`, `marketing.service.ts`, `marketing.controller.ts`, `adminMarketing.route.ts`, `publicMarketing.route.ts`) lengkap dengan metrik performa (`totalLeads`, `unitsSold`, `totalActualRevenue` sebagai `String`), `AuditLog`, serta penyembunyian `phone` dari endpoint publik.
- Mengimplementasikan Website Settings singleton (`id = 1`) pada `GET /api/public/settings`, `GET /api/admin/settings`, dan `PUT /api/admin/settings` beserta `AuditLog`.
- Mengimplementasikan `POST /api/public/leads/whatsapp` (`lead.validator.ts`, `lead.service.ts`, `lead.controller.ts`, `publicLead.route.ts`): rate limiter, validasi `Idempotency-Key` + penanganan concurrent `P2002` khusus `idempotencyKey` (`200 OK`), row lock `RoundRobinState (id=1)` dengan `SELECT ... FOR UPDATE`, penolakan `409 NO_ACTIVE_MARKETING` beserta `officialWhatsappNumber`, `DailySequence` atomik WIB (`LD-YYYYMMDD-XXXX` uncapped > 9999), penyimpanan metadata-only `LeadNotification` + `HermesOutbox (PENDING)` dalam satu transaksi, dan `whatsappRedirectUrl` menuju 1 nomor WA resmi perusahaan.
- Mengimplementasikan `GET /api/admin/notifications` (`unreadCount` + filter WIB/`marketingId`/`vehicleId`/`isRead`) dan `PATCH /api/admin/notifications/:id/read`.
- Mengatur `fileParallelism: false` di `backend/vitest.config.ts` agar suite integration test tidak saling mengganggu singleton DB (`RoundRobinState`/`WebsiteSetting`).

### 2. Hasil Verifikasi & Testing Aktual

- **Prisma Migration & Client**: `20261126071600_add_lead_notification_read_tracking` berhasil diterapkan (`Database schema is up to date!`), `prisma generate` berhasil (`v6.19.3`), seluruh 13 tabel dan 3 partial unique indexes terverifikasi aktif.
- **Backend Test Suite (`npm.cmd test`)**: **42 passed (42)** (`Test Files: 5 passed (5)`):
  - `tests/phase1.foundation.test.ts`: `11 passed`
  - `tests/phase2.auth.test.ts`: `10 passed`
  - `tests/phase2.vehicle-media.test.ts`: `8 passed`
  - `tests/phase2.sales.test.ts`: `6 passed`
  - `tests/phase2.marketing-leads.test.ts`: `7 passed` (auth/CSRF/privacy & schema, marketing CRUD & performa, settings & refleksi publik, `409 NO_ACTIVE_MARKETING`, sequential Round Robin `Promise.all` & `DailySequence >= 10000`, concurrent `Idempotency-Key` `P2002` -> `200 OK` & rate limiter `429`, serta admin notifications + `read`).
- **Backend Typecheck & Build**: `npm.cmd run typecheck`, `npm.cmd run build`, serta `tsc --noEmit` untuk `prisma/seed.ts` dan seluruh 5 file test lulus (`exit code 0`).

---

## Phase 3 — Workstream 3A: Admin Auth, CSRF Layer, AdminLayout & Dashboard Overview

**Tanggal:** 2026-11-26  
**Branch:** `feature/admin-workspace` *(bercabang dari `feature/marketing-management` commit `12f0f6d`)*  
**Status:** Selesai & Tervalidasi (`typecheck` & `build`); menunggu review sebelum lanjut ke Workstream 3B (`/admin/vehicles` & `/admin/media`).

### 1. Ringkasan Pekerjaan

- Memperbarui [api.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/api.ts) dengan `withCredentials: true`, in-memory CSRF token store, single-flight `refreshCsrfToken`, request interceptor `X-CSRF-Token` pada mutasi (`POST`/`PUT`/`PATCH`/`DELETE`), penghapusan otomatis header `Content-Type` untuk `FormData`, auto-retry 1x pada `403 CSRF_INVALID`, reset sesi pada `401` (di luar `/auth/login` & `/auth/me`), serta helper `extractApiError()`.
- Menambahkan [auth.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/auth.service.ts), [dashboard.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/dashboard.service.ts), [AuthContext.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/contexts/AuthContext.tsx), [ProtectedAdminRoute.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/auth/ProtectedAdminRoute.tsx), serta definisi tipe (`types/api.ts`, `types/auth.ts`, `types/dashboard.ts`).
- Mengimplementasikan portal masuk khusus Admin di [LoginPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/LoginPage.tsx) dan memproteksi seluruh route `/admin/*` di [AppRouter.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/routes/AppRouter.tsx).
- Melengkapi [AdminLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/AdminLayout.tsx) (tetap mempertahankan strict desktop-only `min-w-[1240px]` + fixed left sidebar `250px`) dengan profil admin aktif, tombol Logout (`POST /api/auth/logout`), dan badge `unreadCount` dari `GET /api/admin/notifications?limit=1`.
- Membangun reusable UI primitives di `frontend/src/components/ui/` (`StatusBadge`, `LoadingState`, `ErrorAlert`, `EmptyState`, `DataTable`, `Pagination`, `Modal`, `ConfirmDialog`, `RupiahInput`) dan utilitas tanggal WIB [formatDate.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/utils/formatDate.ts).
- Mengimplementasikan [DashboardOverviewPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/DashboardOverviewPage.tsx) dan grafik SVG kustom 6 bulan [MonthlyAnalyticsChart.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/admin/MonthlyAnalyticsChart.tsx) (tanpa dependency eksternal baru) yang terhubung ke `GET /api/admin/dashboard/overview` dengan serialisasi Rupiah string-safe.
- Menjaga `backend/`, `schema.prisma`, `HomePage.tsx`, `PublicLayout.tsx`, serta `frontend/package.json` tetap tidak berubah.

### 2. Hasil Verifikasi & Validasi Aktual

- **Frontend Typecheck (`npm.cmd run typecheck`):** Lulus (`tsc --noEmit`, exit code `0`).
- **Frontend Production Build (`npm.cmd run build`):** Lulus (`tsc --noEmit && vite build`, `1684 modules transformed`, `dist/assets/index-CKrOMzu0.js 298.63 kB`, exit code `0`).

---

## Phase 3 — Workstream 3B: Vehicle Management & Vehicle Media Management

**Tanggal:** 2026-11-26  
**Branch:** `feature/admin-workspace` *(lanjutan dari commit `ed8952d`)*  
**Status:** Selesai & Tervalidasi (`typecheck` & `build`); menunggu review sebelum lanjut ke Workstream 3C (`/admin/sales`, `/admin/notifications`, `/admin/marketing`, `/admin/settings`).

### 1. Ringkasan Pekerjaan

- Menambahkan definisi tipe & helper pada [vehicle.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/types/vehicle.ts), [media.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/types/media.ts), [marketing.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/types/marketing.ts), serta `subtractRupiahStrings` berbasis `BigInt` di [formatRupiah.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/utils/formatRupiah.ts).
- Mengimplementasikan [vehicle.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/vehicle.service.ts) dan [media.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/media.service.ts) sesuai kontrak REST API Phase 2B–2D (termasuk upload multipart field `images` pada `POST /api/admin/vehicles/:id/media/images` dan penambahan video eksternal ke `POST /api/admin/vehicles/:id/media/videos`).
- Mengimplementasikan halaman [VehiclesPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/VehiclesPage.tsx) (strict desktop table dengan search, filter `status`/`condition`/`category`/`includeArchived`/`isFeatured`, sorting, pagination, quick status `DRAFT`/`AVAILABLE`/`BOOKING` tanpa `SOLD` langsung, serta konfirmasi Soft Archive vs Hard Delete) beserta komponen modal:
  - [VehicleFormModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/admin/vehicles/VehicleFormModal.tsx) (`category` input teks bebas `String`, `catalogPrice` via `RupiahInput`, atribut spesifikasi dinamis).
  - [VehicleDetailModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/admin/vehicles/VehicleDetailModal.tsx) (spesifikasi, `salesCount`, preview galeri & video).
  - [MarkAsSoldModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/admin/vehicles/MarkAsSoldModal.tsx) (`actualSellingPrice` via `RupiahInput`, preview selisih negosiasi `BigInt`, pilihan marketing `isActive = true` termasuk `OFFLINE`/`ON_LEAVE`, `buyerName`/`paymentMethod`/`notes` opsional, tanpa tombol `VOID`).
- Mengimplementasikan halaman 2 kolom [VehicleMediaPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/VehicleMediaPage.tsx): panel kiri pemilih kendaraan; panel kanan upload multi-foto JPG/PNG/WEBP, galeri foto dengan Set Primary + kontrol Reorder (`PATCH .../reorder`) + Delete, serta CRUD URL video eksternal (`POST .../media/videos`, inline edit `PATCH`, delete `DELETE`).
- Menghubungkan `/admin/vehicles` dan `/admin/media` di [AppRouter.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/routes/AppRouter.tsx) sementara route 3C tetap pada placeholder.
- Menjaga `backend/`, `schema.prisma`, `HomePage.tsx`, `PublicLayout.tsx`, dan `frontend/package.json` tetap tidak berubah.

### 2. Hasil Verifikasi & Validasi Aktual

- **Frontend Typecheck (`npm.cmd run typecheck`):** Lulus (`tsc --noEmit`, exit code `0`).
- **Frontend Production Build (`npm.cmd run build`):** Lulus (`tsc --noEmit && vite build`, `1691 modules transformed`, `dist/assets/index-haXvmRmV.js 376.56 kB`, exit code `0`).

---

## Phase 3 — Workstream 3C: Sales Monitoring, Notification Log, Marketing Management & Website Settings

**Tanggal:** 2026-11-26  
**Branch:** `feature/admin-workspace` *(lanjutan dari commit `b105bf8`; menutup seluruh Phase 3 Admin Workspace)*  
**Status:** Selesai & Tervalidasi (`typecheck` & `build`); menunggu review sebelum melanjutkan ke Phase 4.

### 1. Ringkasan Pekerjaan

- Menambahkan & melengkapi types dan services untuk modul 3C: [sales.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/types/sales.ts), [notification.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/types/notification.ts), [marketing.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/types/marketing.ts), [settings.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/types/settings.ts), [sales.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/sales.service.ts), [notification.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/notification.service.ts), [marketing.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/marketing.service.ts), dan [settings.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/settings.service.ts).
- Mengimplementasikan [SalesMonitoringPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/SalesMonitoringPage.tsx) & [SaleDetailModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/admin/sales/SaleDetailModal.tsx): 4 kartu summary Dual Price (`totalUnitsSold`, `totalActualRevenue`, `totalCatalogPrice`, `totalNegotiationDiff` sebagai string `formatRupiah`), filter tanggal WIB (`startDate`/`endDate`), filter marketing & kendaraan, tabel snapshot `SalesRecord`, modal detail snapshot lengkap (`buyerName`, `paymentMethod`, `notes`), tanpa tombol `VOID` (Pending Decision #7).
- Mengimplementasikan [NotificationsLogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/NotificationsLogPage.tsx): metadata-only (`leadCode`, `customerPhone`, konteks kendaraan, assigned marketing, assignment & source, status Hermes, `isRead`/`readAt` WIB) tanpa isi percakapan WA, filter lengkap, `unreadCount`, dan tombol `Tandai Dibaca` yang langsung menyinkronkan badge `unreadCount` pada `AuthContext`/`AdminLayout`.
- Mengimplementasikan [MarketingManagementPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/MarketingManagementPage.tsx) & [MarketingFormModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/admin/marketing/MarketingFormModal.tsx): ringkasan performa tim (`totalLeads`, `unitsSold`, `totalActualRevenue`), kontrol cepat status kehadiran (`ACTIVE`/`OFFLINE`/`ON_LEAVE`), urutan `sortOrder` Round Robin, dan status keaktifan `isActive` tanpa mempublikasikan `phone`.
- Mengimplementasikan [WebsiteSettingsPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/WebsiteSettingsPage.tsx): form `WebsiteSetting (id = 1)` untuk profil showroom, 1 nomor WhatsApp resmi perusahaan, lokasi & embed Google Maps, jam operasional (`monday`–`sunday`), kontak, serta `socialLinks` di dalam `websiteConfig` dengan tetap mempertahankan properti eksisting (`heroTitle`, `heroSubtitle`, dll.).
- Menghubungkan seluruh route `/admin/sales`, `/admin/notifications`, `/admin/marketing`, dan `/admin/settings` di [AppRouter.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/routes/AppRouter.tsx) sehingga seluruh 7 halaman Admin Workspace aktif penuh.
- Menjaga `backend/`, `schema.prisma`, `HomePage.tsx`, `PublicLayout.tsx`, serta `frontend/package.json` tetap tidak berubah.

### 2. Hasil Verifikasi & Validasi Aktual

- **Frontend Typecheck (`npm.cmd run typecheck`):** Lulus (`tsc --noEmit`, exit code `0`).
- **Frontend Production Build (`npm.cmd run build`):** Lulus (`tsc --noEmit && vite build`, `1700 modules transformed`, `dist/assets/index-Cad8fIyC.js 439.41 kB`, exit code `0`).

---

## Phase 3 — Post-Audit Quick Fix (`feature/admin-workspace`)

**Tanggal:** 2026-11-26  
**Branch:** `feature/admin-workspace` *(lanjutan dari commit `9b10828`)*  
**Status:** Selesai & Tervalidasi (`typecheck`, `build`, serta regresi backend `42/42` lulus).

- **Perbaikan revokasi `previewUrl` di [VehicleMediaPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/VehicleMediaPage.tsx):** `URL.revokeObjectURL` kini hanya dipanggil spesifik untuk item yang dihapus di `handleRemovePendingUpload`, saat antrean dibersihkan (`clearPendingUploads` setelah upload sukses / pilih ulang / ganti unit / batal), dan saat komponen unmount melalui `pendingUploadsRef`.
- **Stale-request guards (`requestIdRef`):** Menambahkan guard sequence request pada fetch utama di [VehicleMediaPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/VehicleMediaPage.tsx), [VehiclesPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/VehiclesPage.tsx), [SalesMonitoringPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/SalesMonitoringPage.tsx), dan [NotificationsLogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/NotificationsLogPage.tsx) agar respons lama tidak menimpa state terbaru.
- **Pembersihan skeleton:** Menghapus file `frontend/src/pages/admin/AdminPlaceholderPage.tsx` yang sudah tidak digunakan.
- **Validasi:** `npm.cmd --prefix frontend run typecheck` dan `npm.cmd --prefix frontend run build` lulus (`1700 modules transformed`, `dist/assets/index-BYoSHhk3.js 440.35 kB`, exit code `0`).

---

## Phase 4 — Workstream 4A: Public Foundation, Responsive Layout, Landing Page, Katalog & Detail Unit (`feature/official-website`)

**Tanggal:** 2026-11-26  
**Branch:** `feature/official-website` *(cabang dari `feature/admin-workspace` @ `b6890e3`)*  
**Status:** Selesai & Tervalidasi (`typecheck` dan `build` lulus; Workstream 4B `WhatsappLeadModal` belum dimulai sesuai batasan cakupan).

- **Public API Layer & Context:**
  - Mengecualikan endpoint `/public/` dari lookup CSRF token pada request interceptor [api.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/api.ts) agar pengunjung publik tidak memicu `GET /api/auth/csrf-token`.
  - Menambahkan kontrak tipe publik di [public.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/types/public.ts) serta layanan API publik & helper URL aman (`buildFallbackWhatsappUrl`, `extractSafeVideoEmbedUrl`) di [public.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/public.service.ts) selaras dengan kontrak `/api/public/*`.
  - Membuat [PublicSettingsContext.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/contexts/PublicSettingsContext.tsx) dengan fallback aman untuk memuat `GET /api/public/settings` dan mengelola state pemicu modal konsultasi WhatsApp (`openWhatsappLead` / `closeWhatsappLead`).
- **Responsive `PublicLayout` & Komponen Publik:**
  - Merombak [PublicLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/PublicLayout.tsx) menjadi responsif penuh (desktop navbar, drawer navigasi mobile dengan penutupan via `Escape`/backdrop, logo & identitas showroom dinamis, footer dinamis `operatingHours`/`socialLinks`/kontak, 1 tombol Floating WhatsApp yang otomatis tersembunyi di `/login` maupun di viewport mobile halaman detail agar tidak menumpuk dengan sticky bar unit, serta fallback dialog WhatsApp sementara untuk 4A sebelum Workstream 4B).
  - Menambahkan komponen responsif [PublicVehicleCard.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/PublicVehicleCard.tsx) dan [PublicPagination.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/PublicPagination.tsx) dengan format harga string integer melalui [formatRupiah.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/utils/formatRupiah.ts).
- **Halaman Publik & Routing:**
  - [HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx) (`/`): Hero banner dinamis + quick search, unit unggulan dengan fallback unit terbaru, kategori dinamis dari data backend, keunggulan showroom, pratinjau tim marketing `#tim-marketing` (tanpa mengekspos nomor HP pribadi), lokasi & jam buka showroom `#lokasi-showroom` beserta Google Maps embed HTTPS, dan smooth hash scrolling.
  - [PublicCatalogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicCatalogPage.tsx) (`/vehicles`): Grid katalog responsif `1`/`2`/`3` kolom, sinkronisasi `useSearchParams`, pencarian debounced, filter sesuai kontrak backend (`category`, `condition`, `status`, `featured`, `sort`), filter chip kategori dinamis, mobile filter toggle, guard `requestIdRef`, dan pagination.
  - [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx) (`/vehicles/:idOrSlug`): Tab media Foto & Video (pemilihan thumbnail & embed aman YouTube/Vimeo via `extractSafeVideoEmbedUrl`), spesifikasi teknis inti & `specifications` tambahan, penanganan ramah `404 VEHICLE_NOT_FOUND`, CTA WhatsApp kontekstual unit, serta sticky bottom bar di viewport mobile.
  - [AppRouter.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/routes/AppRouter.tsx): Menambahkan route `/vehicles` dan `/vehicles/:idOrSlug` di bawah `<PublicLayout />` tanpa mengubah `/login` maupun `/admin/*`.
- **Validasi:** `npm.cmd --prefix frontend run typecheck` dan `npm.cmd --prefix frontend run build` lulus (`1705 modules transformed`, `dist/assets/index-D4VJpl0Z.css 38.07 kB`, `dist/assets/index-DiuLYJTV.js 509.84 kB`, exit code `0`).

---

## Phase 4 — Workstream 4B: WhatsApp Lead System (`WhatsappLeadModal`) & Finalisasi Phase 4 (`feature/official-website`)

**Tanggal:** 2026-11-26  
**Branch:** `feature/official-website` *(lanjutan dari commit `4556f2c`)*  
**Status:** Selesai & Tervalidasi (`typecheck` dan `build` lulus; seluruh fitur Phase 4 Official Website lengkap).

- **`WhatsappLeadModal` & Lead Intake Terintegrasi (`POST /api/public/leads/whatsapp`):**
  - Membuat [WhatsappLeadModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/WhatsappLeadModal.tsx) dan mengintegrasikannya pada [PublicLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/PublicLayout.tsx) menggantikan modal fallback sementara 4A.
  - **Konteks Unit Opsional:** Menambahkan field opsional `vehicleImageUrl` pada [public.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/types/public.ts) serta mengirimkannya dari [PublicVehicleCard.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/PublicVehicleCard.tsx) dan [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx) untuk menampilkan ringkasan unit (foto primary, status badge, nama, harga katalog via `formatRupiah`) saat dibuka dari unit tertentu, dan meniadakan `vehicleId` saat dibuka dari Floating WA / Hero / Marketing Card.
  - **2 Mode Assignment & Privasi Marketing:** Mendukung mode `AUTO_ROUND_ROBIN` (*Hubungi Cepat*, default) dan `MANUAL_SELECTION` (*Pilih Marketing*) yang memuat daftar marketing aktif dari `GET /api/public/marketings` (foto, nama, bio, status — tanpa mengekspos nomor HP pribadi), serta otomatis masuk ke tab `MANUAL_SELECTION` saat dipicu dari kartu marketing di HomePage.
  - **Validasi Input & Idempotency Guard:** Validasi `customerPhone` client-side (wajib, min 7 / maks 25 karakter, format karakter WA valid, min 7 digit) serta manajemen `Idempotency-Key` UUID (`crypto.randomUUID()` + fallback aman) via ref stabil sepanjang submit/retry payload identik, reset otomatis saat modal ditutup atau parameter utama berubah, serta guard submit synchronous terhadap double-click.
  - **Penanganan Respons & Fallback:** Pada respons sukses (`201` / `200` replay) menampilkan `leadCode` dan marketing yang ditugaskan lalu membuka `whatsappRedirectUrl` di tab baru beserta tombol manual **"Buka WhatsApp Sekarang"**; pada `409 NO_ACTIVE_MARKETING` / `MARKETING_NOT_ELIGIBLE` menampilkan pesan ramah serta tautan fallback langsung ke `officialWhatsappNumber` (dari `error.details.officialWhatsappNumber` atau fallback `settings.officialWhatsappNumber`); error lain (`429`, `409 VEHICLE_NOT_AVAILABLE`, `400 VALIDATION_ERROR`) ditampilkan melalui `ErrorAlert`.
- **Integrasi CTA Global:** Memastikan seluruh tombol CTA WhatsApp pada [PublicLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/PublicLayout.tsx), [HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx), [PublicCatalogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicCatalogPage.tsx), dan [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx) membuka `WhatsappLeadModal` dengan `leadSource` akurat (`FLOATING_WA`, `WEBSITE_CATALOG`, `WEBSITE_DETAIL`).
- **Validasi:** `npm.cmd --prefix frontend run typecheck` dan `npm.cmd --prefix frontend run build` lulus (`1706 modules transformed`, `dist/assets/index-BWS1tEwO.css 38.93 kB`, `dist/assets/index-C_XN-lpx.js 523.39 kB`, exit code `0`).

---

## Phase 4 — Visual Overhaul: Fleet Ledger Layout & Palet Seragam Mustika 88 (`feature/official-website`)

**Tanggal:** 2026-11-27  
**Branch:** `feature/official-website` *(lanjutan dari commit `59fb2fc`)*  
**Status:** Selesai & Tervalidasi (`typecheck` dan `build` lulus; siap dicek di browser sebelum lanjut ke polish Admin Workspace dan revisi fitur).

- **Pembaruan Skill Desain (`anti-ai-slop`):**
  - Menyelaraskan [SKILL.md](file:///c:/Mustika88-Marketing-Center/.agent/skills/anti-slop-ai/SKILL.md) dengan panduan **Fleet Ledger** + **Palet Seragam Mustika 88** (kanvas terang `#FFFFFF`/`#F8FAFC`/`#F1F5F9`, Biru Seragam `#1E3A8A`/`#1D4ED8`, Oranye Seragam `#EA580C`/`#C2410C`, WhatsApp Deep Forest Green `#15803D`/`#166534`, Charcoal terukur `#0F172A`/`#334155`), aturan latar anti-polos (*blueprint grid* + watermark truk/`MUSTIKA 88`), radius tajam (`rounded-sm`/`rounded-md`, tanpa kapsul berlebih), serta penghapusan elemen dekoratif generik (`Sparkles`, blur blob, card soup).
- **Konfigurasi Font & Latar Technical Blueprint:**
  - Memasang Google Fonts **Barlow Condensed**, **IBM Plex Sans**, dan **IBM Plex Mono** pada [index.html](file:///c:/Mustika88-Marketing-Center/frontend/index.html), mendaftarkan token `fontFamily` (`display`, `sans`, `mono`) dan warna `showroom` pada [tailwind.config.ts](file:///c:/Mustika88-Marketing-Center/frontend/tailwind.config.ts), serta menambahkan utilitas `.bg-blueprint-grid` / `.bg-blueprint-grid-white` pada [index.css](file:///c:/Mustika88-Marketing-Center/frontend/src/index.css).
  - Membuat komponen [BlueprintBackdrop.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/BlueprintBackdrop.tsx) berisi *technical commercial truck wireframe SVG* dan watermark sudut `MUSTIKA 88`.
- **Perombakan Visual Komponen & Halaman Publik (Tanpa Mengubah Kontrak API/Backend/Admin):**
  - [StatusBadge.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/ui/StatusBadge.tsx): Menambahkan prop opsional `sharp` (`rounded-sm`) untuk tampilan publik tanpa mengubah badge Admin Workspace saat ini.
  - [PublicLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/PublicLayout.tsx), [PublicVehicleCard.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/PublicVehicleCard.tsx), [PublicPagination.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/PublicPagination.tsx), & [WhatsappLeadModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/WhatsappLeadModal.tsx): Mengganti styling menjadi *Fleet Ledger* berborder `1px` tajam, tombol WA hijau `#15803D`, `tabular-nums`, dan foto kartu unit bersih tanpa tumpukan badge.
  - [HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx), [PublicCatalogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicCatalogPage.tsx), & [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx): Menggunakan Hero terang berbasis blueprint grid (tanpa blok hitam dominan), tabel kategori/prosedur/spesifikasi bersekat garis `1px`, chip filter persegi tajam `#1E3A8A`/`#EA580C`, serta latar blueprint + siluet truk sepanjang scroll.
- **Validasi:** `npm.cmd --prefix frontend run typecheck` dan `npm.cmd --prefix frontend run build` lulus (`1707 modules transformed`, `dist/assets/index-TS8JqxCd.css 41.11 kB`, `dist/assets/index-D9sP0Ja-.js 529.75 kB`, exit code `0`).

---

## Phase 4 — Revisi Alur WhatsApp Lead: Direct Redirect ke Marketing & Penghapusan Friction `customerPhone` (`feature/official-website`)

**Tanggal:** 2026-11-27  
**Branch:** `feature/official-website` *(lanjutan dari commit `de38795`)*  
**Status:** Selesai & Tervalidasi (`42/42` test backend lulus, `typecheck` & `build` frontend lulus; `schema.prisma` dan `package.json` tidak berubah).

- **Backend (`POST /api/public/leads/whatsapp`):**
  - [lead.service.ts](file:///c:/Mustika88-Marketing-Center/backend/src/services/lead.service.ts): Mengarahkan `whatsappRedirectUrl` langsung ke nomor WhatsApp marketing yang ditugaskan (`marketing.phone`, dinormalisasi untuk `wa.me`), dengan fallback otomatis ke `officialWhatsappNumber` bila nomor marketing kosong atau pada respons `409 NO_ACTIVE_MARKETING` / `MARKETING_NOT_ELIGIBLE`; tetap menjaga `assignedMarketing` dan `GET /api/public/marketings` bebas dari nomor telepon pribadi.
  - [lead.validator.ts](file:///c:/Mustika88-Marketing-Center/backend/src/validators/lead.validator.ts) & [lead.service.ts](file:///c:/Mustika88-Marketing-Center/backend/src/services/lead.service.ts): Menjadikan `customerPhone` opsional dan menyimpan nilai default aman `"-"` di database saat tidak dikirim (tanpa mengubah `schema.prisma`).
  - [phase2.marketing-leads.test.ts](file:///c:/Mustika88-Marketing-Center/backend/tests/phase2.marketing-leads.test.ts): Memperbarui skenario integrasi untuk verifikasi redirect per marketing, normalisasi `+62`/spasi/`-`, fallback nomor showroom saat `marketing.phone` kosong, penyimpanan `customerPhone: "-"`, serta inisialisasi `DailySequence` yang aman terhadap lead yang sudah ada di DB.
- **Frontend:**
  - [WhatsappLeadModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/WhatsappLeadModal.tsx) & [public.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/types/public.ts): Menghapus input nomor WhatsApp pengunjung dan menjadikan `customerPhone` opsional pada payload sehingga pengunjung cukup memilih **Hubungi Cepat** atau **Pilih Marketing** lalu klik **Lanjut ke WhatsApp** sambil tetap menjaga guard `Idempotency-Key`.
  - [NotificationsLogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/NotificationsLogPage.tsx): Menampilkan label ramah `Tidak dicantumkan (-)` saat `customerPhone` bernilai `"-"`.
- **Validasi:**
  - `npm.cmd --prefix backend run typecheck` (exit code `0`) dan `npm.cmd --prefix backend test` (`5 test files`, `42/42` test lulus, exit code `0`).
  - `npm.cmd --prefix frontend run typecheck` dan `npm.cmd --prefix frontend run build` (`1707 modules transformed`, `dist/assets/index-DGmHnaOv.css 40.98 kB`, `dist/assets/index-C2EfWbIv.js 528.51 kB`, exit code `0`).

---

## Phase 4 — Admin Workspace Simplification & Visual Polish (`feature/official-website`)

**Tanggal:** 2026-11-27  
**Branch:** `feature/official-website` *(lanjutan dari commit `f091ae7`)*  
**Status:** Selesai & Tervalidasi (`typecheck` dan `build` frontend lulus; `backend/`, `schema.prisma`, dan `package.json` tidak berubah).

- **Fondasi Light Low-Glare & Komponen UI Bersama:**
  - Menyelaraskan [AdminLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/AdminLayout.tsx) dan seluruh komponen di `frontend/src/components/ui/` ([DataTable.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/ui/DataTable.tsx), [Pagination.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/ui/Pagination.tsx), [Modal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/ui/Modal.tsx), [ConfirmDialog.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/ui/ConfirmDialog.tsx), [ErrorAlert.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/ui/ErrorAlert.tsx), [LoadingState.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/ui/LoadingState.tsx), [EmptyState.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/ui/EmptyState.tsx), [RupiahInput.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/ui/RupiahInput.tsx), [StatusBadge.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/ui/StatusBadge.tsx)) ke tema **Light Low-Glare Fleet Ledger** (`#F8FAFC`/`#FFFFFF`, border `1px` `#E2E8F0`, sidebar `#0F172A` dengan aksen aktif `#1E3A8A` + `#EA580C`, tombol aksi utama `#EA580C`, angka `tabular-nums`, tanpa bayangan berat maupun subjudul panjang) sambil mempertahankan layout strict desktop-only (`min-w-[1240px]`).
- **Penyederhanaan Seluruh Halaman `/admin/*`:**
  - [DashboardOverviewPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/DashboardOverviewPage.tsx) (`/admin`): 4 KPI ringkas dalam 1 baris (*Unit Tersedia*, *Unit Terjual*, *Lead Masuk*, *Marketing Aktif*) serta 2 tabel ringkasan (*Lead Terbaru* & *Unit Terbaru*).
  - [VehiclesPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/VehiclesPage.tsx) (`/admin/vehicles`), [VehicleFormPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/VehicleFormPage.tsx) (`/admin/vehicles/new` & `/admin/vehicles/:id/edit`), & [AppRouter.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/routes/AppRouter.tsx): Filter 1 baris sederhana, 5 kolom inti (*Unit*, *Kategori / Tahun*, *Harga Katalog*, *Status*, *Aksi*), serta form vertikal 3 langkah (*1. Info Utama*, *2. Harga & Status*, *3. Foto & Video*) dengan bagian *collapsible* **Spesifikasi Tambahan (Opsional)**.
  - [VehicleMediaPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/VehicleMediaPage.tsx), [VehicleDetailModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/admin/vehicles/VehicleDetailModal.tsx), & [MarkAsSoldModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/admin/vehicles/MarkAsSoldModal.tsx): Penyesuaian visual bersih dengan `tabular-nums`, border `1px`, dan tombol aksi `#EA580C` / `#1E3A8A`.
  - [MarketingManagementPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/MarketingManagementPage.tsx) & [MarketingFormModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/admin/marketing/MarketingFormModal.tsx): Tabel ringkas 4 kolom (*Foto & Nama*, *Nomor WA*, *Status Aktif*, *Aksi* Edit & Nonaktifkan/Aktifkan via endpoint existing) plus alias route `/admin/marketings`.
  - [NotificationsLogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/NotificationsLogPage.tsx): Filter 1 baris simpel, 6 kolom bersih (*Waktu*, *Kode Ref*, *Unit*, *Marketing*, *Status*, *Aksi* Detail & Tandai Dibaca), serta modal detail lead.
  - [SalesMonitoringPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/SalesMonitoringPage.tsx), [SaleDetailModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/admin/sales/SaleDetailModal.tsx), & [WebsiteSettingsPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/WebsiteSettingsPage.tsx): Ringkasan 4 angka penjualan tanpa *card soup* dan pengelompokan pengaturan menjadi *Info Showroom*, *Kontak & WA Resmi*, *Jam Operasional*, serta *Beranda & Media Sosial*.
- **Validasi:** `npm.cmd --prefix frontend run typecheck` dan `npm.cmd --prefix frontend run build` lulus (`1706 modules transformed`, `dist/assets/index-C_K5zGDU.css 39.66 kB`, `dist/assets/index-BozPuUUh.js 507.56 kB`, exit code `0`).

---

## Phase 4 — Penghapusan Tautan Portal Admin dari Navigasi Publik (`feature/official-website`)

**Tanggal:** 2026-11-27  
**Branch:** `feature/official-website` *(lanjutan dari commit `a5043c9`)*  
**Status:** Selesai & Tervalidasi (`typecheck` & `build` frontend lulus; `backend/`, `schema.prisma`, `package.json`, dan `/admin/*` tidak berubah).

- **Navigasi Publik ([PublicLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/PublicLayout.tsx)):**
  - Menghapus tombol/tautan `Admin` / `Portal Admin` menuju `/login` dari Navbar desktop, Mobile drawer, dan Footer agar pengunjung publik tidak melihat pintu masuk admin, serta membersihkan impor ikon `Lock` yang tidak lagi digunakan.
  - Akses langsung melalui URL `/login` dan `/admin/*` pada [AppRouter.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/routes/AppRouter.tsx) (beserta redirect `/admin` → `/login` di [ProtectedAdminRoute.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/auth/ProtectedAdminRoute.tsx) saat belum terautentikasi) tetap berjalan tanpa perubahan.
- **Validasi:** `npm.cmd --prefix frontend run typecheck` (`tsc --noEmit`) dan `npm.cmd --prefix frontend run build` lulus (`1706 modules transformed`, `dist/assets/index-C_K5zGDU.css 39.66 kB`, `dist/assets/index-CrnsZi_3.js 506.63 kB`, exit code `0`).

---

## Phase 4 — Hapus Permanen Marketing & Penjualan + Pembersihan Data Contoh DB (`feature/official-website`)

**Tanggal:** 2026-11-27  
**Branch:** `feature/official-website` *(lanjutan dari commit `e6963a2`)*  
**Status:** Selesai & Tervalidasi (`44/44` test backend lulus, `typecheck` & `build` frontend lulus; `schema.prisma` dan `package.json` tidak berubah).

- **Backend:**
  - `DELETE /api/admin/marketings/:id` ([adminMarketing.route.ts](file:///c:/Mustika88-Marketing-Center/backend/src/routes/adminMarketing.route.ts), [marketing.controller.ts](file:///c:/Mustika88-Marketing-Center/backend/src/controllers/marketing.controller.ts), [marketing.service.ts](file:///c:/Mustika88-Marketing-Center/backend/src/services/marketing.service.ts)): Menghapus marketing secara permanen dalam `prisma.$transaction`, melepaskan relasi nullable (`RoundRobinState.lastMarketingId`, `SalesRecord.marketingId`, `LeadNotification.marketingId` menjadi `null`) agar snapshot histori penjualan & lead tetap utuh, serta mencatat `AuditLog` (`MARKETING_DELETED`).
  - `DELETE /api/admin/sales/:id` ([adminSales.route.ts](file:///c:/Mustika88-Marketing-Center/backend/src/routes/adminSales.route.ts), [sales.controller.ts](file:///c:/Mustika88-Marketing-Center/backend/src/controllers/sales.controller.ts), [sales.service.ts](file:///c:/Mustika88-Marketing-Center/backend/src/services/sales.service.ts)): Menghapus `SalesRecord` dalam transaksi, mengembalikan status `Vehicle` dari `SOLD` ke `AVAILABLE` bila unit masih ada & tidak memiliki penjualan aktif lain, dan mencatat `AuditLog` (`SALE_DELETED`).
  - `DELETE /api/admin/vehicles/:id` ([vehicle.service.ts](file:///c:/Mustika88-Marketing-Center/backend/src/services/vehicle.service.ts)): Memastikan pembersihan eksplisit `LeadNotification.vehicleId` (`null`) dan `VehicleMedia` di dalam transaksi saat hard-delete unit tanpa transaksi penjualan (unit bertransaksi tetap diarsipkan agar `SalesRecord` tidak yatim).
  - Menambahkan skenario integrasi pada [phase2.marketing-leads.test.ts](file:///c:/Mustika88-Marketing-Center/backend/tests/phase2.marketing-leads.test.ts), [phase2.sales.test.ts](file:///c:/Mustika88-Marketing-Center/backend/tests/phase2.sales.test.ts), dan [phase2.vehicle-media.test.ts](file:///c:/Mustika88-Marketing-Center/backend/tests/phase2.vehicle-media.test.ts).
- **Frontend:**
  - [marketing.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/marketing.service.ts) & [MarketingManagementPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/MarketingManagementPage.tsx): Menambahkan tombol **Hapus** permanen beserta `ConfirmDialog` di samping `Edit` dan `Nonaktifkan`/`Aktifkan`.
  - [sales.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/sales.service.ts) & [SalesMonitoringPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/admin/SalesMonitoringPage.tsx): Menambahkan tombol **Hapus** + `ConfirmDialog` pada tiap baris riwayat penjualan dan menyegarkan tabel & ringkasan KPI setelah penghapusan.
- **One-Time Cleanup DB Lokal:** Membersihkan seluruh data uji coba pada `HermesOutbox` (2), `LeadNotification` (2), `DailySequence` (1), `SalesRecord` (1), `VehicleMedia` (0), `Vehicle` (1), dan `Marketing` (1) dengan mereset `RoundRobinState.lastMarketingId` menjadi `null` tanpa menghapus `Admin` (1), `WebsiteSetting` (1), maupun `RoundRobinState(1)` (1).
- **Validasi:**
  - `npm.cmd --prefix backend run typecheck` (`tsc --noEmit`, exit code `0`) dan `npm.cmd --prefix backend test` (`5 test files`, `44/44` test lulus, exit code `0`).
  - `npm.cmd --prefix frontend run typecheck` (`tsc --noEmit`) dan `npm.cmd --prefix frontend run build` (`1706 modules transformed`, `dist/assets/index-DQ2N-UPC.css 39.77 kB`, `dist/assets/index-DM3aMQHG.js 509.67 kB`, exit code `0`).

---

## Upgrade Visual — Tipografi Otomotif & Latar Truk Publik (`style/automotive-visual-upgrade`)

**Tanggal:** 2026-11-27  
**Branch:** `style/automotive-visual-upgrade` *(bercabang dari `main` @ `79fdb93`)*  
**Status:** Selesai & Tervalidasi (`typecheck` & `build` frontend lulus; `backend/`, `schema.prisma`, `package.json`, routing, modal WA lead, dan halaman `/admin/*` tidak berubah).

- **Tipografi & Utilitas CSS ([index.html](file:///c:/Mustika88-Marketing-Center/frontend/index.html), [tailwind.config.ts](file:///c:/Mustika88-Marketing-Center/frontend/tailwind.config.ts), [index.css](file:///c:/Mustika88-Marketing-Center/frontend/src/index.css)):**
  - Memuat Google Fonts **`Chakra Petch`** (600, 700), **`Plus Jakarta Sans`** (400, 500, 600, 700), dan **`JetBrains Mono`** (500, 600) serta menyelaraskan token `font-display`, `font-sans`, dan `font-mono` (`tabular-nums`).
  - Memperkuat kontras `.bg-blueprint-grid` / `.bg-blueprint-grid-white` dan menambahkan pola garis diagonal seragam `.bg-fleet-stripes` & `.bg-fleet-stripes-subtle`.
- **Aksen Truk & Otomotif Berkelanjutan ([BlueprintBackdrop.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/BlueprintBackdrop.tsx), [PublicLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/PublicLayout.tsx), [HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx), [PublicCatalogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicCatalogPage.tsx), [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx), [PublicVehicleCard.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/PublicVehicleCard.tsx)):**
  - Menambahkan `HeroTruckBackdrop` dengan ilustrasi SVG *dump truck* beraksen hidraulik oranye, garis diagonal biru-oranye, *technical grid*, watermark `COMMERCIAL FLEET`, serta *scrim* terang agar teks Hero tetap kontras.
  - Memperkaya `BlueprintBackdrop` dengan 3 varian siluet truk (`dump-truck`, `cargo-box`, `tractor-head` pada rentang opasitas `0.095–0.135`), watermark `MUSTIKA 88` / `COMMERCIAL FLEET`, serta pemisah `FleetStripeDivider` di seluruh section publik dan header kartu/formulir.
- **Validasi:** `npm.cmd --prefix frontend run typecheck` (`tsc --noEmit`) dan `npm.cmd --prefix frontend run build` (`vite v6.4.6`, `1706 modules transformed`, `dist/index.html 0.88 kB`, `dist/assets/index-BTNzC_Wn.css 43.75 kB`, `dist/assets/index-DR68Jb46.js 520.51 kB`, exit code `0`).

---

## Upgrade Visual Lanjutan — Foto Truk Asli Transparan & Sudut Lembut (`style/automotive-visual-upgrade`)

**Tanggal:** 2026-11-27  
**Branch:** `style/automotive-visual-upgrade` *(lanjutan dari commit `f69a40d`)*  
**Status:** Selesai & Tervalidasi (`typecheck` & `build` frontend lulus; `backend/`, `schema.prisma`, `package.json`, routing, modal WA lead, dan `/admin/*` tidak berubah).

- **Foto Truk Asli Sebagai Latar Transparan ([BlueprintBackdrop.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/BlueprintBackdrop.tsx), [index.css](file:///c:/Mustika88-Marketing-Center/frontend/src/index.css)):**
  - Menghapus seluruh ilustrasi vektor SVG truk CAD pada `HeroTruckBackdrop` dan `BlueprintBackdrop`, menggantinya dengan foto truk komersial asli di [hero-truck.jpg](file:///c:/Mustika88-Marketing-Center/frontend/public/images/backgrounds/hero-truck.jpg) (Hero, `opacity-23`–`opacity-25` + gradient scrim terang), [fleet-cargo.jpg](file:///c:/Mustika88-Marketing-Center/frontend/public/images/backgrounds/fleet-cargo.jpg), dan [fleet-heavy.jpg](file:///c:/Mustika88-Marketing-Center/frontend/public/images/backgrounds/fleet-heavy.jpg) (section bawah & footer, `opacity-[0.075]`–`opacity-[0.11]` + soft fade mask).
  - Mengganti latar garis grid ramai pada `.bg-blueprint-grid` & `.bg-blueprint-grid-white` menjadi gradasi kanvas terang yang bersih dengan sentuhan aksen *fleet stripe* biru-oranye.
- **Radius Kartu, Input, Tombol, & Badge yang Lebih Lembut ([StatusBadge.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/ui/StatusBadge.tsx), [PublicVehicleCard.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/PublicVehicleCard.tsx), [PublicPagination.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/PublicPagination.tsx), [WhatsappLeadModal.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/WhatsappLeadModal.tsx), [PublicLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/PublicLayout.tsx), [HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx), [PublicCatalogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicCatalogPage.tsx), [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx)):**
  - Kartu unit & panel utama menggunakan `rounded-xl` (`12px`), `border-slate-200/80`, dan `shadow-sm hover:shadow-md`; input, filter, dan tombol menggunakan `rounded-lg` (`8px`); serta badge status menggunakan `rounded-md` (`6px`) melalui prop opsional `rounded` pada `StatusBadge` tanpa mengubah tampilan halaman `/admin/*`.
- **Validasi:** `npm.cmd --prefix frontend run typecheck` (`tsc --noEmit`) dan `npm.cmd --prefix frontend run build` (`vite v6.4.6`, `1706 modules transformed`, `dist/index.html 0.88 kB`, `dist/assets/index-CBx805Bm.css 45.34 kB`, `dist/assets/index-W2ZsI6rG.js 514.41 kB`, exit code `0`).

---

## Pemisahan Alur CTA WhatsApp Umum vs Lead Unit Spesifik (`style/automotive-visual-upgrade`)

**Tanggal:** 2026-11-27  
**Branch:** `style/automotive-visual-upgrade` *(lanjutan dari commit `3559376`)*  
**Status:** Selesai & Tervalidasi (`44/44` test backend lulus, `typecheck` & `build` frontend lulus; `schema.prisma` dan `package.json` tidak berubah).

- **Tombol WA Umum → Langsung ke WA Admin Showroom ([public.service.ts](file:///c:/Mustika88-Marketing-Center/frontend/src/services/public.service.ts), [ShowroomWhatsappButton.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/ShowroomWhatsappButton.tsx), [PublicLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/PublicLayout.tsx), [HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx), [PublicCatalogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicCatalogPage.tsx), [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx)):**
  - Menambahkan helper `buildShowroomAdminWhatsappUrl` dan komponen `ShowroomWhatsappButton` yang memformat `officialWhatsappNumber` ke `https://wa.me/62...?text=...` dengan template pesan konsultasi showroom umum tanpa membuka `WhatsappLeadModal`.
  - Diterapkan pada tombol **Hubungi WhatsApp** / WA di Navbar desktop, Mobile drawer, Footer, Floating WA, serta seluruh CTA umum pada beranda, katalog, dan empty-state.
- **Tombol WA Unit Spesifik & Template Pesan Lengkap ([lead.service.ts](file:///c:/Mustika88-Marketing-Center/backend/src/services/lead.service.ts), [phase2.marketing-leads.test.ts](file:///c:/Mustika88-Marketing-Center/backend/tests/phase2.marketing-leads.test.ts)):**
  - Tombol **Tanya Unit** / **Konsultasi Unit via WhatsApp** di [PublicVehicleCard.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/PublicVehicleCard.tsx) dan [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx) (serta tombol **Chat dengan Marketing** per kartu marketing) tetap menggunakan `WhatsappLeadModal` langsung ke nomor marketing terpilih.
  - Memperbarui `buildWhatsappRedirectUrl` pada `lead.service.ts` agar otomatis mencantumkan **nama unit, tahun, harga katalog (`Rp ...`), dan `[Ref: LD-...]`**, serta memverifikasinya pada `phase2.marketing-leads.test.ts`.
- **Validasi:**
  - `npm.cmd --prefix backend run typecheck` (`tsc --noEmit`, exit code `0`) dan `npm.cmd --prefix backend test` (`5 test files`, `44/44` test lulus, exit code `0`).
  - `npm.cmd --prefix frontend run typecheck` (`tsc --noEmit`) dan `npm.cmd --prefix frontend run build` (`vite v6.4.6`, `1707 modules transformed`, `dist/index.html 0.88 kB`, `dist/assets/index-IKDQMH_J.css 45.36 kB`, `dist/assets/index-B7Wm587a.js 515.06 kB`, exit code `0`).

---

## Pembatasan WA Admin ke Header, Animasi Scroll Dua Arah, & Slider Mobile (`style/automotive-visual-upgrade`)

**Tanggal:** 2026-11-27  
**Branch:** `style/automotive-visual-upgrade` *(lanjutan dari `feature/ngrok-proxy` / `95f375e`)*  
**Status:** Selesai & Tervalidasi (`typecheck` & `build` frontend lulus; `backend/`, `schema.prisma`, `package.json`, dan `/admin/*` tidak berubah).

- **Pembatasan Tautan WA Admin & Popup Pilih Marketing ([PublicLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/PublicLayout.tsx), [HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx), [PublicCatalogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicCatalogPage.tsx), [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx)):**
  - Tautan langsung ke WhatsApp Admin Showroom (`ShowroomWhatsappButton`) dibatasi hanya pada tombol **Hubungi WhatsApp** di **Navbar desktop** dan **Mobile drawer** pada `PublicLayout.tsx`.
  - Seluruh CTA WhatsApp lainnya (Footer & Floating WA, Hero/CTA/empty-state/`Janji Kunjungan` di Beranda, Header/empty-state Katalog, kartu unit, serta detail unit termasuk `notFound` CTA) diarahkan untuk membuka `WhatsappLeadModal` via `openWhatsappLead`.
- **Animasi Scroll Dua Arah ([RevealOnScroll.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/RevealOnScroll.tsx)):**
  - Menambahkan komponen `RevealOnScroll` berbasis `IntersectionObserver` (`threshold: 0.12`, `rootMargin: '-8% 0px -8% 0px'`) dengan transisi 3 state (`visible`, `below`, `above`), dukungan `initialVisible`, dan penghormatan `prefers-reduced-motion`, tanpa menambah dependensi di `package.json`.
  - Diterapkan per sub-blok ringkas pada `HomePage.tsx`, `PublicCatalogPage.tsx`, dan `PublicVehicleDetailPage.tsx` (tetap menjaga `lg:sticky` dan bar CTA mobile `fixed` bebas dari ancestor ber-`transform`).
- **Jarak Mobile & Horizontal Swipe Slider ([index.css](file:///c:/Mustika88-Marketing-Center/frontend/src/index.css), [HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx)):**
  - Menambahkan utilitas `.scrollbar-none`, memperluas padding vertikal antar-section pada tampilan mobile, serta mengubah daftar **Unit Pilihan Showroom**, **Prosedur & Transparansi (Standar Layanan)**, dan **Tim Marketing Showroom** menjadi slider geser horizontal (`snap-x snap-mandatory`) pada layar `< 768px` sambil mempertahankan grid desktop.
- **Validasi:**
  - `npm.cmd --prefix frontend run typecheck` (`tsc --noEmit`, exit code `0`) dan `npm.cmd --prefix frontend run build` (`vite v6.4.6`, `1708 modules transformed`, `dist/index.html 0.88 kB`, `dist/assets/index-Bb8uj5iT.css 48.15 kB`, `dist/assets/index-D9IJ9Oya.js 519.30 kB`, exit code `0`).

---

## Desain Editorial Grotesk (Swiss Grid + Kinetic Scale Typography) (`style/automotive-visual-upgrade`)

**Tanggal:** 2026-11-27  
**Branch:** `style/automotive-visual-upgrade` *(lanjutan dari commit `690b7f4`)*  
**Status:** Selesai & Tervalidasi (`typecheck` & `build` frontend lulus; `backend/`, `schema.prisma`, `package.json`, `vite.config.ts`, dan `/admin/*` tidak berubah).

- **Tipografi Editorial Grotesk & Kinetic Scale ([index.html](file:///c:/Mustika88-Marketing-Center/frontend/index.html), [tailwind.config.ts](file:///c:/Mustika88-Marketing-Center/frontend/tailwind.config.ts), [index.css](file:///c:/Mustika88-Marketing-Center/frontend/src/index.css)):**
  - Memuat Google Fonts **`Space Grotesk`** (`500, 600, 700`), **`Plus Jakarta Sans`** (`400, 500, 600, 700`), dan **`JetBrains Mono`** (`500, 600`), serta memetakan `font-display` ke `'Space Grotesk'` dengan `.font-editorial` (`tracking -0.03em`, `line-height 1.02`) dan `tabular-nums`.
  - Menerapkan kontras skala kata (*kinetic scale*) antara baris konteks pengantar berukuran normal dan kata kunci display besar `Space Grotesk` beraksen `#1E3A8A` / `#EA580C` pada Hero & header seksi.
- **Struktur Editorial Swiss Grid & Kartu Unit Bersih ([PublicLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/PublicLayout.tsx), [HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx), [PublicCatalogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicCatalogPage.tsx), [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx), [PublicVehicleCard.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/PublicVehicleCard.tsx), [BlueprintBackdrop.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/BlueprintBackdrop.tsx)):**
  - Menambahkan garis hairline editorial, penanda seksi `01 / STOK TERSEDIA`..`05 / LOKASI SHOWROOM`, serta header asimetris 12-kolom dengan mempertahankan latar foto truk asli transparan (`hero-truck.jpg`, `fleet-cargo.jpg`, `fleet-heavy.jpg`), routing WA Admin hanya di header, `RevealOnScroll`, dan horizontal swipe slider mobile.
  - Memperbarui [PublicVehicleCard.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/PublicVehicleCard.tsx) sehingga foto unit bersih tanpa badge menumpuk di atas foto, disertai judul `Space Grotesk`, kisi hairline spesifikasi, dan blok harga `JetBrains Mono` (`tabular-nums`).
- **Validasi:**
  - `npm.cmd --prefix frontend run typecheck` (`tsc --noEmit`, exit code `0`) dan `npm.cmd --prefix frontend run build` (`vite v6.4.6`, `1708 modules transformed`, `dist/index.html 0.88 kB`, `dist/assets/index-CNKO-DIz.css 48.96 kB`, `dist/assets/index-D5YniCUh.js 525.08 kB`, exit code `0`).

---

## Penekanan Skala Hero "Mustika 88" & Kontras Bobot Font (`style/automotive-visual-upgrade`)

**Tanggal:** 2026-11-27  
**Branch:** `style/automotive-visual-upgrade` *(lanjutan dari commit `6b448c8`)*  
**Status:** Selesai & Tervalidasi (`typecheck` & `build` frontend lulus; `backend/`, `schema.prisma`, `package.json`, `vite.config.ts`, dan `/admin/*` tidak berubah).

- **Hero Focal Point "Mustika 88" ([HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx), [BlueprintBackdrop.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/components/public/BlueprintBackdrop.tsx)):**
  - Memisahkan judul hero melalui `parseHeroHeadline` sehingga **`Mustika 88`** tampil pada baris tersendiri berukuran `text-[3.25rem] sm:text-7xl lg:text-[5.5rem]`, `font-display font-bold` (`700`), `leading-[0.92]`, `tracking-[-0.04em]` dengan aksen `#1E3A8A` pada angka `88`, sedangkan lanjutan judul tampil di baris bawah dengan `text-xl sm:text-3xl lg:text-4xl font-medium`.
  - Menghapus duplikasi label mikro pada area atas Hero sehingga tersisa satu baris ringkas `00 / OFFICIAL FLEET CATALOG` serta deskripsi `font-sans font-normal text-slate-600`, dengan proteksi anti-overflow `375px`.
- **Bobot Font & Hierarki Seksi ([index.html](file:///c:/Mustika88-Marketing-Center/frontend/index.html), [HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx), [PublicCatalogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicCatalogPage.tsx), [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx)):**
  - Memuat bobot Google Fonts **`Space Grotesk`** (`400;500;600;700`) bersama `Plus Jakarta Sans` (`400;500;600;700`) dan `JetBrains Mono` (`500;600`).
  - Menyeragamkan judul seksi dengan sub-frasa `text-base sm:text-xl font-normal` dan kata kunci display `font-display font-bold text-3xl sm:text-5xl`.
- **Validasi:**
  - `npm.cmd --prefix frontend run typecheck` (`tsc --noEmit`, exit code `0`) dan `npm.cmd --prefix frontend run build` (`vite v6.4.6`, `1708 modules transformed`, `dist/index.html 0.89 kB`, `dist/assets/index-DW-agx5Y.css 49.07 kB`, `dist/assets/index-BIHil93V.js 525.15 kB`, exit code `0`).

---

## Pemasangan Font Lokal `@fontsource/archivo` (`700`, `800`, `900`) (`style/automotive-visual-upgrade`)

**Tanggal:** 2026-11-27  
**Branch:** `style/automotive-visual-upgrade` *(lanjutan dari commit `a22d9bf`)*  
**Status:** Selesai & Tervalidasi (`typecheck` & `build` frontend lulus; `backend/`, `schema.prisma`, `vite.config.ts`, alur tombol WhatsApp, dan `/admin/*` tidak berubah).

- **Instalasi & Konfigurasi Font Lokal ([package.json](file:///c:/Mustika88-Marketing-Center/frontend/package.json), [main.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/main.tsx), [tailwind.config.ts](file:///c:/Mustika88-Marketing-Center/frontend/tailwind.config.ts), [index.css](file:///c:/Mustika88-Marketing-Center/frontend/src/index.css)):**
  - Memasang paket `@fontsource/archivo` (`^5.3.0`) pada `frontend/` serta mengimpor bobot lokal `700.css`, `800.css`, dan `900.css` di `frontend/src/main.tsx`.
  - Memetakan `fontFamily.display` dan `.font-editorial` ke `'Archivo', 'Space Grotesk', sans-serif`, sementara `font-sans` (`Plus Jakarta Sans`) dan `font-mono` (`JetBrains Mono`) tetap dipertahankan.
- **Penerapan Bobot `font-black` (`900`) & `font-extrabold` (`800`) ([HomePage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/HomePage.tsx), [PublicCatalogPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicCatalogPage.tsx), [PublicVehicleDetailPage.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/pages/public/PublicVehicleDetailPage.tsx), [PublicLayout.tsx](file:///c:/Mustika88-Marketing-Center/frontend/src/layouts/PublicLayout.tsx)):**
  - Menerapkan `font-display font-black` (`900`, `tracking-[-0.03em]`, `leading-[0.92]`) pada focal point **`Mustika 88`** di Hero serta `font-sans font-medium` pada teks lanjutannya.
  - Menerapkan `font-extrabold` / `font-black` pada kata kunci utama setiap judul seksi serta brand wordmark di Navbar/Footer/Detail unit, dan `font-sans font-normal` untuk kata pengantar/pendampingnya.
- **Validasi:**
  - `npm.cmd --prefix frontend run typecheck` (`tsc --noEmit`, exit code `0`) dan `npm.cmd --prefix frontend run build` (`vite v6.4.6`, `1711 modules transformed`, aset `archivo-*.woff2`/`woff` ter-bundle, `dist/index.html 0.89 kB`, `dist/assets/index-JuzDUJdk.css 52.63 kB`, `dist/assets/index-Df2HuYIg.js 525.40 kB`, exit code `0`).
