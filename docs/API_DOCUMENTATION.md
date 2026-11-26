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
