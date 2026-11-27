import 'dotenv/config';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app';
import { env } from '../src/config/env';
import { prisma } from '../src/config/prisma';
import { getDashboardOverview } from '../src/services/dashboard.service';
import { getWibCurrentMonthWindow, getWibDateParts } from '../src/utils/dateWib';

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

describe('Phase 2C — Sales Closing, Dual Price Tracking, Concurrency & Dashboard Overview', () => {
  const suffix = Date.now().toString();
  const adminEmail = `sales-test-admin-${suffix}@mustika88.test`;
  const adminPassword = 'SalesTestPassword!2026';

  let adminId = '';
  let authCookie = '';
  let csrfCookie = '';
  let csrfToken = '';

  const createdVehicleIds: string[] = [];
  const createdMarketingIds: string[] = [];
  const createdSalesIds: string[] = [];
  const createdLeadIds: string[] = [];

  let activeOnlineMarketingId = '';
  let offlineActiveMarketingId = '';
  let inactiveMarketingId = '';

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    const admin = await prisma.admin.create({
      data: {
        email: adminEmail,
        name: 'Sales Test Admin',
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

    const m1 = await prisma.marketing.create({
      data: {
        name: `Sales Budi ${suffix}`,
        status: 'ACTIVE',
        isActive: true,
        sortOrder: 1,
      },
    });
    const m2 = await prisma.marketing.create({
      data: {
        name: `Sales Sari Offline ${suffix}`,
        status: 'OFFLINE',
        isActive: true,
        sortOrder: 2,
      },
    });
    const m3 = await prisma.marketing.create({
      data: {
        name: `Sales Nonaktif ${suffix}`,
        status: 'ACTIVE',
        isActive: false,
        sortOrder: 3,
      },
    });

    activeOnlineMarketingId = m1.id;
    offlineActiveMarketingId = m2.id;
    inactiveMarketingId = m3.id;
    createdMarketingIds.push(m1.id, m2.id, m3.id);
  });

  afterAll(async () => {
    if (createdLeadIds.length > 0) {
      await prisma.leadNotification.deleteMany({ where: { id: { in: createdLeadIds } } });
    }
    if (createdSalesIds.length > 0) {
      await prisma.salesRecord.deleteMany({ where: { id: { in: createdSalesIds } } });
    }
    if (createdVehicleIds.length > 0) {
      await prisma.salesRecord.deleteMany({ where: { vehicleId: { in: createdVehicleIds } } });
      await prisma.vehicle.deleteMany({ where: { id: { in: createdVehicleIds } } });
    }
    if (createdMarketingIds.length > 0) {
      await prisma.marketing.deleteMany({ where: { id: { in: createdMarketingIds } } });
    }
    await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { actorId: adminId },
          { entityId: { in: [...createdVehicleIds, ...createdSalesIds] } },
        ],
      },
    });
    await prisma.admin.deleteMany({ where: { id: adminId } });
    await prisma.$disconnect();
  });

  async function createVehicleRecord(
    name: string,
    catalogPrice: string,
    status: 'DRAFT' | 'AVAILABLE' | 'BOOKING',
    isArchived = false
  ) {
    const vehicle = await prisma.vehicle.create({
      data: {
        name,
        slug: `sales-test-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 7)}`,
        brand: 'Toyota',
        model: 'Fortuner VRZ',
        year: 2024,
        category: 'SUV',
        condition: 'USED',
        catalogPrice,
        status,
        isArchived,
      },
    });
    createdVehicleIds.push(vehicle.id);
    return vehicle;
  }

  it('enforces authentication and CSRF on Sales and Dashboard endpoints', async () => {
    expect((await request(app).get('/api/admin/sales')).status).toBe(401);
    expect((await request(app).get('/api/admin/dashboard/overview')).status).toBe(401);

    const v = await createVehicleRecord(`AuthCheck ${suffix}`, '400000000', 'AVAILABLE');
    const missingCsrf = await request(app)
      .post(`/api/admin/vehicles/${v.id}/mark-sold`)
      .set('Cookie', authCookie)
      .send({ actualSellingPrice: '390000000', marketingId: activeOnlineMarketingId });
    expect(missingCsrf.status).toBe(403);
  });

  it('rejects invalid prices, DRAFT/archived vehicles, missing/inactive marketing, and missing marketingId', async () => {
    const draftVehicle = await createVehicleRecord(`DraftUnit ${suffix}`, '300000000', 'DRAFT');
    const archivedVehicle = await createVehicleRecord(
      `ArchivedUnit ${suffix}`,
      '300000000',
      'AVAILABLE',
      true
    );
    const availVehicle = await createVehicleRecord(`ValidCheck ${suffix}`, '300000000', 'AVAILABLE');

    // Harga 0 atau float ditolak
    const zeroPrice = await request(app)
      .post(`/api/admin/vehicles/${availVehicle.id}/mark-sold`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({ actualSellingPrice: '0', marketingId: activeOnlineMarketingId });
    expect(zeroPrice.status).toBe(400);

    // marketingId wajib
    const missingMarketing = await request(app)
      .post(`/api/admin/vehicles/${availVehicle.id}/mark-sold`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({ actualSellingPrice: '290000000' });
    expect(missingMarketing.status).toBe(400);

    // DRAFT unit ditolak
    const draftClosing = await request(app)
      .post(`/api/admin/vehicles/${draftVehicle.id}/mark-sold`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({ actualSellingPrice: '290000000', marketingId: activeOnlineMarketingId });
    expect(draftClosing.status).toBe(409);
    expect(draftClosing.body.error.code).toBe('VEHICLE_DRAFT_CANNOT_BE_SOLD');

    // Archived unit ditolak
    const archivedClosing = await request(app)
      .post(`/api/admin/vehicles/${archivedVehicle.id}/mark-sold`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({ actualSellingPrice: '290000000', marketingId: activeOnlineMarketingId });
    expect(archivedClosing.status).toBe(409);
    expect(archivedClosing.body.error.code).toBe('VEHICLE_ARCHIVED');

    // Inactive marketing ditolak
    const inactiveMarketingRes = await request(app)
      .post(`/api/admin/vehicles/${availVehicle.id}/mark-sold`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({ actualSellingPrice: '290000000', marketingId: inactiveMarketingId });
    expect(inactiveMarketingRes.status).toBe(409);
    expect(inactiveMarketingRes.body.error.code).toBe('MARKETING_INACTIVE');
  });

  it('closes sale atomically, computes Dual Price as string, preserves immutable snapshot, and allows OFFLINE isActive=true marketing', async () => {
    const vehicle = await createVehicleRecord(`Fortuner Close ${suffix}`, '500000000', 'BOOKING');

    const closeRes = await request(app)
      .post(`/api/admin/vehicles/${vehicle.id}/mark-sold`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({
        actualSellingPrice: '485000000',
        marketingId: offlineActiveMarketingId,
        // buyerName & paymentMethod sengaja dikosongkan (nullable Pending #2 & #3)
      });

    expect(closeRes.status).toBe(201);
    const { sale, vehicle: updatedVehicle } = closeRes.body.data;
    createdSalesIds.push(sale.id);

    expect(updatedVehicle.status).toBe('SOLD');
    expect(typeof sale.catalogPriceSnapshot).toBe('string');
    expect(typeof sale.actualSellingPrice).toBe('string');
    expect(typeof sale.negotiationDiff).toBe('string');
    expect(sale.catalogPriceSnapshot).toBe('500000000');
    expect(sale.actualSellingPrice).toBe('485000000');
    expect(sale.negotiationDiff).toBe('15000000');
    expect(sale.buyerName).toBeNull();
    expect(sale.paymentMethod).toBeNull();
    expect(sale.vehicleNameSnapshot).toBe(vehicle.name);
    expect(sale.marketingNameSnapshot).toBe(`Sales Sari Offline ${suffix}`);

    // AuditLog SALE_CLOSED tercatat
    const audit = await prisma.auditLog.findFirst({
      where: { entity: 'SalesRecord', entityId: sale.id, action: 'SALE_CLOSED' },
    });
    expect(audit).not.toBeNull();

    // Ubah master Vehicle & Marketing setelah transaksi -> Snapshot harus tetap tidak berubah!
    await prisma.vehicle.update({
      where: { id: vehicle.id },
      data: {
        name: 'Renamed After Sale',
        brand: 'ChangedBrand',
        catalogPrice: '999000000',
      },
    });
    await prisma.marketing.update({
      where: { id: offlineActiveMarketingId },
      data: { name: `Renamed Marketing ${suffix}` },
    });

    const detailRes = await request(app)
      .get(`/api/admin/sales/${sale.id}`)
      .set('Cookie', authCookie);
    expect(detailRes.status).toBe(200);
    const fetchedSale = detailRes.body.data.sale;
    expect(fetchedSale.vehicleNameSnapshot).toBe(vehicle.name);
    expect(fetchedSale.vehicleBrandSnapshot).toBe('Toyota');
    expect(fetchedSale.catalogPriceSnapshot).toBe('500000000');
    expect(fetchedSale.marketingNameSnapshot).toBe(`Sales Sari Offline ${suffix}`);

    // Kembalikan nama marketing untuk test berikutnya
    await prisma.marketing.update({
      where: { id: offlineActiveMarketingId },
      data: { name: `Sales Sari Offline ${suffix}` },
    });
  });

  it('prevents duplicate SalesRecord under simultaneous mark-sold concurrency (Promise.all)', async () => {
    const vehicle = await createVehicleRecord(`ConcurrentSale ${suffix}`, '300000000', 'AVAILABLE');

    const responses = await Promise.all(
      Array.from({ length: 5 }).map((_, idx) =>
        request(app)
          .post(`/api/admin/vehicles/${vehicle.id}/mark-sold`)
          .set('Cookie', [authCookie, csrfCookie])
          .set('X-CSRF-Token', csrfToken)
          .send({
            actualSellingPrice: String(290000000 - idx * 1000000),
            marketingId: activeOnlineMarketingId,
            buyerName: `Pembeli ${idx}`,
            paymentMethod: 'TRANSFER',
          })
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes.length).toBe(1);
    expect(conflicts.length).toBe(4);
    createdSalesIds.push(successes[0].body.data.sale.id);

    const dbSalesCount = await prisma.salesRecord.count({
      where: { vehicleId: vehicle.id, status: 'COMPLETED' },
    });
    expect(dbSalesCount).toBe(1);
  });

  it('aggregates Dual Price metrics and filters by marketingId, vehicleId, and WIB date range on GET /api/admin/sales', async () => {
    const v = await createVehicleRecord(`FilterSale ${suffix}`, '200000000', 'AVAILABLE');
    const closeRes = await request(app)
      .post(`/api/admin/vehicles/${v.id}/mark-sold`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({
        actualSellingPrice: '192000000',
        marketingId: activeOnlineMarketingId,
        buyerName: 'PT Maju Jaya',
        paymentMethod: 'CASH',
      });
    expect(closeRes.status).toBe(201);
    createdSalesIds.push(closeRes.body.data.sale.id);

    const { year, month, day } = getWibDateParts(new Date());
    const todayWib = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    const listRes = await request(app)
      .get(
        `/api/admin/sales?vehicleId=${v.id}&marketingId=${activeOnlineMarketingId}&startDate=${todayWib}&endDate=${todayWib}`
      )
      .set('Cookie', authCookie);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.items.length).toBe(1);
    expect(listRes.body.data.summary).toEqual({
      totalUnitsSold: 1,
      totalActualRevenue: '192000000',
      totalCatalogPrice: '200000000',
      totalNegotiationDiff: '8000000',
    });
    expect(typeof listRes.body.data.summary.totalActualRevenue).toBe('string');
  });

  it('computes Dashboard Overview from real DB data with exact Asia/Jakarta month boundaries', async () => {
    // 1. Uji HTTP endpoint GET /api/admin/dashboard/overview
    const stockAvail = await createVehicleRecord(`DashboardStock ${suffix}`, '250000000', 'AVAILABLE');
    await createVehicleRecord(`DashboardDraft ${suffix}`, '250000000', 'DRAFT');

    const nowMonth = getWibCurrentMonthWindow();
    const leadCurrent = await prisma.leadNotification.create({
      data: {
        leadCode: `LD-TEST-${suffix}-1`,
        idempotencyKey: `idem-dash-${suffix}-1`,
        customerPhone: '6281111111111',
        vehicleId: stockAvail.id,
        vehicleNameSnapshot: stockAvail.name,
        marketingId: activeOnlineMarketingId,
        marketingNameSnapshot: `Sales Budi ${suffix}`,
        assignmentType: 'AUTO_ROUND_ROBIN',
        leadSource: 'WEBSITE_CATALOG',
      },
    });
    createdLeadIds.push(leadCurrent.id);

    const dashRes = await request(app)
      .get('/api/admin/dashboard/overview')
      .set('Cookie', authCookie);
    expect(dashRes.status).toBe(200);
    const overview = dashRes.body.data;

    expect(overview.kpis.currentMonthWib).toBe(nowMonth.monthKey);
    expect(overview.kpis.availableStock).toBeGreaterThanOrEqual(1);
    expect(overview.kpis.incomingWhatsappLeads).toBeGreaterThanOrEqual(1);
    expect(typeof overview.kpis.totalActualRevenue).toBe('string');
    expect(typeof overview.kpis.monthlyActualRevenue).toBe('string');
    expect(overview.monthlyAnalytics.length).toBe(6);
    expect(overview.marketingLeaderboard.length).toBeGreaterThanOrEqual(1);
    expect(typeof overview.marketingLeaderboard[0].totalActualRevenue).toBe('string');
    expect(overview.recentSales.length).toBeGreaterThanOrEqual(1);
    expect(typeof overview.recentSales[0].actualSellingPrice).toBe('string');

    // 2. Uji boundary UTC vs WIB secara presisi pada bulan historis (2025-11 vs 2025-12 WIB)
    // 2025-11-30T16:45:00Z = 2025-11-30 23:45 WIB (November 2025)
    // 2025-11-30T17:15:00Z = 2025-12-01 00:15 WIB (Desember 2025!)
    const boundaryVehicle = await createVehicleRecord(
      `BoundaryUnit ${suffix}`,
      '310000000',
      'AVAILABLE'
    );
    const boundarySale = await prisma.salesRecord.create({
      data: {
        vehicleId: boundaryVehicle.id,
        marketingId: activeOnlineMarketingId,
        closedByAdminId: adminId,
        vehicleNameSnapshot: boundaryVehicle.name,
        vehicleBrandSnapshot: boundaryVehicle.brand,
        vehicleModelSnapshot: boundaryVehicle.model,
        vehicleYearSnapshot: boundaryVehicle.year,
        marketingNameSnapshot: `Sales Budi ${suffix}`,
        catalogPriceSnapshot: '310000000',
        actualSellingPrice: '305000000',
        negotiationDiff: '5000000',
        status: 'COMPLETED',
        createdAt: new Date('2025-11-30T17:15:00.000Z'),
      },
    });
    createdSalesIds.push(boundarySale.id);

    const leadNovWib = await prisma.leadNotification.create({
      data: {
        leadCode: `LD-BOUND-${suffix}-NOV`,
        idempotencyKey: `idem-bound-${suffix}-nov`,
        customerPhone: '6281222222222',
        assignmentType: 'AUTO_ROUND_ROBIN',
        leadSource: 'WEBSITE_CATALOG',
        createdAt: new Date('2025-11-30T16:45:00.000Z'),
      },
    });
    const leadDecWib = await prisma.leadNotification.create({
      data: {
        leadCode: `LD-BOUND-${suffix}-DEC`,
        idempotencyKey: `idem-bound-${suffix}-dec`,
        customerPhone: '6281333333333',
        assignmentType: 'AUTO_ROUND_ROBIN',
        leadSource: 'WEBSITE_CATALOG',
        createdAt: new Date('2025-11-30T17:15:00.000Z'),
      },
    });
    createdLeadIds.push(leadNovWib.id, leadDecWib.id);

    const boundaryOverview = await getDashboardOverview(new Date('2025-11-30T17:30:00.000Z'));
    expect(boundaryOverview.kpis.currentMonthWib).toBe('2025-12');
    expect(boundaryOverview.kpis.vehiclesSoldThisMonth).toBe(1);
    expect(boundaryOverview.kpis.monthlyActualRevenue).toBe('305000000');
    expect(boundaryOverview.kpis.incomingWhatsappLeads).toBe(1);

    const novBucket = boundaryOverview.monthlyAnalytics.find((m) => m.month === '2025-11');
    const decBucket = boundaryOverview.monthlyAnalytics.find((m) => m.month === '2025-12');
    expect(novBucket?.leadVolume).toBe(1);
    expect(novBucket?.completedSales).toBe(0);
    expect(decBucket?.leadVolume).toBe(1);
    expect(decBucket?.completedSales).toBe(1);
  });

  it('hard-deletes SalesRecord via DELETE /api/admin/sales/:id, reverts SOLD vehicle to AVAILABLE, and enables clean vehicle deletion', async () => {
    const vehicle = await createVehicleRecord(`DeleteSale Unit ${suffix}`, '350000000', 'AVAILABLE');

    const closeRes = await request(app)
      .post(`/api/admin/vehicles/${vehicle.id}/mark-sold`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({
        actualSellingPrice: '340000000',
        marketingId: activeOnlineMarketingId,
        buyerName: 'Buyer Uji Hapus',
        paymentMethod: 'CASH',
      });
    expect(closeRes.status).toBe(201);
    const saleId = closeRes.body.data.sale.id as string;
    expect(closeRes.body.data.vehicle.status).toBe('SOLD');

    const noCsrf = await request(app)
      .delete(`/api/admin/sales/${saleId}`)
      .set('Cookie', authCookie);
    expect(noCsrf.status).toBe(403);

    const deleteRes = await request(app)
      .delete(`/api/admin/sales/${saleId}`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken);
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.deletedId).toBe(saleId);
    expect(deleteRes.body.data.vehicleId).toBe(vehicle.id);
    expect(deleteRes.body.data.revertedVehicleStatus).toBe('AVAILABLE');

    const saleAfter = await prisma.salesRecord.findUnique({ where: { id: saleId } });
    expect(saleAfter).toBeNull();

    const vehicleAfter = await prisma.vehicle.findUnique({ where: { id: vehicle.id } });
    expect(vehicleAfter?.status).toBe('AVAILABLE');

    const audit = await prisma.auditLog.findFirst({
      where: { entity: 'SalesRecord', entityId: saleId, action: 'SALE_DELETED' },
    });
    expect(audit).not.toBeNull();

    const deleteMissing = await request(app)
      .delete(`/api/admin/sales/${saleId}`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken);
    expect(deleteMissing.status).toBe(404);
    expect(deleteMissing.body.error.code).toBe('SALE_NOT_FOUND');

    // Setelah riwayat penjualan dihapus, unit kendaraan dapat dihapus permanen secara bersih
    const deleteVehicleRes = await request(app)
      .delete(`/api/admin/vehicles/${vehicle.id}`)
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken);
    expect(deleteVehicleRes.status).toBe(200);
    expect(deleteVehicleRes.body.data.action).toBe('DELETED');

    const vehicleDeleted = await prisma.vehicle.findUnique({ where: { id: vehicle.id } });
    expect(vehicleDeleted).toBeNull();
  });
});
