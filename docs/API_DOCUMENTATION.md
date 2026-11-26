# API Documentation — Mustika 88 Integrated Showroom

**Base URL (Development):** `http://localhost:5000/api`

## Phase 1 — Foundation Endpoints

### `GET /api/health`

Memeriksa status backend Express dan koneksi PostgreSQL (`SELECT 1`).

- **Access:** Public
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "data": {
      "service": "mustika88-backend",
      "status": "ok",
      "database": "connected",
      "timestamp": "2026-11-26T04:10:00.000Z"
    }
  }
  ```
- **Response `503 Service Unavailable`** (jika database tidak terjangkau):
  ```json
  {
    "success": false,
    "data": {
      "service": "mustika88-backend",
      "status": "degraded",
      "database": "disconnected",
      "timestamp": "2026-11-26T04:10:00.000Z"
    }
  }
  ```

*(Endpoint bisnis Vehicles, Media, Sales, Leads, Marketing, Dashboard, dan Settings akan ditambahkan dan didokumentasikan pada Workstream 2B–2D.)*

---

## Phase 2A — Authentication, CSRF & Admin Protection

Seluruh endpoint Admin di bawah `/api/admin/*` wajib membawa cookie JWT `HttpOnly` (`mustika88_auth`), dan seluruh request mutasi (`POST`, `PUT`, `PATCH`, `DELETE`) ke `/api/admin/*` serta `POST /api/auth/logout` wajib menyertakan cookie CSRF (`mustika88_csrf`) dan header `X-CSRF-Token` yang cocok serta valid.

### `GET /api/auth/csrf-token`

Menghasilkan token CSRF bertanda tangan HMAC, menetapkannya pada cookie `mustika88_csrf`, dan mengembalikannya di JSON response.

- **Access:** Public
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "data": {
      "csrfToken": "<nonce>.<hmac>"
    }
  }
  ```

### `POST /api/auth/login`

Autentikasi Admin menggunakan email dan password (`bcrypt`), lalu menerbitkan JWT pada cookie `HttpOnly` (`mustika88_auth`) dan token CSRF pada cookie `mustika88_csrf`. JWT tidak pernah dikembalikan dalam JSON body.

- **Access:** Public (dilindungi `loginRateLimiter`)
- **Request Body**:
  ```json
  {
    "email": "admin@mustika88.id",
    "password": "********"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "data": {
      "admin": {
        "id": "uuid",
        "email": "admin@mustika88.id",
        "name": "Administrator Mustika 88",
        "role": "ADMIN"
      },
      "csrfToken": "<nonce>.<hmac>"
    }
  }
  ```
- **Error Responses**: `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `429 RATE_LIMIT_EXCEEDED`.

### `GET /api/auth/me`

Mengembalikan profil Admin yang sedang login berdasarkan verifikasi cookie JWT `HttpOnly` dan status aktif di database.

- **Access:** Admin (`requireAdminAuth`)
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "data": {
      "admin": {
        "id": "uuid",
        "email": "admin@mustika88.id",
        "name": "Administrator Mustika 88",
        "role": "ADMIN",
        "isActive": true,
        "createdAt": "2026-11-26T06:09:00.000Z"
      }
    }
  }
  ```
- **Error Responses**: `401 UNAUTHORIZED`, `403 FORBIDDEN`.

### `POST /api/auth/logout`

Mencatat aktivitas `ADMIN_LOGOUT` pada `AuditLog` dan menghapus cookie autentikasi & CSRF.

- **Access:** Admin (`requireAdminAuth` + `requireCsrfForMutations`)
- **Headers:** `X-CSRF-Token: <csrfToken>`
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "data": {
      "message": "Logout berhasil"
    }
  }
  ```
- **Error Responses**: `401 UNAUTHORIZED`, `403 CSRF_INVALID`.

---

## Phase 2B — Vehicle Management, Public Catalog & Media Management

*Seluruh nominal Rupiah (`catalogPrice`) selalu dikirim sebagai `String` (PRD 11.1).*

### Public Vehicle Endpoints

#### `GET /api/public/vehicles`
Menampilkan katalog kendaraan publik (hanya `status IN ('AVAILABLE', 'BOOKING')` dan `isArchived = false`).
- **Access:** Public
- **Query Params:** `search`, `category`, `condition` (`NEW` | `USED`), `status` (`AVAILABLE` | `BOOKING`), `featured` (`true` | `false`), `sort` (`newest` | `price_asc` | `price_desc`), `page` (default `1`), `limit` (default `12`, max `50`).
- **Response `200 OK`:** `{ success: true, data: { items: Vehicle[], pagination: { page, limit, total, totalPages } } }`.

#### `GET /api/public/vehicles/:idOrSlug`
Menampilkan detail kendaraan publik beserta `media` (`IMAGE` & `VIDEO`). Unit `DRAFT`, `SOLD`, dan `isArchived = true` mengembalikan `404 VEHICLE_NOT_FOUND`.
- **Access:** Public
- **Response `200 OK`:** `{ success: true, data: { vehicle } }`.

---

### Admin Vehicle Endpoints (`/api/admin/vehicles/*`)

*Semua endpoint membutuhkan cookie `mustika88_auth`, dan metode mutasi wajib membawa cookie & header `X-CSRF-Token`.*

- `GET /api/admin/vehicles` — List semua kendaraan (filter `search`, `category`, `condition`, `status`, `includeArchived`, `isFeatured`, `sort`, `page`, `limit`).
- `GET /api/admin/vehicles/:id` — Detail kendaraan + `media` + `salesCount`.
- `POST /api/admin/vehicles` — Tambah kendaraan (`status`: `DRAFT` | `AVAILABLE` | `BOOKING`, `catalogPrice` string/integer positif) + `AuditLog` (`VEHICLE_CREATED`).
- `PUT /api/admin/vehicles/:id` — Update detail/harga kendaraan (ditolak jika `isArchived = true`) + `AuditLog` (`VEHICLE_PRICE_UPDATED` / `VEHICLE_UPDATED`).
- `PATCH /api/admin/vehicles/:id/status` — Update status (`DRAFT` | `AVAILABLE` | `BOOKING`). Menolak `SOLD` langsung (`400 USE_SALES_CLOSING_WORKFLOW`) serta menolak perubahan unit yang sudah `SOLD` (`409 VEHICLE_ALREADY_SOLD`) atau `isArchived` (`409 VEHICLE_ARCHIVED`).
- `DELETE /api/admin/vehicles/:id` — Soft delete (`isArchived = true`) jika memiliki `SalesRecord`, atau hard delete (mengunci row `FOR UPDATE`, cascade `VehicleMedia`, enqueue seluruh `storagePath` ke `StorageCleanupJob(VEHICLE_DELETED)`) + `AuditLog`.

---

### Admin Vehicle Media Endpoints

- `POST /api/admin/vehicles/:id/media/images` — Upload multiple gambar (`multipart/form-data`, field `images`, `image/jpeg` | `image/png` | `image/webp` + verifikasi magic bytes). Jika upload sebagian gagal atau transaksi DB gagal, file terunggah otomatis di-enqueue ke `StorageCleanupJob(UPLOAD_ROLLBACK)`.
- `PATCH /api/admin/vehicles/:id/media/reorder` — Body `{ orderedMediaIds: string[] }`.
- `PATCH /api/admin/vehicles/:id/media/:mediaId/primary` — Set 1 primary image secara atomik (`type = IMAGE` saja).
- `POST /api/admin/vehicles/:id/media/videos` — Tambah video external URL (`http`/`https`, `storagePath = null`).
- `PATCH /api/admin/vehicles/:id/media/:mediaId` — Update `url` / `sortOrder` video.
- `DELETE /api/admin/vehicles/:id/media/:mediaId` — Hapus media di DB, auto-promote gambar tersisa (`sortOrder` terkecil) bila primary image dihapus, dan enqueue `storagePath` ke `StorageCleanupJob(MEDIA_DELETED)`.

---

## Phase 2C — Sales Management & Dashboard Overview

*Seluruh nominal Rupiah (`catalogPriceSnapshot`, `actualSellingPrice`, `negotiationDiff`, `totalActualRevenue`, `monthlyActualRevenue`, `totalCatalogPrice`, `totalNegotiationDiff`) selalu diserialisasi sebagai `String` (PRD 11.1).*

### `POST /api/admin/vehicles/:id/mark-sold`

Melakukan closing penjualan secara atomik dalam satu transaksi database (`SELECT ... FOR UPDATE` pada `Vehicle`).

- **Access:** Admin (`requireAdminAuth` + `requireCsrfForMutations`)
- **Ketentuan Status:** Hanya kendaraan dengan status `AVAILABLE` atau `BOOKING` (`isArchived = false`) yang dapat dilakukan closing; menolak `DRAFT` (`409 VEHICLE_DRAFT_CANNOT_BE_SOLD`), `SOLD` (`409 VEHICLE_ALREADY_SOLD`), dan `isArchived = true` (`409 VEHICLE_ARCHIVED`).
- **Ketentuan Marketing:** `marketingId` wajib diisi dan merujuk pada `Marketing` dengan `isActive = true` (diperbolehkan meski `status` kehadiran `OFFLINE`/`ON_LEAVE`).
- **Request Body**:
  ```json
  {
    "actualSellingPrice": "485000000",
    "marketingId": "uuid",
    "buyerName": null,
    "paymentMethod": null,
    "notes": null
  }
  ```
- **Response `201 Created`:** Mengembalikan `{ success: true, data: { sale, vehicle } }` dengan snapshot kendaraan & marketing dari database serta `negotiationDiff = catalogPriceSnapshot - actualSellingPrice`.

### `GET /api/admin/sales`

Menampilkan daftar riwayat transaksi penjualan (`SalesRecord`) beserta agregasi Dual Price Tracking (`status = 'COMPLETED'`).

- **Access:** Admin (`requireAdminAuth`)
- **Query Params:** `startDate` (`YYYY-MM-DD` WIB), `endDate` (`YYYY-MM-DD` WIB), `marketingId`, `vehicleId`, `status` (`COMPLETED`), `page` (default `1`), `limit` (default `20`, max `100`).
- **Response `200 OK`:** `{ success: true, data: { items: SalesRecord[], summary: { totalUnitsSold, totalActualRevenue, totalCatalogPrice, totalNegotiationDiff }, pagination } }`.

### `GET /api/admin/sales/:id`

Menampilkan detail satu transaksi `SalesRecord` beserta snapshot harga, kendaraan, dan marketing.

- **Access:** Admin (`requireAdminAuth`)
- **Response `200 OK`:** `{ success: true, data: { sale } }`.

### `GET /api/admin/dashboard/overview`

Menampilkan ringkasan monitoring showroom berbasis data PostgreSQL aktual dengan batas tanggal/bulan zona waktu `Asia/Jakarta` (WIB).

- **Access:** Admin (`requireAdminAuth`)
- **Response `200 OK`:**
  - `kpis`: `availableStock`, `vehiclesSoldThisMonth` (WIB), `totalActualRevenue` (`String`), `monthlyActualRevenue` (`String`), `incomingWhatsappLeads` (bulan berjalan WIB), `currentMonthWib`.
  - `monthlyAnalytics`: array 6 bulan terakhir berurutan (`month`, `label`, `leadVolume`, `completedSales`).
  - `marketingLeaderboard`: ranking marketing berdasarkan unit terjual & omzet aktual `COMPLETED` (`totalActualRevenue` sebagai `String`).
  - `recentSales`: 5 transaksi `COMPLETED` terbaru.

---

## Phase 2D — Marketing Management, Settings, Public WhatsApp Lead & Admin Notifications

### Public Marketing, Settings & WhatsApp Lead Endpoints

#### `GET /api/public/marketings`
Menampilkan daftar marketing yang aktif (`isActive = true` & `status = 'ACTIVE'`) terurut berdasarkan `sortOrder`. Field `phone` **tidak** pernah dikembalikan ke publik.

#### `GET /api/public/settings`
Mengembalikan konfigurasi `WebsiteSetting (id = 1)` (profil perusahaan, `officialWhatsappNumber`, `showroomAddress`, `googleMapsUrl`, `googleMapsEmbedUrl`, `operatingHours`, `contactPhone`, `contactEmail`, `websiteConfig`).

#### `POST /api/public/leads/whatsapp`
Membuat metadata lead WhatsApp resmi perusahaan (`LeadNotification` + `HermesOutbox` `PENDING`) dalam satu transaksi atomik.

- **Access:** Public (dilindungi `publicLeadRateLimiter`)
- **Required Header:** `Idempotency-Key: <unique-client-key>`
- **Request Body**:
  ```json
  {
    "customerPhone": "081234567890",
    "vehicleId": "uuid (opsional)",
    "assignmentType": "AUTO_ROUND_ROBIN | MANUAL_SELECTION | MANUAL",
    "marketingId": "uuid (wajib jika MANUAL / MANUAL_SELECTION)",
    "leadSource": "WEBSITE_CATALOG | WEBSITE_DETAIL | FLOATING_WA | HERMES_INBOUND"
  }
  ```
- **Responses**:
  - `201 Created`: Lead baru berhasil dialokasikan (`leadCode`, `assignedMarketing` tanpa `phone`, `whatsappRedirectUrl` menuju 1 nomor WA resmi dengan `[Ref: LD-YYYYMMDD-XXXX]`, `vehicleCatalogPrice` sebagai `String` atau `null`).
  - `200 OK`: Idempotent replay (atau concurrent conflict `P2002` pada `idempotencyKey`) mengembalikan lead eksisting (`isIdempotentReplay: true`).
  - `409 NO_ACTIVE_MARKETING`: Seluruh marketing tidak aktif / `OFFLINE` / `ON_LEAVE`; response menyertakan `details.officialWhatsappNumber`.
  - `429 RATE_LIMIT_EXCEEDED`: Batas rate limiter terlampaui.

---

### Admin Marketing, Settings & Notification Endpoints (`/api/admin/*`)

*Seluruh endpoint membutuhkan cookie `mustika88_auth`, dan mutasi wajib menyertakan cookie & header `X-CSRF-Token`.*

- `GET /api/admin/marketings` — List seluruh marketing beserta metrik `performance` (`totalLeads`, `unitsSold`, `totalActualRevenue` sebagai `String`).
- `POST /api/admin/marketings` — Tambah anggota marketing + `AuditLog` (`MARKETING_CREATED`).
- `PUT /api/admin/marketings/:id` — Update profil, `isActive`, `status`, `sortOrder` + `AuditLog` (`MARKETING_UPDATED`).
- `PATCH /api/admin/marketings/:id/status` — Update status kehadiran (`ACTIVE` | `OFFLINE` | `ON_LEAVE`) + `AuditLog` (`MARKETING_STATUS_UPDATED`).
- `GET /api/admin/settings` — Mengambil `WebsiteSetting (id = 1)`.
- `PUT /api/admin/settings` — Memperbarui `WebsiteSetting (id = 1)` (termasuk `websiteConfig.socialLinks`) + `AuditLog` (`SETTINGS_UPDATED`).
- `GET /api/admin/notifications` — List metadata `LeadNotification` (tanpa isi percakapan) dengan `unreadCount`, filter `startDate`/`endDate` WIB (`YYYY-MM-DD`), `marketingId`, `vehicleId`, `isRead`, `notificationStatus`, dan pagination.
- `PATCH /api/admin/notifications/:id/read` — Menandai notifikasi lead sebagai telah dibaca (`isRead = true`, mengisi `readAt`).
