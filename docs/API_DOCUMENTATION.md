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

*(Endpoint bisnis Auth, Vehicles, Media, Sales, Leads, Marketing, Dashboard, dan Settings akan ditambahkan dan didokumentasikan pada Phase 2.)*
