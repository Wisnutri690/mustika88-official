# MASTER PRD & TECHNICAL IMPLEMENTATION SPECIFICATION

# MUSTIKA 88 — INTEGRATED SHOWROOM WEB APPLICATION

**Document Type:** Product Requirements Document + Technical Specification  
**PRD Version:** 4.1 — Finalized Scope  
**Technical Design Baseline:** v1.2.2 + Approved Operational Patches  
**Project Status:** Ready for Implementation  
**Development Environment:** Google Antigravity IDE  
**Development Approach:** Phase-by-Phase Implementation  
**Target:** Production-Ready Full-Stack Web Application

---

# 1. PROJECT OVERVIEW

## 1.1 Project Description

Mustika 88 Integrated Showroom Web Application adalah platform digital terintegrasi untuk mengelola operasional showroom kendaraan sekaligus menyediakan website resmi sebagai media pemasaran dan penjualan kendaraan.

Sistem ini terdiri dari dua ruang kerja utama yang menggunakan satu backend dan satu database PostgreSQL.

### A. Official Website — Public

URL: `/`

Website resmi yang dapat diakses oleh seluruh pengunjung tanpa login.

Fungsi utama:

- Menampilkan profil perusahaan Mustika 88.
- Menampilkan katalog kendaraan yang tersedia.
- Menyediakan detail kendaraan beserta foto dan video.
- Menyediakan informasi tim marketing.
- Menghubungkan calon pembeli dengan tim marketing melalui WhatsApp resmi perusahaan.
- Menampilkan informasi lokasi dan operasional showroom.

Website wajib responsif untuk:

- Desktop.
- Tablet.
- Mobile.

### B. Admin Workspace — Private

URL: `/admin/*`

Workspace internal untuk pengelolaan operasional showroom.

Hanya pengguna dengan role Admin yang dapat mengakses sistem.

Fungsi utama:

- Dashboard monitoring.
- Manajemen kendaraan.
- Manajemen media kendaraan.
- Monitoring penjualan.
- Monitoring aktivitas lead WhatsApp.
- Manajemen tim marketing.
- Pengaturan informasi website.

**Penting:** MVP menggunakan satu role, yaitu Admin. Tidak ada akses login untuk marketing maupun customer.

---

# 2. PROJECT OBJECTIVES

Tujuan utama pengembangan sistem:

1. Digitalisasi inventaris kendaraan showroom.
2. Mempermudah publikasi dan pembaruan katalog kendaraan.
3. Memusatkan pengelolaan data kendaraan dalam satu sistem.
4. Mengelola distribusi calon pembeli kepada tim marketing secara otomatis.
5. Mencatat aktivitas lead WhatsApp.
6. Memonitor transaksi penjualan dengan pencatatan harga katalog dan harga aktual.
7. Menyediakan dashboard untuk memantau performa showroom.
8. Mengurangi pencatatan operasional secara manual.
9. Membangun fondasi sistem yang dapat dikembangkan untuk kebutuhan operasional berikutnya.

---

# 3. SYSTEM ARCHITECTURE

## 3.1 Architecture Overview

Gunakan arsitektur:

**Single Application Domain + Single Backend + Single PostgreSQL Database.**

Komponen:

- Frontend: React Application.
- Backend: Express REST API.
- Database: PostgreSQL.
- ORM: Prisma.
- File Storage: Supabase Storage.
- WhatsApp Integration: WhatsApp Business Platform.
- Marketing Inbox: Hermes Marketing Center.
- Map Integration: Google Maps.

Seluruh aktivitas Admin dan Official Website harus menggunakan sumber data yang sama.

Tidak diperbolehkan membuat database terpisah untuk website publik dan admin.

## 3.2 Application Structure

```text
mustika-88/
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── public/
│   │   │   └── admin/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── contexts/
│   │   ├── routes/
│   │   ├── types/
│   │   └── utils/
│   │
│   └── ...
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── middlewares/
│   │   ├── workers/
│   │   ├── utils/
│   │   ├── validators/
│   │   └── server.ts
│   │
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   │
│   └── ...
│
├── docs/
│   ├── PRD.md
│   ├── TECHNICAL_DESIGN.md
│   ├── DATABASE_DESIGN.md
│   ├── API_DOCUMENTATION.md
│   └── IMPLEMENTATION_LOG.md
│
└── README.md
```

Struktur tersebut merupakan baseline. Boleh dikembangkan jika ada alasan teknis yang jelas, tetapi jangan mengubah pemisahan frontend dan backend.

## 3.3 Application Routing

| Route                  | Description               | Access |
| ---------------------- | ------------------------- | ------ |
| `/`                    | Official Website          | Public |
| `/login`               | Admin Login               | Public |
| `/admin`               | Dashboard                 | Admin  |
| `/admin/vehicles`      | Vehicle Management        | Admin  |
| `/admin/media`         | Vehicle Media Management  | Admin  |
| `/admin/sales`         | Sales Monitoring          | Admin  |
| `/admin/notifications` | Customer Notification Log | Admin  |
| `/admin/marketing`     | Marketing Management      | Admin  |
| `/admin/settings`      | Website Settings          | Admin  |

Seluruh route `/admin/*` wajib dilindungi authentication dan authorization.

Pengunjung yang belum login harus diarahkan ke `/login`.

---

# 4. TECHNOLOGY STACK

## 4.1 Frontend

- React.js
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Lucide React

Persyaratan:

- Gunakan TypeScript secara konsisten.
- Pisahkan komponen berdasarkan tanggung jawab.
- Gunakan reusable components.
- Pisahkan API service dari UI components.
- Hindari duplikasi business logic.
- Gunakan environment variables untuk konfigurasi.
- Implementasikan loading, error, dan empty states.

## 4.2 Backend

- Node.js
- Express.js
- TypeScript
- Prisma ORM
- PostgreSQL

Persyaratan:

- Gunakan REST API.
- Pisahkan Routes, Controllers, dan Services.
- Validasi seluruh input dari client.
- Implementasikan centralized error handling.
- Gunakan database transactions untuk proses kritis.
- Jangan menempatkan business logic kompleks di controller.

## 4.3 External Services

| Service                    | Purpose                                |
| -------------------------- | -------------------------------------- |
| Supabase Storage           | Penyimpanan foto dan media kendaraan   |
| WhatsApp Business Platform | Nomor WhatsApp resmi perusahaan        |
| Hermes Marketing Center    | Shared Inbox dan distribusi komunikasi |
| Google Maps                | Lokasi showroom                        |
| Vercel                     | Frontend deployment                    |
| VPS                        | Backend deployment                     |
| PostgreSQL Hosting         | Database production                    |

---

# 5. UI/UX DESIGN REQUIREMENTS

## 5.1 Official Website

Website publik harus memiliki desain profesional, modern, premium, dan mencerminkan identitas showroom kendaraan.

### Desktop Layout

- Horizontal navbar.
- Hero section.
- Featured vehicles.
- Vehicle catalog 3 kolom.
- Filter dan search.
- Modal detail kendaraan multi-kolom.
- Company profile.
- Marketing section.
- Showroom location.
- Footer.

### Mobile Layout

- Hamburger menu.
- Slide-out navigation drawer.
- Katalog 1 kolom.
- Detail kendaraan yang disesuaikan untuk layar kecil.
- Satu Floating WhatsApp Button.
- Tidak boleh terjadi horizontal overflow.

## 5.2 Admin Workspace

**STRICT DESKTOP-ONLY DESIGN**

Ketentuan:

- Minimum design width: 1240px.
- Fixed left sidebar: 250px.
- Main content menggunakan sisa ruang.
- KPI tetap sejajar.
- Tabel tidak diubah menjadi card mobile.
- Form tidak diubah menjadi mobile layout.
- Jika layar di bawah 1240px, gunakan horizontal scrolling pada workspace.

Jangan membuat desain admin mobile-responsive yang mengubah struktur layout.

## 5.3 Design Consistency

Gunakan design system yang konsisten:

- Typography.
- Color palette.
- Spacing.
- Border radius.
- Shadows.
- Button styles.
- Form components.
- Modal.
- Tables.
- Status badges.
- Loading states.
- Empty states.

Buat reusable UI components untuk menghindari perbedaan tampilan antarhalaman.

Jangan menggunakan desain generik tanpa memperhatikan identitas visual Mustika 88.

---

# 6. OFFICIAL WEBSITE FEATURES

## 6.1 Homepage

Homepage wajib memiliki:

1. Navbar.
2. Hero Section.
3. Featured Vehicles.
4. Vehicle Categories.
5. Vehicle Catalog.
6. Company Profile.
7. Marketing Team.
8. Showroom Location.
9. Operating Hours.
10. Footer.

Konten dinamis harus berasal dari API backend.

## 6.2 Vehicle Categories

Kategori kendaraan:

- Mobil Keluarga.
- SUV.
- MPV.
- Pickup.
- Niaga Ringan.
- Truk.
- Dump Truck.

Kategori dapat digunakan untuk filter katalog.

## 6.3 Vehicle Catalog

Fitur:

- Search kendaraan.
- Filter kategori.
- Filter kondisi NEW / USED.
- Filter status AVAILABLE / BOOKING.
- Sorting terbaru.
- Sorting harga terendah.
- Sorting harga tertinggi.

Aturan visibilitas:

- DRAFT tidak ditampilkan.
- SOLD tidak ditampilkan sebagai stok tersedia.
- AVAILABLE dapat ditampilkan.
- BOOKING dapat ditampilkan dengan indikator status yang jelas.

Data katalog harus selalu mengikuti status terbaru dari backend.

## 6.4 Vehicle Detail Modal

Ketika customer memilih kendaraan, tampilkan detail kendaraan.

Informasi:

- Nama kendaraan.
- Brand.
- Model.
- Tahun.
- Kondisi.
- Harga katalog.
- Spesifikasi.
- Status.
- Foto kendaraan.
- Video kendaraan.
- Informasi showroom.
- CTA WhatsApp.

Media menggunakan tab:

- Photos.
- Videos.

CTA WhatsApp harus membawa konteks kendaraan yang sedang dilihat.

Contoh pesan:

"Halo Mustika 88, saya tertarik dengan kendaraan [Nama Kendaraan]. Apakah unit ini masih tersedia?"

Jangan mengasumsikan unit AVAILABLE jika status terbaru menunjukkan BOOKING.

## 6.5 WhatsApp Contact System

Sistem menggunakan:

**SATU NOMOR WHATSAPP RESMI PERUSAHAAN.**

Percakapan dikelola melalui WhatsApp Business Platform dan Hermes Marketing Center sebagai Shared Inbox.

Customer tidak diarahkan ke nomor pribadi marketing melalui tombol WhatsApp publik.

Saat customer menekan tombol WhatsApp, tampilkan modal dengan dua pilihan.

### Tab 1 — Auto Round Robin

Pilihan default.

Sistem otomatis mengalokasikan lead kepada marketing secara berurutan.

Ketentuan:

- Hanya marketing ACTIVE yang dapat menerima lead.
- OFFLINE dilewati.
- ON_LEAVE dilewati.
- Assignment dilakukan oleh backend.
- Assignment harus aman terhadap concurrent requests.
- Customer tetap berkomunikasi melalui nomor WhatsApp resmi perusahaan.

### Tab 2 — Choose Marketing

Customer dapat memilih marketing tertentu.

Ketentuan:

- Hanya marketing ACTIVE yang ditampilkan.
- Pilihan marketing harus divalidasi kembali oleh backend.
- Lead tetap masuk melalui nomor resmi perusahaan.
- Assignment marketing dicatat dalam database.

Jika tidak ada marketing ACTIVE, sistem tidak boleh membuat assignment palsu. Tampilkan pesan bahwa tim marketing belum tersedia dan sediakan jalur kontak resmi sesuai konfigurasi perusahaan.

---

# 7. ADMIN WORKSPACE FEATURES

## 7.1 Dashboard Overview

Dashboard menampilkan empat KPI utama:

1. Available Stock.
2. Vehicles Sold This Month.
3. Total Actual Revenue.
4. Incoming WhatsApp Leads.

### Analytics

Grafik enam bulan:

- Lead Volume.
- Completed Sales.

### Marketing Leaderboard

Tampilkan performa marketing berdasarkan data penjualan.

### Sales Summary

Tampilkan ringkasan transaksi terbaru.

Seluruh angka dashboard harus berasal dari database, bukan dummy data pada production.

Nominal uang harus diformat ke Rupiah pada frontend.

## 7.2 Vehicle Management

Fitur CRUD:

- Create Vehicle.
- Read Vehicle.
- Update Vehicle.
- Delete / Archive Vehicle.
- Update Vehicle Status.

Status kendaraan:

| Status    | Description                 |
| --------- | --------------------------- |
| DRAFT     | Belum dipublikasikan        |
| AVAILABLE | Tersedia                    |
| BOOKING   | Sedang dalam proses booking |
| SOLD      | Sudah terjual               |

Ketentuan:

- Kendaraan DRAFT tidak tampil di katalog publik.
- Kendaraan SOLD tidak tampil sebagai stok tersedia.
- Perubahan harga harus dicatat dalam AuditLog.
- Perubahan status harus dicatat dalam AuditLog.
- Kendaraan dengan histori transaksi tidak boleh dihapus secara sembarangan.

Gunakan soft delete melalui `isArchived = true` apabila kendaraan telah memiliki histori penjualan.

## 7.3 Vehicle Media Management

Halaman Media menggunakan layout dua kolom.

Fitur:

- Upload multiple images.
- Preview images.
- Reorder images.
- Set primary image.
- Delete image.
- Add video.
- Update video.
- Delete video.

Ketentuan:

- Satu kendaraan hanya boleh memiliki satu primary image.
- Media disimpan menggunakan Supabase Storage atau URL eksternal sesuai jenis media.
- Penghapusan media harus melalui mekanisme StorageCleanupJob.
- Jangan langsung menghapus file storage sebelum validasi relasi database.

Video mendukung URL eksternal maupun mekanisme storage yang nantinya diputuskan.

Keputusan metode penyimpanan video masih PENDING.

## 7.4 Sales Monitoring — Dual Price Tracking

Ini merupakan fitur penting dalam sistem.

Sistem harus mencatat dua jenis harga:

1. Catalog Price: Harga awal kendaraan yang ditampilkan di website.
2. Actual Selling Price: Harga aktual setelah proses negosiasi dan closing.

### Sales Closing Workflow

Closing dilakukan ketika Admin mengubah status kendaraan menjadi SOLD.

Alur:

1. Admin membuka detail kendaraan.
2. Admin mengubah status menjadi SOLD.
3. Admin mengisi Actual Selling Price.
4. Backend melakukan validasi.
5. Backend mengambil Catalog Price terbaru langsung dari database.
6. Backend membuat SalesRecord.
7. Backend menyimpan snapshot kendaraan.
8. Backend menyimpan snapshot marketing.
9. Backend menghitung selisih harga.
10. Backend mencatat AuditLog.
11. Seluruh proses dilakukan dalam satu database transaction.

Formula:

`negotiationDiff = catalogPriceSnapshot - actualSellingPrice`

Contoh:

- Catalog Price: Rp150.000.000.
- Actual Selling Price: Rp145.000.000.
- Negotiation Diff: Rp5.000.000.

### SalesRecord Snapshot

Wajib menyimpan:

- vehicleId.
- vehicleNameSnapshot.
- vehicleBrandSnapshot.
- vehicleModelSnapshot.
- vehicleYearSnapshot.
- marketingNameSnapshot.
- catalogPriceSnapshot.
- actualSellingPrice.
- negotiationDiff.
- status.
- createdAt.

`buyerName` dan `paymentMethod` disiapkan nullable.

Jangan mengasumsikan keduanya wajib diisi.

Riwayat penjualan harus tetap konsisten walaupun data kendaraan atau marketing diubah setelah transaksi.

---

# 8. CUSTOMER NOTIFICATION LOG

Route: `/admin/notifications`

Halaman ini berfungsi untuk memonitor aktivitas customer yang menghubungi WhatsApp resmi perusahaan.

Informasi yang dapat ditampilkan:

- Lead Code.
- Customer Phone Number.
- Vehicle Context.
- Assigned Marketing.
- Assignment Type.
- Lead Source.
- Timestamp.
- Notification Status.

**PRIVACY REQUIREMENT**

Database Mustika 88 hanya menyimpan metadata aktivitas customer.

DILARANG menyimpan:

- Isi percakapan WhatsApp.
- Pesan pribadi customer.
- Isi media percakapan.
- Salinan seluruh chat Hermes.

Isi percakapan tetap dikelola di Hermes Shared Inbox.

---

# 9. MARKETING MANAGEMENT

Route: `/admin/marketing`

Admin dapat:

- Menambahkan marketing.
- Mengubah profil marketing.
- Mengaktifkan marketing.
- Menonaktifkan marketing.
- Mengatur status kehadiran.
- Melihat performa penjualan.
- Melihat jumlah lead yang diterima.

Status marketing:

| Status   | Round Robin |
| -------- | ----------- |
| ACTIVE   | Eligible    |
| OFFLINE  | Skip        |
| ON_LEAVE | Skip        |

Marketing yang tidak aktif atau sedang cuti harus dilewati oleh Round Robin.

MVP tidak menyediakan akun login marketing.

---

# 10. WEBSITE SETTINGS

Route: `/admin/settings`

Admin dapat mengelola informasi publik:

- Company Name.
- Company Description.
- Company Logo.
- Official WhatsApp Number.
- Showroom Address.
- Google Maps Location.
- Operating Hours.
- Contact Information.
- Website Configuration.

Perubahan informasi harus langsung tercermin pada Official Website setelah data berhasil diperbarui.

---

# 11. DATABASE & TECHNICAL SPECIFICATION

**Baseline: Technical Design v1.2.2 + Approved Operational Patches.**

Jangan mengganti atau menyederhanakan aturan teknis berikut.

## 11.1 Monetary Serialization

Seluruh nominal Rupiah:

- PostgreSQL: `Decimal(15, 0)`.
- API Response: String.
- Frontend: Format Rupiah.

JANGAN mengirim nominal uang sebagai JSON number.

Contoh:

```json
{
  "catalogPrice": "150000000",
  "actualSellingPrice": "145000000"
}
```

Gunakan decimal-safe calculations pada backend.

## 11.2 Required Partial Unique Indexes

Tiga partial unique indexes wajib dibuat melalui custom SQL di file `migration.sql` Prisma.

### Index 1 — Primary Vehicle Image

```sql
CREATE UNIQUE INDEX
"idx_unique_primary_image_per_vehicle"
ON "VehicleMedia" ("vehicleId")
WHERE "isPrimary" = true
AND "type" = 'IMAGE';
```

### Index 2 — Active Sale Per Vehicle

```sql
CREATE UNIQUE INDEX
"idx_unique_active_sale_per_vehicle"
ON "SalesRecord" ("vehicleId")
WHERE "status" = 'COMPLETED';
```

### Index 3 — Active Storage Cleanup Per Path

```sql
CREATE UNIQUE INDEX
"idx_unique_active_cleanup_per_path"
ON "StorageCleanupJob" ("storagePath")
WHERE
  "status" IN ('PENDING', 'PROCESSING')
  OR (
    "status" = 'FAILED'
    AND "retryCount" < "maxRetries"
  );
```

Antigravity wajib memastikan SQL index benar-benar tercatat di migration dan berhasil dibuat pada PostgreSQL.

Jangan hanya mengandalkan Prisma Schema karena partial unique indexes membutuhkan custom SQL.

## 11.3 RoundRobinState

RoundRobinState harus singleton.

Ketentuan:

- `id = 1`.
- `lastMarketingId` memiliki Foreign Key ke `Marketing.id`.
- `onDelete: SetNull`.

Assignment wajib menggunakan:

`SELECT ... FOR UPDATE`

Dalam satu transaksi:

1. Lock RoundRobinState.
2. Ambil marketing ACTIVE berikutnya.
3. Update pointer.
4. Insert LeadNotification.
5. Commit.

Tujuannya menghindari dua request bersamaan mendapatkan assignment yang tidak konsisten.

## 11.4 Lead Idempotency

LeadNotification memiliki unique `idempotencyKey`.

Request publik wajib mendukung header:

`Idempotency-Key`

Jika terjadi concurrent conflict Prisma P2002 khusus `idempotencyKey`:

- Jangan mengembalikan 500.
- Ambil lead yang sudah tersimpan.
- Kembalikan lead eksisting.
- Response: `200 OK`.

Pastikan penanganan P2002 tidak salah menganggap seluruh unique constraint sebagai konflik idempotency.

## 11.5 DailySequence

Sistem menggunakan DailySequence untuk menghasilkan leadCode.

Format:

`LD-YYYYMMDD-XXXX`

Contoh:

- LD-20261126-0001
- LD-20261126-0002
- LD-20261126-9999
- LD-20261126-10000

Tidak ada batas atas empat digit.

Nomor harus terus bertambah tanpa reset sebelum hari berganti.

Gunakan:

`INSERT ... ON CONFLICT DO UPDATE`

Tanggal wajib dihitung menggunakan:

`Intl.DateTimeFormat.formatToParts()`

Timezone:

`Asia/Jakarta`

Jangan menggunakan tanggal UTC secara langsung untuk menentukan dateKey.

## 11.6 Sales Closing Concurrency

Saat kendaraan akan diubah menjadi SOLD:

1. Lock Vehicle row menggunakan `SELECT ... FOR UPDATE`.
2. Validasi status bukan SOLD.
3. Ambil catalogPrice dari database.
4. Validasi actualSellingPrice > 0.
5. Insert SalesRecord.
6. Insert AuditLog.
7. Update status kendaraan.
8. Commit transaction.

Seluruh operasi harus atomik.

Jangan membuat dua transaksi aktif untuk kendaraan yang sama.

---

# 12. BACKGROUND WORKERS & STORAGE SAFEGUARDS

## 12.1 Exponential Backoff

Standar seluruh worker:

`maxRetries = 5`

Jadwal retry:

| Attempt | Delay      |
| ------- | ---------- |
| 1       | 1 minute   |
| 2       | 5 minutes  |
| 3       | 15 minutes |
| 4       | 30 minutes |
| 5       | 60 minutes |

Lease timeout:

`5 minutes`

Gunakan `lockedAt` untuk mengidentifikasi pekerjaan yang mengalami timeout.

## 12.2 HermesOutbox

Gunakan transactional outbox pattern.

LeadNotification dan HermesOutbox harus dibuat dalam database transaction yang sama.

Worker:

1. Claim job menggunakan `FOR UPDATE SKIP LOCKED`.
2. Update status PROCESSING.
3. Simpan lockedAt.
4. Commit database transaction.
5. Kirim HTTP request ke Hermes setelah commit.
6. Kirim header `Idempotency-Key: <HermesOutbox.id>`.
7. Sertakan `leadCode`.
8. Update status berdasarkan hasil request.

Jangan melakukan HTTP request ke Hermes saat database transaction masih terbuka.

Job PROCESSING dengan `lockedAt` lebih dari lima menit harus dapat direclaim.

Jika Hermes tidak mendukung deduplication, dokumentasikan bahwa delivery bersifat at-least-once.

Jangan mengklaim exactly-once delivery tanpa dukungan teknis.

## 12.3 StorageCleanupJob

Gunakan enum:

```typescript
enum CleanupReason {
  UPLOAD_ROLLBACK,
  MEDIA_DELETED,
  VEHICLE_DELETED,
  ORPHAN_RECONCILIATION,
}

enum CleanupStatus {
  PENDING,
  PROCESSING,
  COMPLETED,
  FAILED,
}
```

Ketentuan:

- Gunakan retry mechanism.
- Gunakan deduplication partial unique index.
- Lakukan pre-delete safety check ke VehicleMedia.
- Jangan hapus file yang masih digunakan.
- Hard delete kendaraan harus meng-enqueue seluruh storagePath media terkait.
- Jangan menghapus file langsung dari controller.

### Orphan Reconciliation

Jalankan rekonsiliasi file yatim setiap hari.

Kriteria:

- File lebih dari 24 jam.
- Tidak memiliki referensi pada VehicleMedia.
- Seluruh halaman listing Supabase Storage wajib diproses menggunakan full pagination.

Jangan hanya memeriksa halaman pertama.

## 12.4 WebhookEventLog

WebhookEventLog wajib memiliki:

- metadataPayload.
- receivedAt.
- processedAt (nullable).
- processingStatus.
- lockedAt.
- claimToken (String?, fencing UUID).

Status:

- PENDING.
- PROCESSING.
- PROCESSED.
- FAILED.

### Webhook Security

- Verifikasi HMAC menggunakan raw request body.
- Ikuti kontrak signature resmi Hermes.
- Jangan mengarang format signature.
- Replay protection window ±5 menit.

### Atomic Claim

Sistem dapat melakukan claim untuk:

- PENDING.
- FAILED.
- PROCESSING yang lockedAt lebih dari lima menit.

Setiap claim menghasilkan claimToken UUID baru.

Saat update LeadNotification dan WebhookEventLog:

- Jalankan dalam satu transaksi.
- Verifikasi kepemilikan claimToken.
- Pastikan worker lama tidak dapat mengubah hasil setelah claim diambil worker lain.

Sediakan scheduled recovery worker untuk memulihkan:

- PENDING.
- FAILED.
- Stale PROCESSING.

**Webhook tidak boleh menyimpan isi percakapan WhatsApp.**

---

# 13. SECURITY REQUIREMENTS

## 13.1 Authentication

- Password hashing menggunakan bcrypt.
- JWT memiliki masa berlaku terbatas.
- JWT disimpan pada HttpOnly Secure Cookie.
- Jangan menyimpan JWT pada localStorage.
- Implementasikan authentication middleware.

## 13.2 Authorization

MVP hanya memiliki Admin role.

Seluruh endpoint `/api/admin/*` harus melakukan validasi session dan role.

## 13.3 CSRF Protection

Seluruh endpoint mutasi `/api/admin/*` wajib memiliki proteksi CSRF.

Perhatikan:

- POST.
- PUT.
- PATCH.
- DELETE.

## 13.4 Rate Limiting

Wajib untuk:

- Login endpoint.
- Public WhatsApp Lead endpoint.

## 13.5 Input Validation

Seluruh input backend wajib divalidasi.

Jangan hanya mengandalkan validasi frontend.

Validasi:

- Required fields.
- Data types.
- Numeric values.
- Decimal values.
- Status transitions.
- Foreign keys.
- Media URLs.
- User permissions.

## 13.6 AuditLog

Setiap perubahan penting harus memiliki AuditLog:

- Harga kendaraan.
- Status kendaraan.
- Sales closing.
- Perubahan informasi penting.
- Operasi yang berdampak pada transaksi.

AuditLog minimal mencatat:

- Actor.
- Action.
- Entity.
- Entity ID.
- BeforeData.
- AfterData.
- Timestamp.

Jangan menyimpan informasi sensitif yang tidak diperlukan.

---

# 14. PENDING BUSINESS DECISIONS

Bagian ini merupakan daftar keputusan yang belum disetujui.

**DILARANG MENGARANG, MENGAMBIL KEPUTUSAN SENDIRI, ATAU MENGIMPLEMENTASIKAN ASUMSI BISNIS.**

| No  | Decision                                            | Status            |
| --- | --------------------------------------------------- | ----------------- |
| 1   | Kalkulator simulasi kredit masuk MVP atau pasca-MVP | PENDING           |
| 2   | buyerName pada SalesRecord                          | Nullable, PENDING |
| 3   | paymentMethod pada SalesRecord                      | Nullable, PENDING |
| 4   | Video upload Supabase atau external URL             | PENDING           |
| 5   | Masa berlaku dan pembatalan BOOKING                 | PENDING           |
| 6   | Role khusus Marketing                               | Future Scope      |
| 7   | Kebijakan VOID transaksi SOLD                       | PENDING           |

Untuk kebutuhan database, field yang sudah ditentukan nullable dapat disiapkan tanpa mengimplementasikan aturan bisnis yang belum disepakati.

Jika suatu keputusan diperlukan untuk melanjutkan pekerjaan, berhenti pada bagian terkait dan ajukan pertanyaan kepada user.

Jangan mengubah keputusan tersebut menjadi aturan otomatis.

---

# 15. DEVELOPMENT ROADMAP

Implementasi wajib dilakukan secara bertahap.

**DILARANG mengimplementasikan seluruh fase sekaligus.**

Setiap fase memiliki deliverables, testing, dan acceptance criteria.

## PHASE 1 — PROJECT FOUNDATION

### Objectives

Membangun fondasi frontend, backend, database, dan struktur project.

### Tasks

1. Inspect development environment dan repository.
2. Setup frontend React + TypeScript + Vite.
3. Setup Tailwind CSS.
4. Setup React Router.
5. Setup backend Express + TypeScript.
6. Setup PostgreSQL.
7. Setup Prisma ORM.
8. Buat schema.prisma berdasarkan Technical Design v1.2.2.
9. Implementasikan seluruh operational patches yang telah disetujui.
10. Buat migration awal.
11. Implementasikan tiga partial unique indexes.
12. Setup environment variables.
13. Buat database seed.
14. Buat Admin seed.
15. Buat RoundRobinState seed dengan id = 1.
16. Buat WebsiteSetting seed dengan id = 1.
17. Verifikasi database connection.
18. Verifikasi seluruh index.
19. Dokumentasikan struktur project.

### Acceptance Criteria

- Frontend berhasil dijalankan.
- Backend berhasil dijalankan.
- Frontend dapat berkomunikasi dengan backend.
- PostgreSQL berhasil terkoneksi.
- Prisma berhasil melakukan migration.
- Seluruh model database sesuai baseline.
- Tiga partial unique indexes berhasil dibuat.
- Seed Admin berhasil.
- RoundRobinState id = 1 tersedia.
- WebsiteSetting id = 1 tersedia.
- Tidak ada migration error.

### Output

- Project foundation.
- Database schema.
- Migration files.
- Seed script.
- Environment example.
- Dokumentasi setup.

**STOP setelah Phase 1 selesai. Tunggu persetujuan user sebelum melanjutkan Phase 2.**

---

## PHASE 2 — BACKEND CORE

### Objectives

Membangun seluruh business logic dan REST API.

### Tasks

1. Admin authentication.
2. JWT Cookie.
3. CSRF protection.
4. Rate limiting.
5. Vehicle CRUD.
6. Vehicle status management.
7. Vehicle media management.
8. Supabase Storage integration.
9. Sales closing.
10. Dual Price Tracking.
11. SalesRecord snapshot.
12. AuditLog.
13. Dashboard API.
14. LeadNotification.
15. Round Robin assignment.
16. DailySequence.
17. Lead idempotency.
18. Backend validation.
19. Error handling.
20. API documentation.

### Acceptance Criteria

- Admin dapat login dan logout.
- Protected API tidak dapat diakses tanpa autentikasi.
- CRUD kendaraan berjalan.
- Media dapat dikelola dengan aman.
- Sales closing berjalan secara atomik.
- Catalog Price dan Actual Selling Price tersimpan.
- Snapshot tidak berubah ketika data master diperbarui.
- Round Robin tidak mengalami race condition.
- Lead idempotency berjalan.
- DailySequence menggunakan WIB.
- Dashboard API mengembalikan data aktual.
- Nominal API dikirim sebagai string.

**STOP setelah Phase 2 selesai dan seluruh API diuji.**

---

## PHASE 3 — ADMIN WORKSPACE

### Objectives

Membangun seluruh halaman Admin Workspace.

### Tasks

1. Admin Layout.
2. Fixed Sidebar 250px.
3. Dashboard.
4. Vehicle Management.
5. Vehicle Form.
6. Vehicle Detail.
7. Vehicle Media.
8. Sales Monitoring.
9. Customer Notification Log.
10. Marketing Management.
11. Website Settings.

### Acceptance Criteria

- Semua halaman dapat diakses sesuai route.
- Layout minimum 1240px.
- Sidebar fixed 250px.
- Tabel dan KPI tidak berubah menjadi mobile cards.
- Seluruh data terhubung dengan backend.
- CRUD berjalan dari UI.
- Loading, error, dan empty states tersedia.
- Status kendaraan ditampilkan secara konsisten.
- Penjualan menampilkan kedua jenis harga.
- Tidak ada dummy data pada fitur production.

**STOP setelah Phase 3 selesai.**

---

## PHASE 4 — OFFICIAL WEBSITE

### Objectives

Membangun website resmi Mustika 88.

### Tasks

1. Homepage.
2. Responsive Navbar.
3. Mobile Hamburger Menu.
4. Slide-out Drawer.
5. Hero Section.
6. Featured Vehicles.
7. Vehicle Categories.
8. Search and Filters.
9. Vehicle Catalog.
10. Vehicle Detail Modal.
11. Multi-angle Photo Gallery.
12. Video Tab.
13. Company Profile.
14. Marketing Team.
15. Showroom Location.
16. Operating Hours.
17. Official WhatsApp Modal.
18. Round Robin Contact.
19. Manual Marketing Selection.
20. Footer.

### Acceptance Criteria

- Website dapat diakses tanpa login.
- Layout responsif desktop, tablet, dan mobile.
- Katalog mengambil data dari backend.
- Kendaraan DRAFT dan SOLD tidak tampil sebagai stok tersedia.
- Detail kendaraan menampilkan data terbaru.
- Foto dan video dapat ditampilkan.
- WhatsApp modal berjalan.
- Round Robin dan manual selection berjalan.
- Nomor resmi perusahaan digunakan.
- CTA membawa konteks kendaraan.
- Tidak ada horizontal overflow pada mobile.

**STOP setelah Phase 4 selesai.**

---

## PHASE 5 — INTEGRATIONS, TESTING & DEPLOYMENT

### Objectives

Menyelesaikan seluruh integrasi eksternal dan menyiapkan aplikasi untuk production.

### Tasks

1. HermesOutbox worker.
2. Hermes webhook integration.
3. Webhook signature verification.
4. WebhookEventLog.
5. Atomic webhook claiming.
6. Scheduled recovery worker.
7. StorageCleanupJob.
8. Orphan reconciliation.
9. Exponential backoff.
10. Worker lease timeout.
11. Concurrency testing.
12. Idempotency testing.
13. Storage safety testing.
14. Security testing.
15. API integration testing.
16. Frontend integration testing.
17. Production environment configuration.
18. Frontend deployment.
19. Backend deployment.
20. PostgreSQL production setup.
21. Final production verification.

### Acceptance Criteria

- HermesOutbox tidak mengirim request sebelum database commit.
- Duplicate delivery ditangani sesuai kemampuan Hermes.
- Webhook menggunakan HMAC sesuai kontrak resmi.
- ClaimToken mencegah stale worker menimpa hasil worker terbaru.
- Recovery worker berjalan.
- StorageCleanupJob berjalan.
- Orphan reconciliation memproses seluruh pagination.
- Retry menggunakan exponential backoff.
- Concurrency test berhasil.
- Security test berhasil.
- Production deployment berhasil.
- Seluruh fitur MVP berfungsi end-to-end.

---

# 16. TESTING REQUIREMENTS

Setiap fase wajib memiliki testing sebelum dinyatakan selesai.

Prioritas testing:

### Database

- Unique constraints.
- Foreign key constraints.
- Partial unique indexes.
- Decimal serialization.
- Transaction rollback.

### Business Logic

- Vehicle status transitions.
- Sales closing.
- Dual price calculation.
- Round Robin.
- Manual marketing assignment.
- DailySequence.

### Concurrency

- Simultaneous Round Robin requests.
- Simultaneous Sales Closing.
- Duplicate idempotency keys.
- Concurrent worker claims.
- Webhook stale worker.

### Security

- Invalid login.
- Expired JWT.
- Unauthorized admin access.
- CSRF validation.
- Rate limiting.
- Invalid request payload.

### Storage

- Upload failure.
- Upload rollback.
- Media deletion.
- Vehicle deletion.
- Orphan reconciliation.
- Pre-delete safety check.

Jangan menyatakan testing berhasil jika hanya melakukan pengecekan manual tanpa menjalankan test yang relevan.

---

# 17. ANTIGRAVITY DEVELOPMENT RULES

Bagian ini merupakan instruksi wajib selama proses pengembangan.

## 17.1 Role

Bertindak sebagai:

- Senior Full-Stack Developer.
- Software Architect.
- Database Engineer.
- Technical Lead.

Utamakan maintainability, security, data integrity, dan production readiness.

## 17.2 Follow the PRD

PRD ini merupakan sumber utama keputusan produk dan implementasi.

Jangan:

- Mengubah business rules tanpa persetujuan.
- Menghilangkan fitur yang telah disetujui.
- Mengganti stack teknologi tanpa alasan dan persetujuan.
- Mengabaikan concurrency safeguards.
- Menggunakan dummy data sebagai implementasi production.
- Mengarang kontrak integrasi eksternal.
- Mengimplementasikan pending decisions berdasarkan asumsi.

Jika ada konflik antara implementasi dan PRD, ikuti PRD dan laporkan konflik tersebut.

## 17.3 One Phase at a Time

Kerjakan satu fase saja.

Jangan melanjutkan ke fase berikutnya tanpa persetujuan user.

Setiap fase harus melalui:

1. Analysis.
2. Implementation Planning.
3. Development.
4. Testing.
5. Validation.
6. Documentation.
7. User Review.

## 17.4 Existing Project Inspection

Sebelum membuat atau mengubah file:

- Periksa struktur repository.
- Periksa package.json.
- Periksa dependencies.
- Periksa konfigurasi TypeScript.
- Periksa environment.
- Periksa file yang sudah ada.

Jangan menimpa konfigurasi yang sudah benar.

Jika project sudah memiliki file atau implementasi yang relevan, evaluasi dan gunakan kembali jika sesuai.

## 17.5 Coding Standards

- TypeScript.
- Clean code.
- Reusable components.
- Separation of concerns.
- Centralized error handling.
- Secure environment configuration.
- Proper database transactions.
- Consistent naming conventions.
- No unnecessary dependencies.
- No duplicated business logic.

## 17.6 Documentation

Perbarui dokumentasi ketika terdapat perubahan:

- README.md.
- PRD.md.
- TECHNICAL_DESIGN.md.
- DATABASE_DESIGN.md.
- API_DOCUMENTATION.md.
- IMPLEMENTATION_LOG.md.

Setiap perubahan database wajib terdokumentasi.

Setiap keputusan teknis baru harus memiliki alasan.

## 17.7 Error Handling

Jika menemukan error:

1. Identifikasi penyebab.
2. Jelaskan dampaknya.
3. Berikan solusi.
4. Implementasikan perbaikan.
5. Jalankan ulang testing.
6. Dokumentasikan hasilnya.

Jangan menyembunyikan error dengan workaround yang berpotensi merusak integritas sistem.

## 17.8 Communication

Gunakan Bahasa Indonesia untuk penjelasan kepada user.

Untuk setiap fase, tampilkan:

- Tujuan.
- File yang akan dibuat atau diubah.
- Dependencies yang diperlukan.
- Langkah implementasi.
- Hasil testing.
- Kendala.
- Status penyelesaian.

Jelaskan keputusan teknis secara singkat dan jelas.

Jangan langsung menghasilkan terlalu banyak kode tanpa menjelaskan struktur dan tujuannya.

---

# 18. FIRST TASK — START PHASE 1

Setelah menerima dokumen ini, jangan langsung membuat seluruh aplikasi.

Mulai dengan:

**STEP 1 — PROJECT INSPECTION**

Lakukan pemeriksaan terhadap workspace yang sedang dibuka di Antigravity.

Identifikasi:

- Apakah repository sudah tersedia.
- Struktur folder.
- Frontend dan backend yang sudah ada.
- Dependencies.
- Konfigurasi environment.
- Status Git.
- File yang berpotensi perlu dipertahankan.

**STEP 2 — FOUNDATION PLANNING**

Buat rencana implementasi Phase 1.

Tampilkan:

1. Struktur folder final yang direkomendasikan.
2. Dependencies frontend.
3. Dependencies backend.
4. Konfigurasi PostgreSQL.
5. Konfigurasi Prisma.
6. Rencana database schema.
7. Rencana migration.
8. Implementasi tiga partial unique indexes.
9. Rencana seeding.

**STEP 3 — DATABASE DESIGN VALIDATION**

Sebelum menjalankan migration:

- Validasi schema Prisma.
- Pastikan seluruh operational patches tercakup.
- Pastikan foreign keys benar.
- Pastikan nullable fields sesuai keputusan.
- Pastikan tiga partial unique indexes tercantum dalam migration SQL.

**STEP 4 — IMPLEMENT PHASE 1**

Setelah perencanaan tervalidasi, implementasikan Phase 1 saja.

Jalankan seluruh verification dan testing.

**STEP 5 — PHASE 1 COMPLETION REPORT**

Berikan laporan:

- File yang dibuat.
- File yang diubah.
- Dependencies terpasang.
- Database models.
- Migration status.
- Index verification.
- Seed verification.
- Testing results.
- Known issues.
- Remaining tasks.

Setelah Phase 1 selesai, berhenti dan tunggu persetujuan user.

---

# 19. FINAL PROJECT PRINCIPLES

Prinsip yang tidak boleh dilanggar:

1. Satu aplikasi terintegrasi.
2. Satu backend.
3. Satu database PostgreSQL.
4. Official Website public dan responsive.
5. Admin Workspace private dan desktop-only.
6. Semua data berasal dari database.
7. SalesRecord menyimpan snapshot transaksi.
8. Catalog Price dan Actual Selling Price wajib dipisahkan.
9. Round Robin harus concurrency-safe.
10. Lead harus idempotent.
11. Background workers harus memiliki recovery mechanism.
12. WhatsApp menggunakan satu nomor resmi perusahaan.
13. Percakapan WhatsApp tetap berada di Hermes Shared Inbox.
14. Database Mustika 88 hanya menyimpan metadata percakapan.
15. Keamanan dan integritas data lebih penting daripada sekadar menyelesaikan fitur.
16. Pending business decisions tidak boleh diimplementasikan berdasarkan asumsi.
17. Setiap fase wajib diuji sebelum melanjutkan fase berikutnya.

**PROJECT STATUS: READY TO START PHASE 1**

**END OF MASTER PRD & TECHNICAL IMPLEMENTATION SPECIFICATION**
