import { Prisma, SalesRecord } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatDecimalToString, subtractRupiah } from '../utils/decimal';
import { getWibDayEndExclusiveUtc, getWibDayStartUtc } from '../utils/dateWib';
import type { AuthenticatedAdmin } from '../middlewares/auth.middleware';
import type { MarkSoldBody, SalesQuery } from '../validators/sales.validator';
import { recordAuditLog } from './auditLog.service';
import { serializeVehicle, type SerializedVehicle } from './vehicle.service';

export interface SerializedSalesRecord
  extends Omit<
    SalesRecord,
    'catalogPriceSnapshot' | 'actualSellingPrice' | 'negotiationDiff'
  > {
  catalogPriceSnapshot: string;
  actualSellingPrice: string;
  negotiationDiff: string;
}

export function serializeSalesRecord(record: SalesRecord): SerializedSalesRecord {
  const { catalogPriceSnapshot, actualSellingPrice, negotiationDiff, ...rest } = record;
  return {
    ...rest,
    catalogPriceSnapshot: formatDecimalToString(catalogPriceSnapshot),
    actualSellingPrice: formatDecimalToString(actualSellingPrice),
    negotiationDiff: formatDecimalToString(negotiationDiff),
  };
}

export interface MarkVehicleAsSoldResult {
  sale: SerializedSalesRecord;
  vehicle: SerializedVehicle;
}

export async function markVehicleAsSold(
  vehicleId: string,
  input: MarkSoldBody,
  actor: AuthenticatedAdmin
): Promise<MarkVehicleAsSoldResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      // Lock row Vehicle untuk mencegah race condition concurrent closing (PRD 11.6)
      await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${vehicleId} FOR UPDATE`;

      const vehicle = await tx.vehicle.findUnique({
        where: { id: vehicleId },
      });

      if (!vehicle) {
        throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
      }

      if (vehicle.isArchived) {
        throw new AppError(
          'Kendaraan yang diarsipkan tidak dapat dilakukan closing',
          409,
          'VEHICLE_ARCHIVED'
        );
      }

      if (vehicle.status === 'SOLD') {
        throw new AppError(
          'Kendaraan sudah berstatus SOLD',
          409,
          'VEHICLE_ALREADY_SOLD'
        );
      }

      if (vehicle.status === 'DRAFT') {
        throw new AppError(
          'Kendaraan berstatus DRAFT tidak dapat langsung di-closing sebelum dipublikasikan',
          409,
          'VEHICLE_DRAFT_CANNOT_BE_SOLD'
        );
      }

      const existingActiveSale = await tx.salesRecord.findFirst({
        where: { vehicleId, status: 'COMPLETED' },
        select: { id: true },
      });

      if (existingActiveSale) {
        throw new AppError(
          'Kendaraan sudah memiliki transaksi penjualan aktif',
          409,
          'VEHICLE_ALREADY_SOLD'
        );
      }

      const marketing = await tx.marketing.findUnique({
        where: { id: input.marketingId },
        select: { id: true, name: true, isActive: true },
      });

      if (!marketing) {
        throw new AppError('Marketing tidak ditemukan', 404, 'MARKETING_NOT_FOUND');
      }

      if (!marketing.isActive) {
        throw new AppError(
          'Marketing tidak aktif dan tidak dapat dipilih untuk closing penjualan',
          409,
          'MARKETING_INACTIVE'
        );
      }

      const catalogPriceSnapshot = formatDecimalToString(vehicle.catalogPrice);
      const actualSellingPrice = input.actualSellingPrice;
      const negotiationDiff = subtractRupiah(catalogPriceSnapshot, actualSellingPrice);

      const salesRecord = await tx.salesRecord.create({
        data: {
          vehicleId: vehicle.id,
          marketingId: marketing.id,
          closedByAdminId: actor.id,
          vehicleNameSnapshot: vehicle.name,
          vehicleBrandSnapshot: vehicle.brand,
          vehicleModelSnapshot: vehicle.model,
          vehicleYearSnapshot: vehicle.year,
          marketingNameSnapshot: marketing.name,
          catalogPriceSnapshot,
          actualSellingPrice,
          negotiationDiff,
          status: 'COMPLETED',
          buyerName: input.buyerName ?? null,
          paymentMethod: input.paymentMethod ?? null,
          notes: input.notes ?? null,
        },
      });

      const updatedVehicle = await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { status: 'SOLD' },
        include: {
          media: {
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          },
        },
      });

      await recordAuditLog(tx, {
        actorId: actor.id,
        actorName: actor.name,
        action: 'SALE_CLOSED',
        entity: 'SalesRecord',
        entityId: salesRecord.id,
        beforeData: {
          vehicleId: vehicle.id,
          vehicleStatus: vehicle.status,
          catalogPrice: catalogPriceSnapshot,
        },
        afterData: {
          salesRecordId: salesRecord.id,
          vehicleId: vehicle.id,
          vehicleStatus: updatedVehicle.status,
          marketingId: marketing.id,
          marketingNameSnapshot: marketing.name,
          catalogPriceSnapshot,
          actualSellingPrice,
          negotiationDiff,
        },
      });

      return {
        sale: serializeSalesRecord(salesRecord),
        vehicle: serializeVehicle(updatedVehicle),
      };
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      throw new AppError(
        'Kendaraan sudah memiliki transaksi penjualan aktif',
        409,
        'VEHICLE_ALREADY_SOLD'
      );
    }
    throw err;
  }
}

export async function listSalesRecords(query: SalesQuery) {
  const createdAtFilter: Prisma.DateTimeFilter = {};
  if (query.startDate) {
    createdAtFilter.gte = getWibDayStartUtc(query.startDate);
  }
  if (query.endDate) {
    createdAtFilter.lt = getWibDayEndExclusiveUtc(query.endDate);
  }

  const where: Prisma.SalesRecordWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.marketingId ? { marketingId: query.marketingId } : {}),
    ...(query.vehicleId ? { vehicleId: query.vehicleId } : {}),
    ...(query.startDate || query.endDate ? { createdAt: createdAtFilter } : {}),
  };

  const completedWhere: Prisma.SalesRecordWhereInput = {
    ...where,
    status: 'COMPLETED',
  };

  const skip = (query.page - 1) * query.limit;

  const [items, total, aggregate] = await Promise.all([
    prisma.salesRecord.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: query.limit,
    }),
    prisma.salesRecord.count({ where }),
    prisma.salesRecord.aggregate({
      where: completedWhere,
      _count: { id: true },
      _sum: {
        actualSellingPrice: true,
        catalogPriceSnapshot: true,
        negotiationDiff: true,
      },
    }),
  ]);

  return {
    items: items.map(serializeSalesRecord),
    summary: {
      totalUnitsSold: aggregate._count.id,
      totalActualRevenue: aggregate._sum.actualSellingPrice
        ? formatDecimalToString(aggregate._sum.actualSellingPrice)
        : '0',
      totalCatalogPrice: aggregate._sum.catalogPriceSnapshot
        ? formatDecimalToString(aggregate._sum.catalogPriceSnapshot)
        : '0',
      totalNegotiationDiff: aggregate._sum.negotiationDiff
        ? formatDecimalToString(aggregate._sum.negotiationDiff)
        : '0',
    },
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getSalesRecordById(id: string): Promise<SerializedSalesRecord> {
  const record = await prisma.salesRecord.findUnique({
    where: { id },
  });

  if (!record) {
    throw new AppError('Data penjualan tidak ditemukan', 404, 'SALE_NOT_FOUND');
  }

  return serializeSalesRecord(record);
}

export interface DeleteSaleResult {
  deletedId: string;
  vehicleId: string;
  revertedVehicleStatus: 'AVAILABLE' | null;
}

export async function deleteSalesRecord(
  id: string,
  actor: AuthenticatedAdmin
): Promise<DeleteSaleResult> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.salesRecord.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Data penjualan tidak ditemukan', 404, 'SALE_NOT_FOUND');
    }

    await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${existing.vehicleId} FOR UPDATE`;
    const vehicle = await tx.vehicle.findUnique({
      where: { id: existing.vehicleId },
      select: { id: true, status: true },
    });

    await tx.salesRecord.delete({ where: { id } });

    const remainingActiveSale = await tx.salesRecord.findFirst({
      where: { vehicleId: existing.vehicleId, status: 'COMPLETED' },
      select: { id: true },
    });

    let revertedVehicleStatus: 'AVAILABLE' | null = null;
    if (vehicle && vehicle.status === 'SOLD' && !remainingActiveSale) {
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { status: 'AVAILABLE' },
      });
      revertedVehicleStatus = 'AVAILABLE';
    }

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'SALE_DELETED',
      entity: 'SalesRecord',
      entityId: id,
      beforeData: {
        vehicleId: existing.vehicleId,
        marketingId: existing.marketingId,
        vehicleNameSnapshot: existing.vehicleNameSnapshot,
        marketingNameSnapshot: existing.marketingNameSnapshot,
        catalogPriceSnapshot: formatDecimalToString(existing.catalogPriceSnapshot),
        actualSellingPrice: formatDecimalToString(existing.actualSellingPrice),
        negotiationDiff: formatDecimalToString(existing.negotiationDiff),
      },
      ...(revertedVehicleStatus
        ? {
            afterData: {
              vehicleId: existing.vehicleId,
              vehicleStatus: revertedVehicleStatus,
            },
          }
        : {}),
    });

    return {
      deletedId: id,
      vehicleId: existing.vehicleId,
      revertedVehicleStatus,
    };
  });
}
