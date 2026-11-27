import 'dotenv/config';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app';
import { env } from '../src/config/env';
import { prisma } from '../src/config/prisma';
import { resolveStorageProvider, setTestStorageProvider } from '../src/services/storage';
import { MockStorageAdapter } from '../src/services/storage/mockStorage.provider';
import { enqueueStorageCleanupJobs } from '../src/services/storageCleanup.service';

// Minimal valid image header buffers untuk uji magic-byte validation
const JPEG_BUFFER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00,
]);
const PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48,
]);
const WEBP_BUFFER = Buffer.from('RIFF\x24\x00\x00\x00WEBPVP8 \x18\x00\x00\x00', 'binary');
const SPOOFED_BUFFER = Buffer.from('NOT_A_REAL_IMAGE_PAYLOAD_123456', 'utf8');

function extractCookieMap(setCookieHeader: string[] | string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!setCookieHeader) return cookies;
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  for (const raw of list) {
    const [pair] = raw.split(';');
    const eqIndex = pair.indexOf('=');
    if (eqIndex > 0) {
      cookies[pair.slice(0, eqIndex).trim()] = decodeURIComponent(pair.slice(eqIndex + 1).trim());
    }
  }
  return cookies;
}

describe('Phase 2B — Vehicle Management, Public Catalog, Media & StorageProvider', () => {
  const suffix = Date.now().toString();
  const adminEmail = `vehicle-test-admin-${suffix}@mustika88.test`;
  const adminPassword = 'VehicleTestPassword!2026';

  let adminId = '';
  let authCookie = '';
  let csrfCookie = '';
  let csrfToken = '';

  const mockStorage = new MockStorageAdapter('test');
  const createdVehicleIds: string[] = [];
  const createdCleanupPaths: string[] = [];

  beforeAll(async () => {
    setTestStorageProvider(mockStorage);

    const passwordHash = await bcrypt.hash(adminPassword, 10);
    const admin = await prisma.admin.create({
      data: {
        email: adminEmail,
        name: 'Vehicle Test Admin',
        passwordHash,
        role: 'ADMIN',
        isActive: true,
      },
    });
    adminId = admin.id;

    const loginRes = await request(app).post('/api/auth/login').send({
      email: adminEmail,
      password: adminPassword,
    });
    const cookies = extractCookieMap(loginRes.headers['set-cookie']);
    authCookie = `${env.AUTH_COOKIE_NAME}=${cookies[env.AUTH_COOKIE_NAME]}`;
    csrfCookie = `${env.CSRF_COOKIE_NAME}=${cookies[env.CSRF_COOKIE_NAME]}`;
    csrfToken = cookies[env.CSRF_COOKIE_NAME];
  });

  beforeEach(() => {
    mockStorage.reset();
  });

  afterAll(async () => {
    setTestStorageProvider(null);

    if (createdVehicleIds.length > 0) {
      await prisma.salesRecord.deleteMany({ where: { vehicleId: { in: createdVehicleIds } } });
      await prisma.vehicleMedia.deleteMany({ where: { vehicleId: { in: createdVehicleIds } } });
      await prisma.vehicle.deleteMany({ where: { id: { in: createdVehicleIds } } });
    }

    await prisma.storageCleanupJob.deleteMany({
      where: {
        OR: [
          { storagePath: { startsWith: 'vehicles/' } },
          ...(createdCleanupPaths.length > 0
            ? [{ storagePath: { in: createdCleanupPaths } }]
            : []),
        ],
      },
    });

    await prisma.auditLog.deleteMany({
      where: {
        OR: [{ actorId: adminId }, { entityId: { in: createdVehicleIds } }],
      },
    });
    await prisma.admin.deleteMany({ where: { id: adminId } });
    await prisma.$disconnect();
  });

  function adminAuthHeaders() {
    return {
      Cookie: [authCookie, csrfCookie],
      'X-CSRF-Token': csrfToken,
    };
  }

  it('verifies Vehicle.category column is TEXT, Vehicle_category_idx exists, and all 3 partial unique indexes remain intact', async () => {
    const columns = await prisma.$queryRaw<Array<{ data_type: string }>>`
      SELECT data_type
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'Vehicle'
        AND column_name = 'category'
    `;
    expect(columns[0]?.data_type).toBe('text');

    const indexes = await prisma.$queryRaw<Array<{ indexname: string }>>`
      SELECT indexname
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND indexname IN (
          'Vehicle_category_idx',
          'idx_unique_primary_image_per_vehicle',
          'idx_unique_active_sale_per_vehicle',
          'idx_unique_active_cleanup_per_path'
        )
    `;
    expect(indexes.map((i) => i.indexname).sort()).toEqual([
      'Vehicle_category_idx',
      'idx_unique_active_cleanup_per_path',
      'idx_unique_active_sale_per_vehicle',
      'idx_unique_primary_image_per_vehicle',
    ]);
  });

  it('enforces StorageProvider strict non-test guard and never falls back to MockStorageAdapter', () => {
    expect(() => new MockStorageAdapter('production')).toThrow();
    expect(() => new MockStorageAdapter('development')).toThrow();

    expect(() =>
      resolveStorageProvider('production', { bucket: 'vehicle-media' })
    ).toThrow(/not configured/i);
    expect(() =>
      resolveStorageProvider('development', { bucket: 'vehicle-media' })
    ).toThrow(/not configured/i);
  });

  it('enforces authentication and CSRF on /api/admin/vehicles endpoints', async () => {
    const unauth = await request(app).get('/api/admin/vehicles');
    expect(unauth.status).toBe(401);

    const missingCsrf = await request(app)
      .post('/api/admin/vehicles')
      .set('Cookie', authCookie)
      .send({ name: 'Test' });
    expect(missingCsrf.status).toBe(403);
  });

  it('creates, updates, logs price/status audits, and serializes catalogPrice as string', async () => {
    const invalidPriceRes = await request(app)
      .post('/api/admin/vehicles')
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({
        name: 'Invalid Price Unit',
        brand: 'Hino',
        model: 'Dutro',
        year: 2024,
        category: 'TRUK_ENGKEL',
        condition: 'NEW',
        catalogPrice: '150000000.50',
      });
    expect(invalidPriceRes.status).toBe(400);
    expect(invalidPriceRes.body.error.code).toBe('VALIDATION_ERROR');

    const createRes = await request(app)
      .post('/api/admin/vehicles')
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({
        name: `Mitsubishi Colt Diesel FE74 ${suffix}`,
        brand: 'Mitsubishi',
        model: 'Colt Diesel FE74',
        year: 2024,
        category: 'TRUK_BOX_CUSTOM',
        condition: 'NEW',
        catalogPrice: '425000000',
        status: 'DRAFT',
        isFeatured: true,
        specifications: { gvwKg: 8250, axle: '4x2' },
      });

    expect(createRes.status).toBe(201);
    const vehicle = createRes.body.data.vehicle;
    createdVehicleIds.push(vehicle.id);

    expect(typeof vehicle.catalogPrice).toBe('string');
    expect(vehicle.catalogPrice).toBe('425000000');
    expect(vehicle.category).toBe('TRUK_BOX_CUSTOM');
    expect(vehicle.status).toBe('DRAFT');

    // Update harga -> AuditLog VEHICLE_PRICE_UPDATED
    const updatePriceRes = await request(app)
      .put(`/api/admin/vehicles/${vehicle.id}`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({ catalogPrice: '430000000' });

    expect(updatePriceRes.status).toBe(200);
    expect(updatePriceRes.body.data.vehicle.catalogPrice).toBe('430000000');

    const priceAudit = await prisma.auditLog.findFirst({
      where: { entity: 'Vehicle', entityId: vehicle.id, action: 'VEHICLE_PRICE_UPDATED' },
    });
    expect(priceAudit).not.toBeNull();
    expect((priceAudit?.beforeData as Record<string, unknown>)?.catalogPrice).toBe('425000000');
    expect((priceAudit?.afterData as Record<string, unknown>)?.catalogPrice).toBe('430000000');

    // Penolakan perubahan langsung ke SOLD melalui PATCH /status
    const soldAttempt = await request(app)
      .patch(`/api/admin/vehicles/${vehicle.id}/status`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({ status: 'SOLD' });
    expect(soldAttempt.status).toBe(400);
    expect(soldAttempt.body.error.code).toBe('USE_SALES_CLOSING_WORKFLOW');

    // DRAFT tidak terlihat pada public catalog maupun public detail
    const draftPublicDetail = await request(app).get(`/api/public/vehicles/${vehicle.slug}`);
    expect(draftPublicDetail.status).toBe(404);

    // Transisi status ke AVAILABLE -> tercatat AuditLog & tampil di public
    const availRes = await request(app)
      .patch(`/api/admin/vehicles/${vehicle.id}/status`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({ status: 'AVAILABLE' });
    expect(availRes.status).toBe(200);
    expect(availRes.body.data.vehicle.status).toBe('AVAILABLE');

    const statusAudit = await prisma.auditLog.findFirst({
      where: { entity: 'Vehicle', entityId: vehicle.id, action: 'VEHICLE_STATUS_UPDATED' },
    });
    expect(statusAudit).not.toBeNull();
  });

  it('filters public catalog strictly to AVAILABLE & BOOKING non-archived vehicles and supports search/filter/sort', async () => {
    const createPayload = async (name: string, status: 'DRAFT' | 'AVAILABLE' | 'BOOKING', price: string) => {
      const res = await request(app)
        .post('/api/admin/vehicles')
        .set('Cookie', adminAuthHeaders().Cookie)
        .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
        .send({
          name,
          brand: 'Toyota',
          model: 'Innova',
          year: 2023,
          category: `BUS_MINI_${suffix}`,
          condition: 'USED',
          catalogPrice: price,
          status,
        });
      createdVehicleIds.push(res.body.data.vehicle.id);
      return res.body.data.vehicle;
    };

    const draftUnit = await createPayload(`PublicCheck Draft ${suffix}`, 'DRAFT', '210000000');
    const availCheap = await createPayload(`PublicCheck Avail ${suffix}`, 'AVAILABLE', '220000000');
    const bookingExpensive = await createPayload(`PublicCheck Booking ${suffix}`, 'BOOKING', '350000000');

    // Buat unit SOLD langsung di DB untuk uji visibilitas publik
    const soldUnit = await prisma.vehicle.create({
      data: {
        name: `PublicCheck Sold ${suffix}`,
        slug: `publiccheck-sold-${suffix}`,
        brand: 'Toyota',
        model: 'Innova',
        year: 2022,
        category: `BUS_MINI_${suffix}`,
        condition: 'USED',
        catalogPrice: '190000000',
        status: 'SOLD',
      },
    });
    createdVehicleIds.push(soldUnit.id);

    const listRes = await request(app).get(
      `/api/public/vehicles?category=BUS_MINI_${suffix}&sort=price_asc`
    );
    expect(listRes.status).toBe(200);
    const items = listRes.body.data.items;
    expect(items.map((v: { id: string }) => v.id)).toEqual([availCheap.id, bookingExpensive.id]);
    expect(typeof items[0].catalogPrice).toBe('string');

    // Detail publik: AVAILABLE & BOOKING = 200, DRAFT & SOLD = 404
    expect((await request(app).get(`/api/public/vehicles/${availCheap.slug}`)).status).toBe(200);
    expect((await request(app).get(`/api/public/vehicles/${bookingExpensive.id}`)).status).toBe(200);
    expect((await request(app).get(`/api/public/vehicles/${draftUnit.id}`)).status).toBe(404);
    expect((await request(app).get(`/api/public/vehicles/${soldUnit.id}`)).status).toBe(404);
  });

  it('manages images (magic bytes, rollback, reorder, atomic primary, delete auto-promote + cleanup queue) and external videos', async () => {
    const createRes = await request(app)
      .post('/api/admin/vehicles')
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({
        name: `Media Test Unit ${suffix}`,
        brand: 'Isuzu',
        model: 'Elf NMR',
        year: 2024,
        category: 'NIAGA_CUSTOM',
        condition: 'NEW',
        catalogPrice: '385000000',
        status: 'AVAILABLE',
      });
    const vehicleId = createRes.body.data.vehicle.id as string;
    createdVehicleIds.push(vehicleId);

    // 1. Tolak spoofed file content
    const spoofedRes = await request(app)
      .post(`/api/admin/vehicles/${vehicleId}/media/images`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .attach('images', SPOOFED_BUFFER, { filename: 'fake.jpg', contentType: 'image/jpeg' });
    expect(spoofedRes.status).toBe(400);
    expect(spoofedRes.body.error.code).toBe('INVALID_IMAGE_SIGNATURE');

    // 2. Uji upload failure rollback -> enqueue UPLOAD_ROLLBACK untuk file yg terlanjur terupload
    mockStorage.setFailOnUploadCall(2);
    const rollbackRes = await request(app)
      .post(`/api/admin/vehicles/${vehicleId}/media/images`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .attach('images', JPEG_BUFFER, { filename: 'one.jpg', contentType: 'image/jpeg' })
      .attach('images', PNG_BUFFER, { filename: 'two.png', contentType: 'image/png' });
    expect(rollbackRes.status).toBe(502);

    const dbMediaAfterFail = await prisma.vehicleMedia.count({ where: { vehicleId } });
    expect(dbMediaAfterFail).toBe(0);

    const rollbackJobs = await prisma.storageCleanupJob.findMany({
      where: { reason: 'UPLOAD_ROLLBACK', storagePath: { startsWith: `vehicles/${vehicleId}/` } },
    });
    expect(rollbackJobs.length).toBe(1);

    // 3. Upload 3 gambar valid (JPEG, PNG, WEBP)
    mockStorage.setFailOnUploadCall(null);
    const uploadRes = await request(app)
      .post(`/api/admin/vehicles/${vehicleId}/media/images`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .attach('images', JPEG_BUFFER, { filename: 'front.jpg', contentType: 'image/jpeg' })
      .attach('images', PNG_BUFFER, { filename: 'side.png', contentType: 'image/png' })
      .attach('images', WEBP_BUFFER, { filename: 'rear.webp', contentType: 'image/webp' });

    expect(uploadRes.status).toBe(201);
    const uploadedMedia = uploadRes.body.data.media;
    expect(uploadedMedia.length).toBe(3);
    expect(uploadedMedia[0].isPrimary).toBe(true);
    expect(uploadedMedia[1].isPrimary).toBe(false);
    expect(uploadedMedia[2].isPrimary).toBe(false);

    // 4. Tambah video eksternal (valid & invalid URL)
    const badVideoRes = await request(app)
      .post(`/api/admin/vehicles/${vehicleId}/media/videos`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({ url: 'javascript:alert(1)' });
    expect(badVideoRes.status).toBe(400);

    const videoRes = await request(app)
      .post(`/api/admin/vehicles/${vehicleId}/media/videos`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({ url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' });
    expect(videoRes.status).toBe(201);
    const videoMedia = videoRes.body.data.media;
    expect(videoMedia.type).toBe('VIDEO');
    expect(videoMedia.storagePath).toBeNull();
    expect(videoMedia.isPrimary).toBe(false);

    // Video tidak boleh dijadikan primary
    const videoPrimaryRes = await request(app)
      .patch(`/api/admin/vehicles/${vehicleId}/media/${videoMedia.id}/primary`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token']);
    expect(videoPrimaryRes.status).toBe(400);

    // 5. Reorder media (img3, img2, img1, video)
    const reorderIds = [
      uploadedMedia[2].id,
      uploadedMedia[1].id,
      uploadedMedia[0].id,
      videoMedia.id,
    ];
    const reorderRes = await request(app)
      .patch(`/api/admin/vehicles/${vehicleId}/media/reorder`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({ orderedMediaIds: reorderIds });
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.data.media[0].id).toBe(uploadedMedia[2].id);
    expect(reorderRes.body.data.media[0].sortOrder).toBe(0);

    // 6. Set primary ke uploadedMedia[1]
    const setPrimaryRes = await request(app)
      .patch(`/api/admin/vehicles/${vehicleId}/media/${uploadedMedia[1].id}/primary`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token']);
    expect(setPrimaryRes.status).toBe(200);
    expect(setPrimaryRes.body.data.media.isPrimary).toBe(true);

    // 7. Hapus primary image saat ini (uploadedMedia[1]) -> otomatis mempromosikan gambar sortOrder terkecil (uploadedMedia[2])
    const deletePrimaryRes = await request(app)
      .delete(`/api/admin/vehicles/${vehicleId}/media/${uploadedMedia[1].id}`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token']);

    expect(deletePrimaryRes.status).toBe(200);
    expect(deletePrimaryRes.body.data.promotedPrimaryMediaId).toBe(uploadedMedia[2].id);
    expect(deletePrimaryRes.body.data.enqueuedCleanupCount).toBe(1);

    // Controller TIDAK boleh menghapus storage langsung
    expect(mockStorage.deleteCalls.length).toBe(0);

    const mediaDeletedJob = await prisma.storageCleanupJob.findFirst({
      where: { storagePath: uploadedMedia[1].storagePath, reason: 'MEDIA_DELETED' },
    });
    expect(mediaDeletedJob).not.toBeNull();

    // Update video URL
    const patchVideoRes = await request(app)
      .patch(`/api/admin/vehicles/${vehicleId}/media/${videoMedia.id}`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({ url: 'https://youtu.be/updated123' });
    expect(patchVideoRes.status).toBe(200);
    expect(patchVideoRes.body.data.media.url).toBe('https://youtu.be/updated123');
  });

  it('hard-deletes vehicle without SalesRecord and enqueues all media storagePaths idempotently', async () => {
    const createRes = await request(app)
      .post('/api/admin/vehicles')
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({
        name: `HardDelete Unit ${suffix}`,
        brand: 'Suzuki',
        model: 'Carry',
        year: 2024,
        category: 'PICKUP',
        condition: 'NEW',
        catalogPrice: '175000000',
        status: 'DRAFT',
      });
    const vehicleId = createRes.body.data.vehicle.id as string;

    const uploadRes = await request(app)
      .post(`/api/admin/vehicles/${vehicleId}/media/images`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .attach('images', JPEG_BUFFER, { filename: 'carry.jpg', contentType: 'image/jpeg' });
    const storagePath = uploadRes.body.data.media[0].storagePath as string;
    createdCleanupPaths.push(storagePath);

    // Simulasi jika path sudah punya job aktif terlebih dahulu -> hapus kendaraan tetap harus aman (ON CONFLICT DO NOTHING)
    await enqueueStorageCleanupJobs(prisma, [storagePath], 'ORPHAN_RECONCILIATION');

    // Buat LeadNotification yang terikat ke vehicleId -> harus dilepas (vehicleId = null) saat vehicle dihapus
    const lead = await prisma.leadNotification.create({
      data: {
        leadCode: `LD-VDEL-${suffix}`,
        idempotencyKey: `idem-vdel-${suffix}`,
        customerPhone: '-',
        vehicleId,
        vehicleNameSnapshot: `HardDelete Unit ${suffix}`,
        assignmentType: 'AUTO_ROUND_ROBIN',
        leadSource: 'WEBSITE_DETAIL',
      },
    });

    const deleteRes = await request(app)
      .delete(`/api/admin/vehicles/${vehicleId}`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token']);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.action).toBe('DELETED');

    const exists = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    expect(exists).toBeNull();

    const mediaRemaining = await prisma.vehicleMedia.count({ where: { vehicleId } });
    expect(mediaRemaining).toBe(0);

    const leadAfter = await prisma.leadNotification.findUnique({ where: { id: lead.id } });
    expect(leadAfter?.vehicleId).toBeNull();
    expect(leadAfter?.vehicleNameSnapshot).toBe(`HardDelete Unit ${suffix}`);

    await prisma.leadNotification.deleteMany({ where: { id: lead.id } });
  });

  it('soft-deletes (isArchived=true) vehicle with SalesRecord and blocks status changes on SOLD/archived vehicles', async () => {
    const vehicle = await prisma.vehicle.create({
      data: {
        name: `Sold Archive Unit ${suffix}`,
        slug: `sold-archive-unit-${suffix}`,
        brand: 'Mitsubishi',
        model: 'Pajero Sport',
        year: 2024,
        category: 'SUV',
        condition: 'USED',
        catalogPrice: '550000000',
        status: 'SOLD',
      },
    });
    createdVehicleIds.push(vehicle.id);

    await prisma.salesRecord.create({
      data: {
        vehicleId: vehicle.id,
        vehicleNameSnapshot: vehicle.name,
        vehicleBrandSnapshot: vehicle.brand,
        vehicleModelSnapshot: vehicle.model,
        vehicleYearSnapshot: vehicle.year,
        marketingNameSnapshot: 'Sales Test',
        catalogPriceSnapshot: '550000000',
        actualSellingPrice: '540000000',
        negotiationDiff: '10000000',
        status: 'COMPLETED',
      },
    });

    // Status kendaraan SOLD tidak boleh diubah kembali
    const changeSoldStatus = await request(app)
      .patch(`/api/admin/vehicles/${vehicle.id}/status`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({ status: 'AVAILABLE' });
    expect(changeSoldStatus.status).toBe(409);
    expect(changeSoldStatus.body.error.code).toBe('VEHICLE_ALREADY_SOLD');

    // Delete pada kendaraan bertransaksi -> soft delete isArchived = true
    const deleteRes = await request(app)
      .delete(`/api/admin/vehicles/${vehicle.id}`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token']);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.action).toBe('ARCHIVED');

    const archived = await prisma.vehicle.findUnique({ where: { id: vehicle.id } });
    expect(archived?.isArchived).toBe(true);

    // Edit pada unit archived ditolak
    const editArchived = await request(app)
      .put(`/api/admin/vehicles/${vehicle.id}`)
      .set('Cookie', adminAuthHeaders().Cookie)
      .set('X-CSRF-Token', adminAuthHeaders()['X-CSRF-Token'])
      .send({ name: 'Should Fail' });
    expect(editArchived.status).toBe(409);
    expect(editArchived.body.error.code).toBe('VEHICLE_ARCHIVED');
  });
});
