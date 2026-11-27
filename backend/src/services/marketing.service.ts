import { Marketing } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatDecimalToString } from '../utils/decimal';
import type { AuthenticatedAdmin } from '../middlewares/auth.middleware';
import type {
  CreateMarketingBody,
  UpdateMarketingBody,
  UpdateMarketingStatusBody,
} from '../validators/marketing.validator';
import { recordAuditLog } from './auditLog.service';

export interface AdminMarketingWithPerformance extends Marketing {
  performance: {
    totalLeads: number;
    unitsSold: number;
    totalActualRevenue: string;
  };
}

export interface PublicMarketingItem {
  id: string;
  name: string;
  photoUrl: string | null;
  bio: string | null;
  status: string;
  sortOrder: number;
}

export async function listAdminMarketings(): Promise<AdminMarketingWithPerformance[]> {
  const [marketings, leadGroups, salesGroups] = await Promise.all([
    prisma.marketing.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
    }),
    prisma.leadNotification.groupBy({
      by: ['marketingId'],
      where: { marketingId: { not: null } },
      _count: { id: true },
    }),
    prisma.salesRecord.groupBy({
      by: ['marketingId'],
      where: {
        marketingId: { not: null },
        status: 'COMPLETED',
      },
      _count: { id: true },
      _sum: { actualSellingPrice: true },
    }),
  ]);

  const leadMap = new Map<string, number>();
  for (const row of leadGroups) {
    if (row.marketingId) {
      leadMap.set(row.marketingId, row._count.id);
    }
  }

  const salesMap = new Map<string, { unitsSold: number; totalActualRevenue: string }>();
  for (const row of salesGroups) {
    if (row.marketingId) {
      salesMap.set(row.marketingId, {
        unitsSold: row._count.id,
        totalActualRevenue: row._sum.actualSellingPrice
          ? formatDecimalToString(row._sum.actualSellingPrice)
          : '0',
      });
    }
  }

  return marketings.map((m) => {
    const sales = salesMap.get(m.id);
    return {
      ...m,
      performance: {
        totalLeads: leadMap.get(m.id) ?? 0,
        unitsSold: sales?.unitsSold ?? 0,
        totalActualRevenue: sales?.totalActualRevenue ?? '0',
      },
    };
  });
}

export async function listPublicMarketings(): Promise<PublicMarketingItem[]> {
  return prisma.marketing.findMany({
    where: {
      isActive: true,
      status: 'ACTIVE',
    },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      name: true,
      photoUrl: true,
      bio: true,
      status: true,
      sortOrder: true,
    },
  });
}

export async function createMarketing(
  input: CreateMarketingBody,
  actor: AuthenticatedAdmin
): Promise<Marketing> {
  return prisma.$transaction(async (tx) => {
    const marketing = await tx.marketing.create({
      data: {
        name: input.name,
        phone: input.phone ?? null,
        photoUrl: input.photoUrl ?? null,
        bio: input.bio ?? null,
        status: input.status,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      },
    });

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'MARKETING_CREATED',
      entity: 'Marketing',
      entityId: marketing.id,
      afterData: {
        name: marketing.name,
        status: marketing.status,
        isActive: marketing.isActive,
        sortOrder: marketing.sortOrder,
      },
    });

    return marketing;
  });
}

export async function updateMarketing(
  id: string,
  input: UpdateMarketingBody,
  actor: AuthenticatedAdmin
): Promise<Marketing> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.marketing.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Marketing tidak ditemukan', 404, 'MARKETING_NOT_FOUND');
    }

    const updated = await tx.marketing.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.photoUrl !== undefined ? { photoUrl: input.photoUrl } : {}),
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    });

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'MARKETING_UPDATED',
      entity: 'Marketing',
      entityId: id,
      beforeData: {
        name: existing.name,
        status: existing.status,
        isActive: existing.isActive,
        sortOrder: existing.sortOrder,
      },
      afterData: {
        name: updated.name,
        status: updated.status,
        isActive: updated.isActive,
        sortOrder: updated.sortOrder,
      },
    });

    return updated;
  });
}

export async function updateMarketingStatus(
  id: string,
  input: UpdateMarketingStatusBody,
  actor: AuthenticatedAdmin
): Promise<Marketing> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.marketing.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Marketing tidak ditemukan', 404, 'MARKETING_NOT_FOUND');
    }

    if (existing.status === input.status) {
      return existing;
    }

    const updated = await tx.marketing.update({
      where: { id },
      data: { status: input.status },
    });

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'MARKETING_STATUS_UPDATED',
      entity: 'Marketing',
      entityId: id,
      beforeData: { status: existing.status },
      afterData: { status: updated.status },
    });

    return updated;
  });
}

export interface DeleteMarketingResult {
  deletedId: string;
  name: string;
}

export async function deleteMarketing(
  id: string,
  actor: AuthenticatedAdmin
): Promise<DeleteMarketingResult> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.marketing.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Marketing tidak ditemukan', 404, 'MARKETING_NOT_FOUND');
    }

    // Lepaskan relasi nullable sebelum hard-delete agar histori lead & sales tetap aman dengan snapshot
    await tx.roundRobinState.updateMany({
      where: { lastMarketingId: id },
      data: { lastMarketingId: null },
    });
    await tx.salesRecord.updateMany({
      where: { marketingId: id },
      data: { marketingId: null },
    });
    await tx.leadNotification.updateMany({
      where: { marketingId: id },
      data: { marketingId: null },
    });

    await tx.marketing.delete({ where: { id } });

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'MARKETING_DELETED',
      entity: 'Marketing',
      entityId: id,
      beforeData: {
        name: existing.name,
        phone: existing.phone,
        status: existing.status,
        isActive: existing.isActive,
        sortOrder: existing.sortOrder,
      },
    });

    return {
      deletedId: id,
      name: existing.name,
    };
  });
}
