import 'dotenv/config';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app, { createApp } from '../src/app';
import { env } from '../src/config/env';
import { prisma } from '../src/config/prisma';
import { createPublicLeadRateLimiter } from '../src/middlewares/rateLimit.middleware';
import { getWibDateKey, getWibDateParts } from '../src/utils/dateWib';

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

describe('Phase 2D — Marketing Management, Settings, Round Robin, DailySequence, Idempotency & Notifications', () => {
  const suffix = Date.now().toString();
  const adminEmail = `mkt-test-admin-${suffix}@mustika88.test`;
  const adminPassword = 'MarketingTestPass!2026';

  let adminId = '';
  let authCookie = '';
  let csrfCookie = '';
  let csrfToken = '';

  let originalSettings: {
    companyName: string;
    companyDescription: string;
    companyLogoUrl: string | null;
    officialWhatsappNumber: string;
    showroomAddress: string;
    googleMapsUrl: string | null;
    googleMapsEmbedUrl: string | null;
    operatingHours: unknown;
    contactPhone: string | null;
    contactEmail: string | null;
    websiteConfig: unknown;
  } | null = null;
  let originalRoundRobinLastId: string | null = null;
  let originalDailySeq: { dateKey: string; lastSeq: number } | null = null;
  const preExistingActiveMarketingIds: string[] = [];

  const createdMarketingIds: string[] = [];
  const createdVehicleIds: string[] = [];
  const createdSalesIds: string[] = [];
  const createdLeadIds: string[] = [];
  const createdIdempotencyKeys: string[] = [];

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    const admin = await prisma.admin.create({
      data: {
        email: adminEmail,
        name: 'Marketing Test Admin',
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

    originalSettings = await prisma.websiteSetting.findUnique({ where: { id: 1 } });
    const rr = await prisma.roundRobinState.findUnique({ where: { id: 1 } });
    originalRoundRobinLastId = rr?.lastMarketingId ?? null;

    const todayKey = getWibDateKey();
    const seq = await prisma.dailySequence.findUnique({ where: { dateKey: todayKey } });
    if (seq) {
      originalDailySeq = { dateKey: seq.dateKey, lastSeq: seq.lastSeq };
    }

    const preExisting = await prisma.marketing.findMany({
      where: { isActive: true, status: 'ACTIVE' },
      select: { id: true },
    });
    for (const m of preExisting) {
      preExistingActiveMarketingIds.push(m.id);
    }
    if (preExistingActiveMarketingIds.length > 0) {
      await prisma.marketing.updateMany({
        where: { id: { in: preExistingActiveMarketingIds } },
        data: { isActive: false },
      });
    }
  });

  afterAll(async () => {
    if (createdIdempotencyKeys.length > 0) {
      await prisma.leadNotification.deleteMany({
        where: { idempotencyKey: { in: createdIdempotencyKeys } },
      });
    }
    if (createdLeadIds.length > 0) {
      await prisma.leadNotification.deleteMany({
        where: { id: { in: createdLeadIds } },
      });
    }
    if (createdSalesIds.length > 0) {
      await prisma.salesRecord.deleteMany({ where: { id: { in: createdSalesIds } } });
    }
    if (createdVehicleIds.length > 0) {
      await prisma.salesRecord.deleteMany({ where: { vehicleId: { in: createdVehicleIds } } });
      await prisma.vehicle.deleteMany({ where: { id: { in: createdVehicleIds } } });
    }

    await prisma.roundRobinState.upsert({
      where: { id: 1 },
      update: { lastMarketingId: originalRoundRobinLastId },
      create: { id: 1, lastMarketingId: originalRoundRobinLastId },
    });

    if (createdMarketingIds.length > 0) {
      await prisma.marketing.deleteMany({ where: { id: { in: createdMarketingIds } } });
    }

    if (preExistingActiveMarketingIds.length > 0) {
      await prisma.marketing.updateMany({
        where: { id: { in: preExistingActiveMarketingIds } },
        data: { isActive: true },
      });
    }

    if (originalSettings) {
      await prisma.websiteSetting.update({
        where: { id: 1 },
        data: {
          companyName: originalSettings.companyName,
          companyDescription: originalSettings.companyDescription,
          companyLogoUrl: originalSettings.companyLogoUrl,
          officialWhatsappNumber: originalSettings.officialWhatsappNumber,
          showroomAddress: originalSettings.showroomAddress,
          googleMapsUrl: originalSettings.googleMapsUrl,
          googleMapsEmbedUrl: originalSettings.googleMapsEmbedUrl,
          operatingHours: originalSettings.operatingHours as object,
          contactPhone: originalSettings.contactPhone,
          contactEmail: originalSettings.contactEmail,
          websiteConfig: originalSettings.websiteConfig as object,
        },
      });
    }

    const todayKey = getWibDateKey();
    if (originalDailySeq) {
      await prisma.dailySequence.upsert({
        where: { dateKey: originalDailySeq.dateKey },
        update: { lastSeq: originalDailySeq.lastSeq },
        create: { dateKey: originalDailySeq.dateKey, lastSeq: originalDailySeq.lastSeq },
      });
    } else {
      await prisma.dailySequence.deleteMany({ where: { dateKey: todayKey } });
    }

    await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { actorId: adminId },
          { entityId: { in: [...createdMarketingIds, ...createdVehicleIds, ...createdSalesIds] } },
        ],
      },
    });
    await prisma.admin.deleteMany({ where: { id: adminId } });
    await prisma.$disconnect();
  });

  // 1. Auth, CSRF, Schema & Privacy
  it('verifies LeadNotification.isRead schema/index and enforces auth & CSRF on Marketing, Settings, and Notification admin routes', async () => {
    const col = await prisma.$queryRaw<Array<{ data_type: string }>>`
      SELECT data_type FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'LeadNotification' AND column_name = 'isRead'
    `;
    expect(col[0]?.data_type).toBe('boolean');

    const idx = await prisma.$queryRaw<Array<{ indexname: string }>>`
      SELECT indexname FROM pg_indexes
      WHERE schemaname = 'public'
        AND indexname IN (
          'LeadNotification_isRead_idx',
          'idx_unique_primary_image_per_vehicle',
          'idx_unique_active_sale_per_vehicle',
          'idx_unique_active_cleanup_per_path'
        )
    `;
    expect(idx.length).toBe(4);

    expect((await request(app).get('/api/admin/marketings')).status).toBe(401);
    expect((await request(app).get('/api/admin/settings')).status).toBe(401);
    expect((await request(app).get('/api/admin/notifications')).status).toBe(401);

    const noCsrfPost = await request(app)
      .post('/api/admin/marketings')
      .set('Cookie', authCookie)
      .send({ name: 'No CSRF' });
    expect(noCsrfPost.status).toBe(403);

    const noCsrfSettings = await request(app)
      .put('/api/admin/settings')
      .set('Cookie', authCookie)
      .send({ companyName: 'No CSRF' });
    expect(noCsrfSettings.status).toBe(403);
  });

  // 2. Marketing CRUD, Status & Performance Stats + Public Marketing Privacy
  it('manages Marketing CRUD, status transitions, performance aggregation, and hides phone from public endpoint', async () => {
    const createMkt = async (
      name: string,
      phone: string,
      status: 'ACTIVE' | 'OFFLINE' | 'ON_LEAVE',
      isActive: boolean,
      sortOrder: number
    ) => {
      const res = await request(app)
        .post('/api/admin/marketings')
        .set('Cookie', [authCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({ name, phone, status, isActive, sortOrder, bio: `Bio ${name}` });
      expect(res.status).toBe(201);
      createdMarketingIds.push(res.body.data.marketing.id);
      return res.body.data.marketing;
    };

    const m1 = await createMkt(`Alpha ${suffix}`, '08111110001', 'ACTIVE', true, 1);
    const m2 = await createMkt(`Beta ${suffix}`, '08111110002', 'OFFLINE', true, 2);
    await createMkt(`Gamma ${suffix}`, '08111110003', 'ON_LEAVE', true, 3);
    await createMkt(`Delta Inactive ${suffix}`, '08111110004', 'ACTIVE', false, 4);

    // Update profile & status
    const putRes = await request(app)
      .put(`/api/admin/marketings/${m1.id}`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({ name: `Alpha Updated ${suffix}` });
    expect(putRes.status).toBe(200);

    const patchStatusRes = await request(app)
      .patch(`/api/admin/marketings/${m2.id}/status`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({ status: 'ACTIVE' });
    expect(patchStatusRes.status).toBe(200);
    expect(patchStatusRes.body.data.marketing.status).toBe('ACTIVE');

    // Public list hanya menampilkan ACTIVE & isActive=true, dan TANPA field phone!
    const publicRes = await request(app).get('/api/public/marketings');
    expect(publicRes.status).toBe(200);
    const publicItems = publicRes.body.data.items;
    expect(publicItems.length).toBe(2);
    expect(publicItems.map((m: { id: string }) => m.id)).toEqual([m1.id, m2.id]);
    for (const item of publicItems) {
      expect(item.phone).toBeUndefined();
    }

    // Tambahkan 1 penjualan COMPLETED untuk m1 & cek performa pada GET /api/admin/marketings
    const v = await prisma.vehicle.create({
      data: {
        name: `MktPerf Vehicle ${suffix}`,
        slug: `mkt-perf-${suffix}`,
        brand: 'Honda',
        model: 'Brio',
        year: 2024,
        category: 'Mobil Keluarga',
        condition: 'NEW',
        catalogPrice: '200000000',
        status: 'SOLD',
      },
    });
    createdVehicleIds.push(v.id);

    const sale = await prisma.salesRecord.create({
      data: {
        vehicleId: v.id,
        marketingId: m1.id,
        vehicleNameSnapshot: v.name,
        vehicleBrandSnapshot: v.brand,
        vehicleModelSnapshot: v.model,
        vehicleYearSnapshot: v.year,
        marketingNameSnapshot: `Alpha Updated ${suffix}`,
        catalogPriceSnapshot: '200000000',
        actualSellingPrice: '195000000',
        negotiationDiff: '5000000',
        status: 'COMPLETED',
      },
    });
    createdSalesIds.push(sale.id);

    const adminListRes = await request(app)
      .get('/api/admin/marketings')
      .set('Cookie', authCookie);
    expect(adminListRes.status).toBe(200);
    const foundM1 = adminListRes.body.data.items.find(
      (i: { id: string }) => i.id === m1.id
    );
    expect(foundM1.performance.unitsSold).toBe(1);
    expect(foundM1.performance.totalActualRevenue).toBe('195000000');
    expect(typeof foundM1.performance.totalActualRevenue).toBe('string');

    // Kembalikan m2 ke OFFLINE sebelum skenario berikutnya
    await prisma.marketing.update({ where: { id: m2.id }, data: { status: 'OFFLINE' } });
  });

  // 3. Website Settings Admin & Public
  it('updates WebsiteSetting singleton (id=1), logs AuditLog, and reflects immediately on GET /api/public/settings', async () => {
    const updateRes = await request(app)
      .put('/api/admin/settings')
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({
        companyName: `Mustika 88 Official ${suffix}`,
        officialWhatsappNumber: '6281299998888',
        showroomAddress: 'Jl. Raya Showroom No. 88, Jakarta',
        websiteConfig: {
          socialLinks: {
            instagram: 'https://instagram.com/mustika88',
          },
        },
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.settings.officialWhatsappNumber).toBe('6281299998888');

    const audit = await prisma.auditLog.findFirst({
      where: { actorId: adminId, entity: 'WebsiteSetting', action: 'SETTINGS_UPDATED' },
    });
    expect(audit).not.toBeNull();

    const publicSettings = await request(app).get('/api/public/settings');
    expect(publicSettings.status).toBe(200);
    expect(publicSettings.body.data.settings.companyName).toBe(`Mustika 88 Official ${suffix}`);
    expect(publicSettings.body.data.settings.officialWhatsappNumber).toBe('6281299998888');
  });

  // 4. Public Lead Validation & NO_ACTIVE_MARKETING (409 Conflict)
  it('returns 409 NO_ACTIVE_MARKETING with officialWhatsappNumber when no marketing is ACTIVE without writing LeadNotification/HermesOutbox/RoundRobinState', async () => {
    // Nonaktifkan semua marketing uji sementara
    await prisma.marketing.updateMany({
      where: { id: { in: createdMarketingIds } },
      data: { status: 'OFFLINE' },
    });
    await prisma.roundRobinState.upsert({
      where: { id: 1 },
      update: { lastMarketingId: null },
      create: { id: 1, lastMarketingId: null },
    });

    const missingKeyRes = await request(app).post('/api/public/leads/whatsapp').send({
      customerPhone: '081234567890',
      assignmentType: 'AUTO_ROUND_ROBIN',
      leadSource: 'WEBSITE_CATALOG',
    });
    expect(missingKeyRes.status).toBe(400);
    expect(missingKeyRes.body.error.code).toBe('IDEMPOTENCY_KEY_REQUIRED');

    const noActiveKey = `idem-no-active-${suffix}`;
    const res = await request(app)
      .post('/api/public/leads/whatsapp')
      .set('Idempotency-Key', noActiveKey)
      .send({
        customerPhone: '081234567890',
        assignmentType: 'AUTO_ROUND_ROBIN',
        leadSource: 'WEBSITE_CATALOG',
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NO_ACTIVE_MARKETING');
    expect(res.body.error.details.officialWhatsappNumber).toBe('6281299998888');

    const createdLead = await prisma.leadNotification.findUnique({
      where: { idempotencyKey: noActiveKey },
    });
    expect(createdLead).toBeNull();

    const rrAfter = await prisma.roundRobinState.findUnique({ where: { id: 1 } });
    expect(rrAfter?.lastMarketingId).toBeNull();
  });

  // 5. Sequential Round Robin Concurrency, Vehicle/Manual Validation & DailySequence (>9999)
  it('distributes concurrent Round Robin requests sequentially without race condition, enforces manual/vehicle checks, and formats DailySequence >= 10000 in WIB', async () => {
    // Siapkan 3 marketing ACTIVE (sortOrder 10, 20, 30) dan biarkan sisanya OFFLINE/ON_LEAVE/inactive
    await prisma.marketing.updateMany({
      where: { id: { in: createdMarketingIds } },
      data: { isActive: false },
    });

    const rrM1 = await prisma.marketing.create({
      data: { name: `RR-1 ${suffix}`, phone: '08990001', status: 'ACTIVE', isActive: true, sortOrder: 10 },
    });
    const rrM2 = await prisma.marketing.create({
      data: { name: `RR-2 ${suffix}`, phone: '+62 899-0002', status: 'ACTIVE', isActive: true, sortOrder: 20 },
    });
    const rrM3 = await prisma.marketing.create({
      data: { name: `RR-3 ${suffix}`, phone: '0899-0003', status: 'ACTIVE', isActive: true, sortOrder: 30 },
    });
    const rrOffline = await prisma.marketing.create({
      data: { name: `RR-Off ${suffix}`, phone: '08990004', status: 'OFFLINE', isActive: true, sortOrder: 5 },
    });
    createdMarketingIds.push(rrM1.id, rrM2.id, rrM3.id, rrOffline.id);

    const expectedRedirectPrefix = new Map<string, string>([
      [rrM1.id, 'https://wa.me/628990001?text='],
      [rrM2.id, 'https://wa.me/628990002?text='],
      [rrM3.id, 'https://wa.me/628990003?text='],
    ]);

    await prisma.roundRobinState.update({ where: { id: 1 }, data: { lastMarketingId: null } });

    const availVehicle = await prisma.vehicle.create({
      data: {
        name: `Avanza RR ${suffix}`,
        slug: `avanza-rr-${suffix}`,
        brand: 'Toyota',
        model: 'Avanza',
        year: 2024,
        category: 'MPV',
        condition: 'USED',
        catalogPrice: '215000000',
        status: 'AVAILABLE',
      },
    });
    const draftVehicle = await prisma.vehicle.create({
      data: {
        name: `Draft RR ${suffix}`,
        slug: `draft-rr-${suffix}`,
        brand: 'Toyota',
        model: 'Avanza',
        year: 2024,
        category: 'MPV',
        condition: 'USED',
        catalogPrice: '215000000',
        status: 'DRAFT',
      },
    });
    createdVehicleIds.push(availVehicle.id, draftVehicle.id);

    // Tolak customerPhone tidak valid jika dikirim, vehicle DRAFT, dan manual marketing OFFLINE
    const invalidPhoneRes = await request(app)
      .post('/api/public/leads/whatsapp')
      .set('Idempotency-Key', `idem-bad-phone-${suffix}`)
      .send({
        customerPhone: '12',
        vehicleId: availVehicle.id,
        assignmentType: 'AUTO_ROUND_ROBIN',
        leadSource: 'WEBSITE_DETAIL',
      });
    expect(invalidPhoneRes.status).toBe(400);

    const draftLeadRes = await request(app)
      .post('/api/public/leads/whatsapp')
      .set('Idempotency-Key', `idem-draft-${suffix}`)
      .send({
        vehicleId: draftVehicle.id,
        assignmentType: 'AUTO_ROUND_ROBIN',
        leadSource: 'WEBSITE_DETAIL',
      });
    expect(draftLeadRes.status).toBe(409);
    expect(draftLeadRes.body.error.code).toBe('VEHICLE_NOT_AVAILABLE');

    const manualOfflineRes = await request(app)
      .post('/api/public/leads/whatsapp')
      .set('Idempotency-Key', `idem-offline-mkt-${suffix}`)
      .send({
        vehicleId: availVehicle.id,
        assignmentType: 'MANUAL',
        marketingId: rrOffline.id,
        leadSource: 'WEBSITE_DETAIL',
      });
    expect(manualOfflineRes.status).toBe(409);
    expect(manualOfflineRes.body.error.code).toBe('MARKETING_NOT_ELIGIBLE');

    // Pastikan DailySequence hari ini aman di atas lead yang sudah ada sebelum 6 concurrent requests TANPA customerPhone
    const todayKey = getWibDateKey();
    const existingTodayLeads = await prisma.leadNotification.findMany({
      where: { leadCode: { startsWith: `LD-${todayKey}-` } },
      select: { leadCode: true },
    });
    let maxExistingSeq = originalDailySeq?.lastSeq ?? 0;
    for (const row of existingTodayLeads) {
      const parsedSeq = Number.parseInt(row.leadCode.slice(`LD-${todayKey}-`.length), 10);
      if (Number.isFinite(parsedSeq) && parsedSeq > maxExistingSeq) {
        maxExistingSeq = parsedSeq;
      }
    }
    await prisma.dailySequence.upsert({
      where: { dateKey: todayKey },
      update: { lastSeq: maxExistingSeq },
      create: { dateKey: todayKey, lastSeq: maxExistingSeq },
    });

    const concurrentKeys = Array.from({ length: 6 }, (_, i) => `idem-rr-${suffix}-${i}`);
    createdIdempotencyKeys.push(...concurrentKeys);

    const responses = await Promise.all(
      concurrentKeys.map((key) =>
        request(app)
          .post('/api/public/leads/whatsapp')
          .set('Idempotency-Key', key)
          .send({
            vehicleId: availVehicle.id,
            assignmentType: 'AUTO_ROUND_ROBIN',
            leadSource: 'WEBSITE_DETAIL',
          })
      )
    );

    expect(responses.every((r) => r.status === 201)).toBe(true);

    const counts = new Map<string, number>();
    const leadCodes = new Set<string>();

    for (const r of responses) {
      const lead = r.body.data.lead;
      createdLeadIds.push(lead.id);
      leadCodes.add(lead.leadCode);

      // Pastikan phone marketing TIDAK pernah bocor & redirect URL mengarah langsung ke nomor WA marketing terkait + [Ref: ...]
      expect(lead.assignedMarketing.phone).toBeUndefined();
      expect(lead.assignedMarketing.id).not.toBe(rrOffline.id);
      const expectedPrefix = expectedRedirectPrefix.get(lead.assignedMarketing.id);
      expect(expectedPrefix).toBeDefined();
      expect(lead.whatsappRedirectUrl).toContain(expectedPrefix!);
      const decodedWaText = decodeURIComponent(lead.whatsappRedirectUrl);
      expect(decodedWaText).toContain(availVehicle.name);
      expect(decodedWaText).toContain('(2024)');
      expect(decodedWaText).toContain('Rp 215.000.000');
      expect(decodedWaText).toContain(`[Ref: ${lead.leadCode}]`);
      expect(lead.vehicleCatalogPrice).toBe('215000000');

      const dbLead = await prisma.leadNotification.findUnique({ where: { id: lead.id } });
      expect(dbLead?.customerPhone).toBe('-');

      const prev = counts.get(lead.assignedMarketing.id) ?? 0;
      counts.set(lead.assignedMarketing.id, prev + 1);

      // Pastikan HermesOutbox terbuat pada transaksi yang sama
      const outbox = await prisma.hermesOutbox.findFirst({
        where: { leadNotificationId: lead.id },
      });
      expect(outbox).not.toBeNull();
      expect(outbox?.status).toBe('PENDING');
      expect(outbox?.leadCode).toBe(lead.leadCode);
    }

    // 6 request paralel -> masing-masing rrM1, rrM2, rrM3 mendapat tepat 2 lead & 6 leadCode unik!
    expect(leadCodes.size).toBe(6);
    expect(counts.get(rrM1.id)).toBe(2);
    expect(counts.get(rrM2.id)).toBe(2);
    expect(counts.get(rrM3.id)).toBe(2);

    // Uji manual selection valid tanpa customerPhone -> langsung redirect ke nomor WA rrM2 yang dinormalisasi
    const manualKey = `idem-manual-ok-${suffix}`;
    createdIdempotencyKeys.push(manualKey);
    const manualRes = await request(app)
      .post('/api/public/leads/whatsapp')
      .set('Idempotency-Key', manualKey)
      .send({
        customerPhone: '',
        assignmentType: 'MANUAL_SELECTION',
        marketingId: rrM2.id,
        leadSource: 'FLOATING_WA',
      });
    expect(manualRes.status).toBe(201);
    expect(manualRes.body.data.lead.assignedMarketing.id).toBe(rrM2.id);
    expect(manualRes.body.data.lead.assignedMarketing.phone).toBeUndefined();
    expect(manualRes.body.data.lead.whatsappRedirectUrl).toContain('https://wa.me/628990002?text=');
    createdLeadIds.push(manualRes.body.data.lead.id);

    // Uji fallback ke officialWhatsappNumber jika marketing aktif belum memiliki nomor phone
    const rrNoPhone = await prisma.marketing.create({
      data: { name: `RR-NoPhone ${suffix}`, phone: null, status: 'ACTIVE', isActive: true, sortOrder: 40 },
    });
    createdMarketingIds.push(rrNoPhone.id);
    const fallbackKey = `idem-fallback-phone-${suffix}`;
    createdIdempotencyKeys.push(fallbackKey);
    const fallbackPhoneRes = await request(app)
      .post('/api/public/leads/whatsapp')
      .set('Idempotency-Key', fallbackKey)
      .send({
        assignmentType: 'MANUAL_SELECTION',
        marketingId: rrNoPhone.id,
        leadSource: 'FLOATING_WA',
      });
    expect(fallbackPhoneRes.status).toBe(201);
    expect(fallbackPhoneRes.body.data.lead.whatsappRedirectUrl).toContain(
      'https://wa.me/6281299998888?text='
    );
    createdLeadIds.push(fallbackPhoneRes.body.data.lead.id);
    await prisma.marketing.update({ where: { id: rrNoPhone.id }, data: { isActive: false } });

    // Uji DailySequence uncapped padding: 9999 -> 10000
    await prisma.dailySequence.upsert({
      where: { dateKey: todayKey },
      update: { lastSeq: 9999 },
      create: { dateKey: todayKey, lastSeq: 9999 },
    });
    const uncappedKey = `idem-10000-${suffix}`;
    createdIdempotencyKeys.push(uncappedKey);
    const uncappedRes = await request(app)
      .post('/api/public/leads/whatsapp')
      .set('Idempotency-Key', uncappedKey)
      .send({
        assignmentType: 'AUTO_ROUND_ROBIN',
        leadSource: 'WEBSITE_CATALOG',
      });
    expect(uncappedRes.status).toBe(201);
    expect(uncappedRes.body.data.lead.leadCode).toBe(`LD-${todayKey}-10000`);
    createdLeadIds.push(uncappedRes.body.data.lead.id);
  });

  // 6. Concurrent Idempotency (P2002 -> 200 OK) & Public Lead Rate Limiter
  it('handles parallel duplicate Idempotency-Key safely with 200 OK (no 500) and enforces publicLeadRateLimiter', async () => {
    const sharedKey = `idem-concurrent-dup-${suffix}`;
    createdIdempotencyKeys.push(sharedKey);

    const parallelResponses = await Promise.all(
      Array.from({ length: 5 }).map(() =>
        request(app)
          .post('/api/public/leads/whatsapp')
          .set('Idempotency-Key', sharedKey)
          .send({
            assignmentType: 'AUTO_ROUND_ROBIN',
            leadSource: 'WEBSITE_CATALOG',
          })
      )
    );

    const statuses = parallelResponses.map((r) => r.status);
    expect(statuses.every((s) => s === 200 || s === 201)).toBe(true);
    expect(statuses.filter((s) => s === 201).length).toBe(1);

    const distinctLeadIds = new Set(parallelResponses.map((r) => r.body.data.lead.id));
    const distinctLeadCodes = new Set(parallelResponses.map((r) => r.body.data.lead.leadCode));
    expect(distinctLeadIds.size).toBe(1);
    expect(distinctLeadCodes.size).toBe(1);

    // Sequential replay juga wajib mengembalikan 200 OK, leadCode & redirectUrl identik
    const replayRes = await request(app)
      .post('/api/public/leads/whatsapp')
      .set('Idempotency-Key', sharedKey)
      .send({
        assignmentType: 'AUTO_ROUND_ROBIN',
        leadSource: 'WEBSITE_CATALOG',
      });
    expect(replayRes.status).toBe(200);
    expect(replayRes.body.data.isIdempotentReplay).toBe(true);
    expect(replayRes.body.data.lead.leadCode).toBe([...distinctLeadCodes][0]);
    expect(replayRes.body.data.lead.whatsappRedirectUrl).toBe(
      parallelResponses[0].body.data.lead.whatsappRedirectUrl
    );
    expect(replayRes.body.data.lead.assignedMarketing.phone).toBeUndefined();

    const dbCount = await prisma.leadNotification.count({
      where: { idempotencyKey: sharedKey },
    });
    expect(dbCount).toBe(1);

    // Uji Rate Limiter terisolasi pada endpoint public lead
    const isolatedApp = createApp({
      publicLeadLimiter: createPublicLeadRateLimiter(2, 60_000),
    });
    for (let i = 0; i < 2; i++) {
      const k = `idem-rl-${suffix}-${i}`;
      createdIdempotencyKeys.push(k);
      const ok = await request(isolatedApp)
        .post('/api/public/leads/whatsapp')
        .set('Idempotency-Key', k)
        .send({
          customerPhone: '081266660000',
          assignmentType: 'AUTO_ROUND_ROBIN',
          leadSource: 'FLOATING_WA',
        });
      expect(ok.status).toBe(201);
      createdLeadIds.push(ok.body.data.lead.id);
    }

    const rateBlocked = await request(isolatedApp)
      .post('/api/public/leads/whatsapp')
      .set('Idempotency-Key', `idem-rl-blocked-${suffix}`)
      .send({
        customerPhone: '081266660000',
        assignmentType: 'AUTO_ROUND_ROBIN',
        leadSource: 'FLOATING_WA',
      });
    expect(rateBlocked.status).toBe(429);
    expect(rateBlocked.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  // 7. Admin Lead Notifications, unreadCount, Filters & PATCH /:id/read
  it('lists metadata-only LeadNotifications with unreadCount, WIB filters, and marks notifications as read', async () => {
    const { year, month, day } = getWibDateParts(new Date());
    const todayWib = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    const unreadListRes = await request(app)
      .get(`/api/admin/notifications?isRead=false&startDate=${todayWib}&endDate=${todayWib}`)
      .set('Cookie', authCookie);

    expect(unreadListRes.status).toBe(200);
    const { items, unreadCount } = unreadListRes.body.data;
    expect(items.length).toBeGreaterThanOrEqual(1);
    expect(unreadCount).toBeGreaterThanOrEqual(1);

    const targetNotif = items[0];
    expect(targetNotif.isRead).toBe(false);
    expect(targetNotif.readAt).toBeNull();
    // Privacy: tidak ada properti chat/pesan
    expect(targetNotif.messageContent).toBeUndefined();
    expect(targetNotif.messages).toBeUndefined();

    const markReadRes = await request(app)
      .patch(`/api/admin/notifications/${targetNotif.id}/read`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken);

    expect(markReadRes.status).toBe(200);
    expect(markReadRes.body.data.notification.isRead).toBe(true);
    expect(markReadRes.body.data.notification.readAt).not.toBeNull();

    const afterListRes = await request(app)
      .get('/api/admin/notifications?isRead=true')
      .set('Cookie', authCookie);
    expect(afterListRes.status).toBe(200);
    expect(afterListRes.body.data.unreadCount).toBe(unreadCount - 1);
    expect(
      afterListRes.body.data.items.some((n: { id: string }) => n.id === targetNotif.id)
    ).toBe(true);
  });

  // 8. Hard-delete Marketing permanently & detach nullable relations
  it('hard-deletes marketing cleanly while detaching RoundRobinState, LeadNotification, and SalesRecord references', async () => {
    const createRes = await request(app)
      .post('/api/admin/marketings')
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: `DeleteMe Marketing ${suffix}`,
        phone: '08199990000',
        status: 'ACTIVE',
        isActive: true,
        sortOrder: 99,
      });
    expect(createRes.status).toBe(201);
    const targetMarketing = createRes.body.data.marketing;

    await prisma.roundRobinState.upsert({
      where: { id: 1 },
      update: { lastMarketingId: targetMarketing.id },
      create: { id: 1, lastMarketingId: targetMarketing.id },
    });

    const vehicle = await prisma.vehicle.create({
      data: {
        name: `MktDelete Unit ${suffix}`,
        slug: `mkt-delete-unit-${suffix}`,
        brand: 'Hino',
        model: 'Dutro',
        year: 2024,
        category: 'TRUK_ENGKEL',
        condition: 'NEW',
        catalogPrice: '320000000',
        status: 'SOLD',
      },
    });
    createdVehicleIds.push(vehicle.id);

    const linkedSale = await prisma.salesRecord.create({
      data: {
        vehicleId: vehicle.id,
        marketingId: targetMarketing.id,
        vehicleNameSnapshot: vehicle.name,
        vehicleBrandSnapshot: vehicle.brand,
        vehicleModelSnapshot: vehicle.model,
        vehicleYearSnapshot: vehicle.year,
        marketingNameSnapshot: targetMarketing.name,
        catalogPriceSnapshot: '320000000',
        actualSellingPrice: '310000000',
        negotiationDiff: '10000000',
        status: 'COMPLETED',
      },
    });
    createdSalesIds.push(linkedSale.id);

    const linkedLead = await prisma.leadNotification.create({
      data: {
        leadCode: `LD-MKTDEL-${suffix}`,
        idempotencyKey: `idem-mktdel-${suffix}`,
        customerPhone: '-',
        vehicleId: vehicle.id,
        vehicleNameSnapshot: vehicle.name,
        marketingId: targetMarketing.id,
        marketingNameSnapshot: targetMarketing.name,
        assignmentType: 'MANUAL_SELECTION',
        leadSource: 'WEBSITE_DETAIL',
      },
    });
    createdLeadIds.push(linkedLead.id);

    const missingCsrf = await request(app)
      .delete(`/api/admin/marketings/${targetMarketing.id}`)
      .set('Cookie', authCookie);
    expect(missingCsrf.status).toBe(403);

    const deleteRes = await request(app)
      .delete(`/api/admin/marketings/${targetMarketing.id}`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.deletedId).toBe(targetMarketing.id);

    const deletedMkt = await prisma.marketing.findUnique({ where: { id: targetMarketing.id } });
    expect(deletedMkt).toBeNull();

    const rrAfter = await prisma.roundRobinState.findUnique({ where: { id: 1 } });
    expect(rrAfter?.lastMarketingId).toBeNull();

    const saleAfter = await prisma.salesRecord.findUnique({ where: { id: linkedSale.id } });
    expect(saleAfter?.marketingId).toBeNull();
    expect(saleAfter?.marketingNameSnapshot).toBe(targetMarketing.name);

    const leadAfter = await prisma.leadNotification.findUnique({ where: { id: linkedLead.id } });
    expect(leadAfter?.marketingId).toBeNull();
    expect(leadAfter?.marketingNameSnapshot).toBe(targetMarketing.name);

    const audit = await prisma.auditLog.findFirst({
      where: { entity: 'Marketing', entityId: targetMarketing.id, action: 'MARKETING_DELETED' },
    });
    expect(audit).not.toBeNull();

    const deleteMissingRes = await request(app)
      .delete(`/api/admin/marketings/${targetMarketing.id}`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken);
    expect(deleteMissingRes.status).toBe(404);
    expect(deleteMissingRes.body.error.code).toBe('MARKETING_NOT_FOUND');
  });
});
