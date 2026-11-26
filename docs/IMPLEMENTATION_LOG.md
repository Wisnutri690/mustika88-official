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
