# Database Design — Mustika 88 Integrated Showroom

**Database:** PostgreSQL 18 (`mustika88_db`, port `5432`)  
**ORM:** Prisma (`backend/prisma/schema.prisma`)

## 1. Daftar Model (13 Model)

1. `Admin` — Autentikasi Admin single-role (`ADMIN`), password hash `bcrypt`.
2. `WebsiteSetting` — Konfigurasi publik singleton (`id = 1`).
3. `Vehicle` — Inventaris kendaraan (`catalogPrice Decimal(15, 0)`, `status`, `isArchived`, `isFeatured`).
4. `VehicleMedia` — Media foto & video kendaraan (`storagePath` nullable untuk video eksternal).
5. `Marketing` — Profil tim marketing tanpa akses login (`ACTIVE`, `OFFLINE`, `ON_LEAVE`, `sortOrder`).
6. `RoundRobinState` — Pointer singleton (`id = 1`) dengan `lastMarketingId` FK ke `Marketing.id` (`onDelete: SetNull`).
7. `SalesRecord` — Pencatatan Dual Price Tracking (`catalogPriceSnapshot`, `actualSellingPrice`, `negotiationDiff` dalam `Decimal(15, 0)`) beserta snapshot unit & marketing. Field `buyerName` dan `paymentMethod` bersifat **nullable** sesuai Pending Decisions.
8. `DailySequence` — Generator urutan harian `LD-YYYYMMDD-XXXX` (`Asia/Jakarta`).
9. `LeadNotification` — Metadata aktivitas lead WhatsApp resmi (`idempotencyKey` unique, `leadCode` unique). **Dilarang menyimpan isi percakapan/chat.**
10. `HermesOutbox` — Transactional outbox untuk pengiriman ke Hermes Marketing Center (`id` sebagai `Idempotency-Key`, `lockedAt`, `maxRetries = 5`).
11. `StorageCleanupJob` — Antrean penghapusan file Supabase Storage (`CleanupReason`, `CleanupStatus`, `maxRetries = 5`).
12. `WebhookEventLog` — Audit & deduplication webhook Hermes (`metadataPayload`, `processedAt` nullable, `claimToken` fencing UUID, `lockedAt`).
13. `AuditLog` — Pencatatan perubahan penting (`actorId`, `actorName`, `action`, `entity`, `entityId`, `beforeData`, `afterData`).

## 2. Tiga Partial Unique Indexes Wajib

Didefinisikan via custom SQL di `migration.sql` (karena Prisma schema belum mendukung klausa `WHERE` pada unique index):

1. `idx_unique_primary_image_per_vehicle`:
   ```sql
   CREATE UNIQUE INDEX "idx_unique_primary_image_per_vehicle"
   ON "VehicleMedia" ("vehicleId")
   WHERE "isPrimary" = true AND "type" = 'IMAGE';
   ```
2. `idx_unique_active_sale_per_vehicle`:
   ```sql
   CREATE UNIQUE INDEX "idx_unique_active_sale_per_vehicle"
   ON "SalesRecord" ("vehicleId")
   WHERE "status" = 'COMPLETED';
   ```
3. `idx_unique_active_cleanup_per_path`:
   ```sql
   CREATE UNIQUE INDEX "idx_unique_active_cleanup_per_path"
   ON "StorageCleanupJob" ("storagePath")
   WHERE "status" IN ('PENDING', 'PROCESSING')
      OR ("status" = 'FAILED' AND "retryCount" < "maxRetries");
   ```

## 3. Seeding Idempotent (`backend/prisma/seed.ts`)

- `Admin`: Upsert berdasarkan `ADMIN_SEED_EMAIL` dengan `ADMIN_SEED_PASSWORD` (hash `bcrypt`) dari `backend/.env`.
- `RoundRobinState`: Upsert singleton `id = 1`.
- `WebsiteSetting`: Upsert singleton `id = 1`.

---

## Perubahan Schema (Workstream 2B)

- **Migration `20261126063500_vehicle_category_to_string`**:
  - Mengubah kolom `"Vehicle"."category"` dari enum `"VehicleCategory"` menjadi `TEXT` (`ALTER TABLE "Vehicle" ALTER COLUMN "category" TYPE TEXT USING "category"::TEXT;`) dan menghapus enum `"VehicleCategory"` (`DROP TYPE "VehicleCategory";`) agar fleksibel menunggu finalisasi master data kategori Mustika 88.
  - Index `"Vehicle_category_idx"` serta ketiga partial unique indexes (`idx_unique_primary_image_per_vehicle`, `idx_unique_active_sale_per_vehicle`, `idx_unique_active_cleanup_per_path`) tetap dipertahankan.

## Perubahan Schema (Workstream 2D)

- **Migration `20261126071600_add_lead_notification_read_tracking`**:
  - Menambahkan kolom `"isRead" BOOLEAN NOT NULL DEFAULT false` dan `"readAt" TIMESTAMP(3)` pada tabel `"LeadNotification"`, beserta index `"LeadNotification_isRead_idx"`.
  - Seluruh 13 tabel dan ketiga partial unique indexes (`idx_unique_primary_image_per_vehicle`, `idx_unique_active_sale_per_vehicle`, `idx_unique_active_cleanup_per_path`) tetap utuh.
