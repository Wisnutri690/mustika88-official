import { Marketing } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatDecimalToString } from '../utils/decimal';
import type { AuthenticatedAdmin } from '../middlewares/auth.middleware';
import type {
  AdminMarketingQuery,
  CreateMarketingBody,
  ReorderMarketingsBody,
  UpdateMarketingBody,
  UpdateMarketingStatusBody,
} from '../validators/marketing.validator';
import { recordAuditLog } from './auditLog.service';

export interface AdminMarketingWithPerformance extends Marketing {
  isNextRoulette: boolean;
  roulettePosition: number | null;
  performance: {
    totalLeads: number;
    unitsSold: number;
    totalActualRevenue: string;
  };
}

export interface RoundRobinCandidate {
  id: string;
  sortOrder: number;
  createdAt: Date;
}

export function resolveNextRoundRobinIndex<T extends RoundRobinCandidate>(
  candidates: T[],
  lastMarketingId: string | null | undefined,
  lastMarketingFallback?: RoundRobinCandidate | null
): number {
  if (candidates.length === 0) {
    return -1;
  }

  if (!lastMarketingId) {
    return 0;
  }

  const currentIndex = candidates.findIndex((c) => c.id === lastMarketingId);
  if (currentIndex !== -1) {
    return (currentIndex + 1) % candidates.length;
  }

  if (lastMarketingFallback) {
    const afterLastIndex = candidates.findIndex(
      (c) =>
        c.sortOrder > lastMarketingFallback.sortOrder ||
        (c.sortOrder === lastMarketingFallback.sortOrder &&
          c.createdAt.getTime() > lastMarketingFallback.createdAt.getTime()) ||
        (c.sortOrder === lastMarketingFallback.sortOrder &&
          c.createdAt.getTime() === lastMarketingFallback.createdAt.getTime() &&
          c.id > lastMarketingFallback.id)
    );
    if (afterLastIndex !== -1) {
      return afterLastIndex;
    }
  }

  return 0;
}

export function computeRoundRobinQueue<T extends RoundRobinCandidate>(
  candidates: T[],
  lastMarketingId: string | null | undefined,
  lastMarketingFallback?: RoundRobinCandidate | null
): Map<string, { isNextRoulette: boolean; roulettePosition: number }> {
  const queueMap = new Map<string, { isNextRoulette: boolean; roulettePosition: number }>();
  const nextIndex = resolveNextRoundRobinIndex(candidates, lastMarketingId, lastMarketingFallback);

  if (nextIndex === -1) {
    return queueMap;
  }

  for (let offset = 0; offset < candidates.length; offset++) {
    const candidate = candidates[(nextIndex + offset) % candidates.length];
    queueMap.set(candidate.id, {
      isNextRoulette: offset === 0,
      roulettePosition: offset + 1,
    });
  }

  return queueMap;
}

export interface PublicMarketingItem {
  id: string;
  name: string;
  photoUrl: string | null;
  bio: string | null;
  status: string;
  sortOrder: number;
}

interface MarketingPerfRow {
  marketingId: string;
  totalLeads: bigint;
  unitsSold: bigint;
  totalActualRevenue: { toString(): string } | string | bigint;
}

const ADMIN_MARKETING_SELECT = {
  id: true,
  name: true,
  phone: true,
  photoUrl: true,
  bio: true,
  status: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface AdminMarketingListResult {
  items: AdminMarketingWithPerformance[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function listAdminMarketings(
  query: Partial<AdminMarketingQuery> = {}
): Promise<AdminMarketingListResult> {
  const page = query.page ?? 1;
  const limit = query.limit ?? 50;
  const skip = (page - 1) * limit;

  if (query.minimal) {
    const [items, total] = await Promise.all([
      prisma.marketing.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
        skip,
        take: limit,
        select: ADMIN_MARKETING_SELECT,
      }),
      prisma.marketing.count(),
    ]);

    return {
      items: items.map((m) => ({
        ...m,
        isNextRoulette: false,
        roulettePosition: null,
        performance: {
          totalLeads: 0,
          unitsSold: 0,
          totalActualRevenue: '0',
        },
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  const [allMarketings, perfRows, rrState] = await Promise.all([
    prisma.marketing.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      select: ADMIN_MARKETING_SELECT,
    }),
    prisma.$queryRaw<MarketingPerfRow[]>`
      SELECT
        m."id" AS "marketingId",
        COALESCE(l."totalLeads", 0)::bigint AS "totalLeads",
        COALESCE(s."unitsSold", 0)::bigint AS "unitsSold",
        COALESCE(s."totalActualRevenue", 0)::DECIMAL(15,0) AS "totalActualRevenue"
      FROM "Marketing" m
      LEFT JOIN (
        SELECT "marketingId", COUNT(*)::bigint AS "totalLeads"
        FROM "LeadNotification"
        WHERE "marketingId" IS NOT NULL
        GROUP BY "marketingId"
      ) l ON l."marketingId" = m."id"
      LEFT JOIN (
        SELECT
          "marketingId",
          COUNT(*)::bigint AS "unitsSold",
          COALESCE(SUM("actualSellingPrice"), 0)::DECIMAL(15,0) AS "totalActualRevenue"
        FROM "SalesRecord"
        WHERE "marketingId" IS NOT NULL
          AND "status" = 'COMPLETED'
        GROUP BY "marketingId"
      ) s ON s."marketingId" = m."id"
    `,
    prisma.roundRobinState.findUnique({
      where: { id: 1 },
      select: { lastMarketingId: true },
    }),
  ]);

  const eligibleCandidates = allMarketings.filter((m) => m.isActive && m.status === 'ACTIVE');
  const lastMarketingFallback = rrState?.lastMarketingId
    ? allMarketings.find((m) => m.id === rrState.lastMarketingId) ?? null
    : null;
  const queueMap = computeRoundRobinQueue(
    eligibleCandidates,
    rrState?.lastMarketingId,
    lastMarketingFallback
  );

  const perfMap = new Map<
    string,
    { totalLeads: number; unitsSold: number; totalActualRevenue: string }
  >();
  for (const row of perfRows) {
    perfMap.set(row.marketingId, {
      totalLeads: Number(row.totalLeads),
      unitsSold: Number(row.unitsSold),
      totalActualRevenue: formatDecimalToString(row.totalActualRevenue),
    });
  }

  const total = allMarketings.length;
  const pagedMarketings = allMarketings.slice(skip, skip + limit);

  const items = pagedMarketings.map((m) => {
    const perf = perfMap.get(m.id);
    const queueInfo = queueMap.get(m.id);
    return {
      ...m,
      isNextRoulette: queueInfo?.isNextRoulette ?? false,
      roulettePosition: queueInfo?.roulettePosition ?? null,
      performance: {
        totalLeads: perf?.totalLeads ?? 0,
        unitsSold: perf?.unitsSold ?? 0,
        totalActualRevenue: perf?.totalActualRevenue ?? '0',
      },
    };
  });

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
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

export async function reorderMarketings(
  input: ReorderMarketingsBody,
  actor: AuthenticatedAdmin
): Promise<{ updatedCount: number }> {
  return prisma.$transaction(async (tx) => {
    const targetIds = input.items.map((item) => item.id);
    const existingRows = await tx.marketing.findMany({
      where: { id: { in: targetIds } },
      select: { id: true, name: true, sortOrder: true },
    });

    if (existingRows.length !== targetIds.length) {
      throw new AppError('Sebagian data marketing tidak ditemukan', 404, 'MARKETING_NOT_FOUND');
    }

    const existingMap = new Map(existingRows.map((row) => [row.id, row]));
    const changes: Array<{
      id: string;
      name: string;
      fromSortOrder: number;
      toSortOrder: number;
    }> = [];

    for (const item of input.items) {
      const current = existingMap.get(item.id)!;
      if (current.sortOrder !== item.sortOrder) {
        await tx.marketing.update({
          where: { id: item.id },
          data: { sortOrder: item.sortOrder },
        });
        changes.push({
          id: item.id,
          name: current.name,
          fromSortOrder: current.sortOrder,
          toSortOrder: item.sortOrder,
        });
      }
    }

    if (changes.length > 0) {
      await recordAuditLog(tx, {
        actorId: actor.id,
        actorName: actor.name,
        action: 'MARKETING_REORDERED',
        entity: 'Marketing',
        entityId: changes[0].id,
        beforeData: {
          items: changes.map((c) => ({
            id: c.id,
            name: c.name,
            sortOrder: c.fromSortOrder,
          })),
        },
        afterData: {
          items: changes.map((c) => ({
            id: c.id,
            name: c.name,
            sortOrder: c.toSortOrder,
          })),
        },
      });
    }

    return { updatedCount: changes.length };
  });
}
