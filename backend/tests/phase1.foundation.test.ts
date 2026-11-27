import 'dotenv/config';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import app from '../src/app';
import { AppError } from '../src/utils/AppError';
import { formatLeadCode, getWibDateKey } from '../src/utils/dateWib';
import { formatDecimalToString, subtractRupiah } from '../src/utils/decimal';

const dbUrl = process.env.DATABASE_URL ?? '';
const hasRealDatabaseCredentials =
  Boolean(dbUrl) && !dbUrl.includes('CHANGE_ME_POSTGRES_PASSWORD');

describe('Phase 1 — Foundation Unit & Express Checks', () => {
  it('formats WIB dateKey using Asia/Jakarta regardless of UTC boundary', () => {
    // 2026-11-26T17:30:00Z == 2026-11-27T00:30:00+07:00 (WIB sudah hari berikutnya)
    const utcEvening = new Date('2026-11-26T17:30:00.000Z');
    expect(getWibDateKey(utcEvening)).toBe('20261127');
    expect(formatLeadCode('20261127', 1)).toBe('LD-20261127-0001');
    expect(formatLeadCode('20261127', 10000)).toBe('LD-20261127-10000');
  });

  it('performs decimal-safe Rupiah serialization and subtraction as string', () => {
    expect(formatDecimalToString('150000000')).toBe('150000000');
    expect(subtractRupiah('150000000', '145000000')).toBe('5000000');
    expect(subtractRupiah('999999999999999', '1')).toBe('999999999999998');
    expect(() => formatDecimalToString('150.5')).toThrow();
  });

  it('constructs AppError with explicit statusCode and error code', () => {
    const err = new AppError('Vehicle not found', 404, 'VEHICLE_NOT_FOUND');
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe('VEHICLE_NOT_FOUND');
    expect(err.isOperational).toBe(true);
  });

  it('returns 404 JSON structure from centralized notFoundHandler', async () => {
    const res = await request(app).get('/api/non-existent-endpoint');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('returns structured health payload on /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect([200, 503]).toContain(res.status);
    expect(res.body.data.service).toBe('mustika88-backend');
    expect(['ok', 'degraded']).toContain(res.body.data.status);
    expect(['connected', 'disconnected']).toContain(res.body.data.database);
  });
});

describe.runIf(hasRealDatabaseCredentials)('Phase 1 — PostgreSQL, Indexes & Seed Verification', () => {
  const prisma = new PrismaClient();

  it('connects to PostgreSQL and responds OK on /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
  });

  it('verifies all 13 tables exist in PostgreSQL public schema', async () => {
    const rows = await prisma.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
        AND tablename <> '_prisma_migrations'
    `;
    const names = rows.map((r) => r.tablename).sort();
    expect(names).toEqual([
      'Admin',
      'AuditLog',
      'DailySequence',
      'HermesOutbox',
      'LeadNotification',
      'Marketing',
      'RoundRobinState',
      'SalesRecord',
      'StorageCleanupJob',
      'Vehicle',
      'VehicleMedia',
      'WebhookEventLog',
      'WebsiteSetting',
    ]);
  });

  it('verifies all 3 partial unique indexes exist in pg_indexes', async () => {
    const rows = await prisma.$queryRaw<Array<{ indexname: string }>>`
      SELECT indexname
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND indexname IN (
          'idx_unique_primary_image_per_vehicle',
          'idx_unique_active_sale_per_vehicle',
          'idx_unique_active_cleanup_per_path'
        )
    `;
    const names = rows.map((r) => r.indexname).sort();
    expect(names).toEqual([
      'idx_unique_active_cleanup_per_path',
      'idx_unique_active_sale_per_vehicle',
      'idx_unique_primary_image_per_vehicle',
    ]);
  });

  it('verifies RoundRobinState(1), WebsiteSetting(1), and Admin seed records exist', async () => {
    const rrState = await prisma.roundRobinState.findUnique({ where: { id: 1 } });
    const settings = await prisma.websiteSetting.findUnique({ where: { id: 1 } });
    const adminCount = await prisma.admin.count({ where: { role: 'ADMIN', isActive: true } });

    expect(rrState).not.toBeNull();
    expect(settings).not.toBeNull();
    expect(adminCount).toBeGreaterThanOrEqual(1);
  });

  it('verifies RoundRobinState.lastMarketingId uses ON DELETE SET NULL', async () => {
    const suffix = Date.now().toString();
    const marketing = await prisma.marketing.create({
      data: {
        name: `Temp Marketing ${suffix}`,
        status: 'ACTIVE',
        isActive: true,
        sortOrder: 999,
      },
    });

    try {
      await prisma.roundRobinState.update({
        where: { id: 1 },
        data: { lastMarketingId: marketing.id },
      });

      await prisma.marketing.delete({ where: { id: marketing.id } });

      const updatedState = await prisma.roundRobinState.findUnique({ where: { id: 1 } });
      expect(updatedState?.lastMarketingId).toBeNull();
    } finally {
      await prisma.roundRobinState.update({
        where: { id: 1 },
        data: { lastMarketingId: null },
      });
      await prisma.marketing.deleteMany({ where: { id: marketing.id } });
    }
  });

  it('enforces all 3 partial unique indexes on PostgreSQL', async () => {
    const suffix = Date.now().toString();
    const vehicle = await prisma.vehicle.create({
      data: {
        name: `Test Unit ${suffix}`,
        slug: `test-unit-${suffix}`,
        brand: 'Toyota',
        model: 'Avanza',
        year: 2024,
        category: 'MPV',
        condition: 'USED',
        catalogPrice: '150000000',
        status: 'AVAILABLE',
      },
    });

    try {
      // Index 1: Hanya boleh 1 primary IMAGE per vehicle
      await prisma.vehicleMedia.create({
        data: {
          vehicleId: vehicle.id,
          type: 'IMAGE',
          url: 'https://example.com/1.jpg',
          isPrimary: true,
        },
      });

      await expect(
        prisma.vehicleMedia.create({
          data: {
            vehicleId: vehicle.id,
            type: 'IMAGE',
            url: 'https://example.com/2.jpg',
            isPrimary: true,
          },
        })
      ).rejects.toThrow();

      // Index 2: Hanya boleh 1 SalesRecord COMPLETED per vehicle
      await prisma.salesRecord.create({
        data: {
          vehicleId: vehicle.id,
          vehicleNameSnapshot: vehicle.name,
          vehicleBrandSnapshot: vehicle.brand,
          vehicleModelSnapshot: vehicle.model,
          vehicleYearSnapshot: vehicle.year,
          marketingNameSnapshot: 'Test Marketing',
          catalogPriceSnapshot: '150000000',
          actualSellingPrice: '145000000',
          negotiationDiff: '5000000',
          status: 'COMPLETED',
        },
      });

      await expect(
        prisma.salesRecord.create({
          data: {
            vehicleId: vehicle.id,
            vehicleNameSnapshot: vehicle.name,
            vehicleBrandSnapshot: vehicle.brand,
            vehicleModelSnapshot: vehicle.model,
            vehicleYearSnapshot: vehicle.year,
            marketingNameSnapshot: 'Test Marketing',
            catalogPriceSnapshot: '150000000',
            actualSellingPrice: '144000000',
            negotiationDiff: '6000000',
            status: 'COMPLETED',
          },
        })
      ).rejects.toThrow();

      // Index 3: Hanya boleh 1 active cleanup job per storagePath
      const path = `vehicles/test-${suffix}.jpg`;
      await prisma.storageCleanupJob.create({
        data: {
          storagePath: path,
          reason: 'MEDIA_DELETED',
          status: 'PENDING',
        },
      });

      await expect(
        prisma.storageCleanupJob.create({
          data: {
            storagePath: path,
            reason: 'VEHICLE_DELETED',
            status: 'PROCESSING',
          },
        })
      ).rejects.toThrow();
    } finally {
      await prisma.storageCleanupJob.deleteMany({
        where: { storagePath: `vehicles/test-${suffix}.jpg` },
      });
      await prisma.salesRecord.deleteMany({ where: { vehicleId: vehicle.id } });
      await prisma.vehicleMedia.deleteMany({ where: { vehicleId: vehicle.id } });
      await prisma.vehicle.delete({ where: { id: vehicle.id } });
    }
  });
});
