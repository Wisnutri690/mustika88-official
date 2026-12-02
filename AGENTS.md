# Workspace Rules — Mustika 88

Aturan wajib untuk seluruh pengerjaan di repository ini demi efisiensi token dan ketepatan scope:

- **Efisiensi Token & Scope:** Jangan membaca seluruh codebase atau file yang tidak relevan. Hanya baca file yang berkaitan langsung dengan task yang diminta.
- **Dilarang Membaca:** Jangan pernah membaca `package-lock.json`, `skills-lock.json`, folder `dist/`, `build/`, `.vercel/`, `node_modules/`, `prisma/migrations/`, `public/`, atau file media/gambar/log (`*.png`, `*.jpg`, `*.jpeg`, `*.webp`, `*.svg`, `*.mp4`, `*.log`, `*.map`).
- **Fokus Perubahan:** Untuk perubahan UI/frontend, cukup inspeksi komponen target dan file service/API terkait. Untuk perubahan backend, cukup inspeksi `prisma/schema.prisma`, route, controller, service, dan middleware terkait.
- **Jawaban Ringkas:** Langsung eksekusi perubahan tanpa menjelaskan ulang kode yang tidak diubah.
- **Verifikasi:** Jalankan `npm run build` hanya di folder yang mengalami perubahan (`frontend` atau `backend` saja), bukan keduanya jika tidak perlu.
