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
