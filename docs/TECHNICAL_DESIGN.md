# Technical Design — Mustika 88 Integrated Showroom

**Baseline:** PRD v4.1 / Technical Design v1.2.2 + Approved Operational Patches  
**Status:** Phase 1 — Project Foundation

## 1. Prinsip Arsitektur

- Single Application Domain + Single Backend Express REST API + Single PostgreSQL Database (`mustika88_db`).
- Official Website (`/`, `/login`) bersifat publik dan responsif (desktop, tablet, mobile).
- Admin Workspace (`/admin/*`) bersifat privat (single role `ADMIN`) dengan desain **strict desktop-only**: minimum width `1240px`, fixed left sidebar `250px`, dan horizontal scrolling pada viewport di bawah `1240px`.

## 2. Aturan Teknis Inti (Baseline v1.2.2)

1. **Monetary Serialization**: Nominal Rupiah disimpan sebagai `Decimal(15, 0)` di PostgreSQL, diproses dengan perhitungan integer/decimal-safe (`backend/src/utils/decimal.ts`), dan selalu diserialisasi sebagai `String` di API JSON.
2. **DailySequence WIB**: Perhitungan `dateKey` (`YYYYMMDD`) wajib menggunakan `Intl.DateTimeFormat.formatToParts()` dengan zona waktu `Asia/Jakarta` (`backend/src/utils/dateWib.ts`).
3. **Centralized Error Handling**: `AppError` + `notFoundHandler` + `errorHandler` menangani validasi Zod, error operasional, dan error internal secara konsisten.
4. **Pending Business Decisions (PRD Section 14)**: Tidak ada implementasi aturan asumsi untuk kalkulator kredit, masa berlaku `BOOKING`, login marketing, metode video storage, atau kebijakan `VOID` transaksi `SOLD`.

## 3. Keputusan Teknis Workstream 2B

1. **Master Data Kategori Dinamis**: `Vehicle.category` dikonversi menjadi `TEXT` agar tidak terkunci oleh PostgreSQL `ENUM`.
2. **`StorageProvider` Abstraction**: `SupabaseStorageAdapter` wajib digunakan pada environment non-test (`development`/`production`) dan akan melempar error eksplisit (`503 STORAGE_NOT_CONFIGURED`) jika kredensial belum disetel; `MockStorageAdapter` hanya diizinkan secara eksplisit pada `NODE_ENV=test`.
3. **Media Cleanup Idempotent**: Controller tidak pernah menghapus file dari Supabase Storage secara langsung; seluruh rollback upload gagal, hapus media, dan hard delete kendaraan men-enqueue `StorageCleanupJob` via `INSERT ... ON CONFLICT (...) WHERE ... DO NOTHING` agar selaras dengan `idx_unique_active_cleanup_per_path`.
4. **Penghapusan Primary Image**: Jika gambar dengan `isPrimary = true` dihapus, transaksi yang sama secara otomatis mempromosikan gambar tersisa (`type = IMAGE`) dengan `sortOrder` terkecil menjadi `isPrimary = true`.
5. **Video Kendaraan**: Hanya mendukung external URL tervalidasi (`http`/`https`) dengan `storagePath = null` sesuai Pending Decision #4.

## 4. Keputusan Teknis Workstream 2C

1. **Pending Decision #7 (`VOID` Transaksi `SOLD`)**: Ditunda tanpa menambah endpoint `VOID` dan tanpa mengubah `schema.prisma` hingga aturan bisnis final ditetapkan.
2. **PostgreSQL Timestamp & Zona Waktu WIB (`Asia/Jakarta`)**: Kolom `createdAt` Prisma di PostgreSQL bertipe `TIMESTAMP(3)` tanpa time zone yang menyimpan waktu dalam UTC. Pada query raw agregasi bulanan (`LeadNotification` dan `SalesRecord`), konversi eksplisit `("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta'` wajib digunakan agar pergantian tanggal/bulan pukul `00:00 WIB` (`17:00 UTC`) dikelompokkan secara akurat.
3. **Dual Price & Snapshot**: `catalogPrice` serta atribut kendaraan dan marketing selalu diambil langsung dari database di dalam transaksi `SELECT ... FOR UPDATE`, dan dihitung menggunakan `BigInt` (`subtractRupiah`).

## 5. Keputusan Teknis Workstream 2D

1. **Sequential Round Robin Concurrency-Safe**: Transaksi `AUTO_ROUND_ROBIN` mengunci `RoundRobinState (id = 1)` dengan `SELECT ... FOR UPDATE`, memilih kandidat `isActive = true && status = 'ACTIVE'` berurutan berdasarkan `(sortOrder, createdAt, id)` (melanjutkan posisi setelah marketing terakhir meski marketing tersebut baru saja menjadi `OFFLINE`/`ON_LEAVE`), dan memperbarui pointer atomik.
2. **Penanganan `NO_ACTIVE_MARKETING` (PRD 6.5)**: Bila seluruh marketing berstatus `OFFLINE`/`ON_LEAVE`/`isActive = false`, endpoint `POST /api/public/leads/whatsapp` mengembalikan `409 Conflict` (`NO_ACTIVE_MARKETING`) dengan menyertakan `officialWhatsappNumber` dari `WebsiteSetting (id = 1)`, tanpa membuat `LeadNotification`/`HermesOutbox` dan tanpa mengubah `RoundRobinState`.
3. **Concurrent Idempotency `P2002` & `DailySequence` WIB**: `POST /api/public/leads/whatsapp` mewajibkan header `Idempotency-Key`, menghasilkan `leadCode` (`LD-YYYYMMDD-XXXX`, min 4 digit tanpa batas atas) via `INSERT ... ON CONFLICT DO UPDATE` berbasis `Asia/Jakarta` (`Intl.DateTimeFormat.formatToParts()`), membuat `HermesOutbox (PENDING)` dalam transaksi yang sama, serta menangani Prisma `P2002` **khusus** pada `idempotencyKey` dengan mengembalikan lead eksisting (`200 OK`).
4. **Privacy & Metadata Only**: Endpoint publik marketing maupun lead tidak pernah mengekspos `phone` marketing; `LeadNotification` dan `HermesOutbox.payload` hanya menyimpan metadata tanpa isi percakapan WhatsApp.
