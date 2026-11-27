# Mustika 88 — Integrated Showroom Web Application

Platform digital terintegrasi untuk manajemen operasional showroom kendaraan Mustika 88 dan website publik resmi perusahaan (single backend, single PostgreSQL database).

Dokumen spesifikasi utama berada pada [prd-mustika88.md](prd-mustika88.md).

## Arsitektur Utama

- **Frontend (`frontend/`)**: React + TypeScript + Vite + Tailwind CSS + React Router + Axios + Lucide React
- **Backend (`backend/`)**: Node.js + Express + TypeScript + Prisma ORM + PostgreSQL 18
- **Dokumentasi (`docs/`)**: Technical Design, Database Design, API Documentation, dan Implementation Log

## Prasyarat Environment

- Node.js (terverifikasi pada `v26.13.1`)
- npm (`11.x`) — pada Windows PowerShell dengan ExecutionPolicy terbatas, gunakan `npm.cmd` / `npx.cmd`
- PostgreSQL 18 aktif pada `localhost:5432` dengan database `mustika88_db` dan user `mustika88_dev`

## Setup Lokal (Phase 1 — Foundation)

### 1. Konfigurasi Backend

```bash
cd backend
cp .env.example .env
# Isi password PostgreSQL untuk user mustika88_dev serta ADMIN_SEED_EMAIL dan ADMIN_SEED_PASSWORD pada backend/.env
npm.cmd install
npx.cmd prisma generate
npx.cmd prisma migrate dev
npx.cmd prisma db seed
npm.cmd run dev
```

Backend berjalan secara default di `http://localhost:5000` dengan endpoint verifikasi `GET /api/health`.

### 2. Konfigurasi Frontend

```bash
cd frontend
cp .env.example .env
npm.cmd install
npm.cmd run dev
```

Frontend berjalan secara default di `http://localhost:5173`.

## Verifikasi & Testing

Di direktori `backend/`:

```bash
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
```

Di direktori `frontend/`:

```bash
npm.cmd run typecheck
npm.cmd run build
```
