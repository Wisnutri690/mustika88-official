# Mustika 88 — Official Website & Marketing Center

Platform web terpadu untuk **Showroom Mustika 88** (showroom jual beli truk niaga & armada komersial di Cileungsi, Bogor). Proyek ini menggabungkan **Official Website (Katalog Publik)** dengan sistem internal **Marketing Center & Admin Dashboard** dalam satu arsitektur monorepo (`frontend/` & `backend/`).

---

## Fitur Utama

### 1. Official Website (Katalog Publik)
- **Editorial Grotesk & Swiss Grid UI:** Tampilan bersih dan modern dengan *Kinetic Scale Typography* (`Archivo` 800/900 untuk highlight utama, `Plus Jakarta Sans` untuk teks, dan `JetBrains Mono` untuk harga/spesifikasi angka).
- **Katalog & Detail Unit Truk:** Pencarian dan filter unit berdasarkan merek, model, tahun, dan tipe karoseri, lengkap dengan galeri foto unit asli.
- **Smart WhatsApp Routing:** Tombol langsung ke WhatsApp Admin Showroom di header, serta modal *Hubungi Cepat / Pilih Marketing* di setiap kartu dan halaman detail unit.
- **Mobile-First & Scroll Animations:** Responsif penuh di perangkat mobile (`375px+`) dengan animasi *reveal-on-scroll* dua arah.

### 2. Marketing Center & Admin Dashboard (`/admin`)
- **Manajemen Inventaris Truk & 15-Point Photo Database:** Pengelolaan data unit (Mitsubishi Fuso, Hino, Isuzu, UD Trucks, Mercedes-Benz) beserta 15 slot dokumentasi foto standar showroom (eksterior, interior, mesin, ban, sasis, karoseri).
- **Manajemen Marketing, Leads & Penjualan:** Pengelolaan tim marketing, pelacakan leads WhatsApp, dan rekap status unit terjual.
- **Content Workflow & AI Guardrails:** Dukungan pembuatan draf konten promosi dengan aturan integritas data ketat (AI dilarang mengubah harga, mengarang spesifikasi, atau mengakses database/publishing secara langsung).
- **Autentikasi & Keamanan:** Login berbasis JWT dengan *Role-Based Access Control* (Admin & Marketing), proteksi *rate limiting* (`express-rate-limit`), dan dukungan `trust proxy` untuk reverse proxy/ngrok.

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, Lucide React, `@fontsource/archivo` |
| **Backend** | Node.js, Express.js, TypeScript, Prisma ORM, JWT, `express-rate-limit` |
| **Database & Storage** | PostgreSQL (Supabase), Supabase Storage |
| **Queue & Workers** | Redis, BullMQ |
| **Deployment** | Vercel (Frontend), Supabase (Database & Storage), Railway / Render (Backend API) |

---

## Struktur Proyek

```text
mustika88-marketing-center/
├── backend/
│   ├── prisma/          # Schema & migrasi PostgreSQL
│   ├── src/
│   │   ├── config/      # Konfigurasi environment & database
│   │   ├── controllers/ # Handler request API
│   │   ├── middlewares/ # Auth JWT, RBAC, error handling
│   │   ├── routes/      # Definisi endpoint REST API
│   │   ├── services/    # Logika bisnis
│   │   ├── validators/  # Validasi payload request
│   │   ├── workers/     # Background jobs
│   │   ├── app.ts       # Konfigurasi Express & trust proxy
│   │   └── server.ts    # Entry point server
│   └── tests/           # Integration & unit tests
├── frontend/
│   ├── public/          # Aset statis & foto latar showroom
│   └── src/             # Halaman publik, admin dashboard, komponen UI
└── docs/                # Dokumentasi implementasi & log perubahan
```

---

## Menjalankan Proyek Secara Lokal

### 1. Prasyarat
- Node.js (v18+)
- PostgreSQL (lokal atau Supabase)

### 2. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Konfigurasi Environment
Salin `.env.example` menjadi `.env` di folder `backend/` (dan `frontend/` jika ada), lalu sesuaikan kredensialnya:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/mustika88"
JWT_SECRET="ganti-dengan-random-hex-64-byte"
TRUST_PROXY=true
PORT=5000
```

### 4. Migrasi Database
```bash
npx --prefix backend prisma migrate deploy
```

### 5. Jalankan Server Development
Buka 2 terminal terpisah:
```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm --prefix backend run dev

# Terminal 2 — Frontend Vite (http://localhost:5173)
npm --prefix frontend run dev
```

---

## Validasi & Testing

```bash
# Typecheck
npm --prefix backend run typecheck
npm --prefix frontend run typecheck

# Build Frontend
npm --prefix frontend run build

# Backend Tests (membutuhkan PostgreSQL aktif)
npm --prefix backend test
```

---

## Author

Dikembangkan oleh **Wisnu TriAndika** untuk **Showroom Mustika 88**.
