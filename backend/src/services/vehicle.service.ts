import { CleanupReason, Prisma, Vehicle, VehicleMedia } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatDecimalToString } from '../utils/decimal';
import { generateUniqueVehicleSlug } from '../utils/slug';
import type { AuthenticatedAdmin } from '../middlewares/auth.middleware';
import type {
  AdminVehicleQuery,
  CreateVehicleBody,
  PublicVehicleQuery,
  UpdateVehicleBody,
  UpdateVehicleStatusBody,
} from '../validators/vehicle.validator';
import { recordAuditLog } from './auditLog.service';
import { enqueueStorageCleanupJobs } from './storageCleanup.service';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface SerializedVehicle extends Omit<Vehicle, 'catalogPrice' | 'description' | 'specifications'> {
  catalogPrice: string;
  description?: string | null;
  specifications?: Prisma.JsonValue | null;
  media?: VehicleMedia[];
  primaryImageUrl?: string | null;
  mediaCount?: number;
}

const VEHICLE_LIST_SELECT = {
  id: true,
  name: true,
  slug: true,
  brand: true,
  model: true,
  year: true,
  category: true,
  condition: true,
  catalogPrice: true,
  status: true,
  isFeatured: true,
  isArchived: true,
  transmission: true,
  fuelType: true,
  mileage: true,
  color: true,
  engineCapacity: true,
  createdAt: true,
  updatedAt: true,
  media: {
    where: { type: 'IMAGE' as const },
    orderBy: [
      { isPrimary: 'desc' as const },
      { sortOrder: 'asc' as const },
      { createdAt: 'asc' as const },
    ],
    take: 1,
    select: {
      id: true,
      url: true,
      type: true,
      isPrimary: true,
      sortOrder: true,
    },
  },
  _count: {
    select: { media: true },
  },
} satisfies Prisma.VehicleSelect;

type VehicleListRow = Prisma.VehicleGetPayload<{ select: typeof VEHICLE_LIST_SELECT }>;

function serializeVehicleListRow(row: VehicleListRow): SerializedVehicle {
  const { catalogPrice, media, _count, ...rest } = row;
  return {
    ...rest,
    catalogPrice: formatDecimalToString(catalogPrice),
    primaryImageUrl: media[0]?.url ?? null,
    mediaCount: _count.media,
  };
}

export function serializeVehicle(
  vehicle: Vehicle & { media?: VehicleMedia[] }
): SerializedVehicle {
  const { catalogPrice, media, ...rest } = vehicle;
  const serialized: SerializedVehicle = {
    ...rest,
    catalogPrice: formatDecimalToString(catalogPrice),
  };

  if (media !== undefined) {
    serialized.media = media;
    const primary =
      media.find((item) => item.type === 'IMAGE' && item.isPrimary) ??
      media.find((item) => item.type === 'IMAGE');
    serialized.primaryImageUrl = primary?.url ?? null;
    serialized.mediaCount = media.length;
  }

  return serialized;
}

function resolveOrderBy(
  sort: 'newest' | 'oldest' | 'price_asc' | 'price_desc'
): Prisma.VehicleOrderByWithRelationInput[] {
  switch (sort) {
    case 'oldest':
      return [{ createdAt: 'asc' }];
    case 'price_asc':
      return [{ catalogPrice: 'asc' }, { createdAt: 'desc' }];
    case 'price_desc':
      return [{ catalogPrice: 'desc' }, { createdAt: 'desc' }];
    case 'newest':
    default:
      return [{ createdAt: 'desc' }];
  }
}

export async function listAdminVehicles(query: AdminVehicleQuery) {
  const where: Prisma.VehicleWhereInput = {
    ...(query.includeArchived ? {} : { isArchived: false }),
    ...(query.status ? { status: query.status } : {}),
    ...(query.category ? { category: { equals: query.category, mode: 'insensitive' } } : {}),
    ...(query.condition ? { condition: query.condition } : {}),
    ...(query.isFeatured !== undefined ? { isFeatured: query.isFeatured } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { brand: { contains: query.search, mode: 'insensitive' } },
            { model: { contains: query.search, mode: 'insensitive' } },
            { category: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    prisma.vehicle.findMany({
      where,
      orderBy: resolveOrderBy(query.sort),
      skip,
      take: query.limit,
      select: VEHICLE_LIST_SELECT,
    }),
    prisma.vehicle.count({ where }),
  ]);

  return {
    items: items.map(serializeVehicleListRow),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getAdminVehicleById(id: string) {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id },
    include: {
      media: {
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      },
      _count: {
        select: { salesRecords: true },
      },
    },
  });

  if (!vehicle) {
    throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
  }

  return {
    ...serializeVehicle(vehicle),
    salesCount: vehicle._count.salesRecords,
  };
}

export async function createVehicle(
  input: CreateVehicleBody,
  actor: AuthenticatedAdmin
): Promise<SerializedVehicle> {
  const created = await prisma.$transaction(async (tx) => {
    const slug = await generateUniqueVehicleSlug(tx, input.name);

    const vehicle = await tx.vehicle.create({
      data: {
        name: input.name,
        slug,
        brand: input.brand,
        model: input.model,
        year: input.year,
        category: input.category,
        condition: input.condition,
        catalogPrice: input.catalogPrice,
        status: input.status,
        isFeatured: input.isFeatured,
        transmission: input.transmission ?? null,
        fuelType: input.fuelType ?? null,
        mileage: input.mileage ?? null,
        color: input.color ?? null,
        engineCapacity: input.engineCapacity ?? null,
        description: input.description ?? null,
        specifications:
          input.specifications === undefined
            ? undefined
            : input.specifications === null
              ? Prisma.JsonNull
              : (input.specifications as Prisma.InputJsonValue),
      },
      include: {
        media: {
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    const serialized = serializeVehicle(vehicle);

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'VEHICLE_CREATED',
      entity: 'Vehicle',
      entityId: vehicle.id,
      afterData: {
        name: serialized.name,
        slug: serialized.slug,
        category: serialized.category,
        condition: serialized.condition,
        catalogPrice: serialized.catalogPrice,
        status: serialized.status,
      },
    });

    return serialized;
  });

  return created;
}

export async function updateVehicle(
  id: string,
  input: UpdateVehicleBody,
  actor: AuthenticatedAdmin
): Promise<SerializedVehicle> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${id} FOR UPDATE`;

    const existing = await tx.vehicle.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
    }

    if (existing.isArchived) {
      throw new AppError('Kendaraan yang diarsipkan tidak dapat diubah', 409, 'VEHICLE_ARCHIVED');
    }

    const updateData: Prisma.VehicleUpdateInput = {};
    if (input.name !== undefined) updateData.name = input.name;
    if (input.brand !== undefined) updateData.brand = input.brand;
    if (input.model !== undefined) updateData.model = input.model;
    if (input.year !== undefined) updateData.year = input.year;
    if (input.category !== undefined) updateData.category = input.category;
    if (input.condition !== undefined) updateData.condition = input.condition;
    if (input.catalogPrice !== undefined) updateData.catalogPrice = input.catalogPrice;
    if (input.isFeatured !== undefined) updateData.isFeatured = input.isFeatured;
    if (input.transmission !== undefined) updateData.transmission = input.transmission;
    if (input.fuelType !== undefined) updateData.fuelType = input.fuelType;
    if (input.mileage !== undefined) updateData.mileage = input.mileage;
    if (input.color !== undefined) updateData.color = input.color;
    if (input.engineCapacity !== undefined) updateData.engineCapacity = input.engineCapacity;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.specifications !== undefined) {
      updateData.specifications =
        input.specifications === null
          ? Prisma.JsonNull
          : (input.specifications as Prisma.InputJsonValue);
    }

    const updated = await tx.vehicle.update({
      where: { id },
      data: updateData,
      include: {
        media: {
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    const priceChanged =
      input.catalogPrice !== undefined &&
      formatDecimalToString(existing.catalogPrice) !== formatDecimalToString(updated.catalogPrice);

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: priceChanged ? 'VEHICLE_PRICE_UPDATED' : 'VEHICLE_UPDATED',
      entity: 'Vehicle',
      entityId: id,
      beforeData: {
        name: existing.name,
        brand: existing.brand,
        model: existing.model,
        year: existing.year,
        category: existing.category,
        condition: existing.condition,
        catalogPrice: formatDecimalToString(existing.catalogPrice),
        isFeatured: existing.isFeatured,
      },
      afterData: {
        name: updated.name,
        brand: updated.brand,
        model: updated.model,
        year: updated.year,
        category: updated.category,
        condition: updated.condition,
        catalogPrice: formatDecimalToString(updated.catalogPrice),
        isFeatured: updated.isFeatured,
      },
    });

    return serializeVehicle(updated);
  });
}

export async function updateVehicleStatus(
  id: string,
  input: UpdateVehicleStatusBody,
  actor: AuthenticatedAdmin
): Promise<SerializedVehicle> {
  if (input.status === 'SOLD') {
    throw new AppError(
      'Perubahan status ke SOLD wajib melalui endpoint Sales Closing dengan Actual Selling Price',
      400,
      'USE_SALES_CLOSING_WORKFLOW'
    );
  }

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${id} FOR UPDATE`;

    const existing = await tx.vehicle.findUnique({
      where: { id },
      select: VEHICLE_LIST_SELECT,
    });

    if (!existing) {
      throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
    }

    if (existing.isArchived) {
      throw new AppError('Kendaraan yang diarsipkan tidak dapat diubah statusnya', 409, 'VEHICLE_ARCHIVED');
    }

    if (existing.status === 'SOLD') {
      throw new AppError(
        'Kendaraan yang sudah SOLD tidak dapat diubah statusnya',
        409,
        'VEHICLE_ALREADY_SOLD'
      );
    }

    if (existing.status === input.status) {
      return serializeVehicleListRow(existing);
    }

    const updated = await tx.vehicle.update({
      where: { id },
      data: { status: input.status },
      select: VEHICLE_LIST_SELECT,
    });

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'VEHICLE_STATUS_UPDATED',
      entity: 'Vehicle',
      entityId: id,
      beforeData: { status: existing.status },
      afterData: { status: updated.status },
    });

    return serializeVehicleListRow(updated);
  });
}

export interface DeleteVehicleResult {
  action: 'ARCHIVED' | 'DELETED';
  vehicleId: string;
  enqueuedCleanupCount: number;
}

export async function deleteOrArchiveVehicle(
  id: string,
  actor: AuthenticatedAdmin
): Promise<DeleteVehicleResult> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${id} FOR UPDATE`;

    const existing = await tx.vehicle.findUnique({
      where: { id },
      include: {
        media: {
          select: { id: true, storagePath: true },
        },
        _count: {
          select: { salesRecords: true },
        },
      },
    });

    if (!existing) {
      throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
    }

    if (existing._count.salesRecords > 0) {
      if (!existing.isArchived) {
        await tx.vehicle.update({
          where: { id },
          data: { isArchived: true },
        });

        await recordAuditLog(tx, {
          actorId: actor.id,
          actorName: actor.name,
          action: 'VEHICLE_ARCHIVED',
          entity: 'Vehicle',
          entityId: id,
          beforeData: { isArchived: false, status: existing.status },
          afterData: { isArchived: true, status: existing.status },
        });
      }

      return {
        action: 'ARCHIVED',
        vehicleId: id,
        enqueuedCleanupCount: 0,
      };
    }

    const storagePaths = existing.media.map((m) => m.storagePath);

    await tx.leadNotification.updateMany({
      where: { vehicleId: id },
      data: { vehicleId: null },
    });
    await tx.vehicleMedia.deleteMany({ where: { vehicleId: id } });
    await tx.vehicle.delete({ where: { id } });

    const enqueuedCleanupCount = await enqueueStorageCleanupJobs(
      tx,
      storagePaths,
      CleanupReason.VEHICLE_DELETED
    );

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'VEHICLE_DELETED',
      entity: 'Vehicle',
      entityId: id,
      beforeData: {
        name: existing.name,
        slug: existing.slug,
        status: existing.status,
        catalogPrice: formatDecimalToString(existing.catalogPrice),
        mediaCount: existing.media.length,
      },
    });

    return {
      action: 'DELETED',
      vehicleId: id,
      enqueuedCleanupCount,
    };
  });
}

export async function listPublicVehicles(query: PublicVehicleQuery) {
  const allowedStatuses: Array<'AVAILABLE' | 'BOOKING' | 'SOLD'> = query.featured
    ? query.status && query.status !== 'AVAILABLE'
      ? []
      : ['AVAILABLE']
    : query.status
      ? [query.status]
      : ['AVAILABLE', 'BOOKING', 'SOLD'];

  const where: Prisma.VehicleWhereInput = {
    isArchived: false,
    status: { in: allowedStatuses },
    ...(query.category ? { category: { equals: query.category, mode: 'insensitive' } } : {}),
    ...(query.condition ? { condition: query.condition } : {}),
    ...(query.featured !== undefined ? { isFeatured: query.featured } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { brand: { contains: query.search, mode: 'insensitive' } },
            { model: { contains: query.search, mode: 'insensitive' } },
            { category: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.limit;

  // VehicleStatus enum order: DRAFT < AVAILABLE < BOOKING < SOLD.
  // Sorting by status ASC ensures AVAILABLE always appears first and SOLD drops to the bottom.
  const publicOrderBy: Prisma.VehicleOrderByWithRelationInput[] = [
    { status: 'asc' },
    ...resolveOrderBy(query.sort),
  ];

  const [items, total] = await Promise.all([
    prisma.vehicle.findMany({
      where,
      orderBy: publicOrderBy,
      skip,
      take: query.limit,
      select: VEHICLE_LIST_SELECT,
    }),
    prisma.vehicle.count({ where }),
  ]);

  return {
    items: items.map(serializeVehicleListRow),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getPublicVehicleByIdOrSlug(idOrSlug: string): Promise<SerializedVehicle> {
  const isUuid = UUID_REGEX.test(idOrSlug);

  const vehicle = await prisma.vehicle.findFirst({
    where: {
      isArchived: false,
      status: { in: ['AVAILABLE', 'BOOKING', 'SOLD'] },
      OR: isUuid ? [{ id: idOrSlug }, { slug: idOrSlug }] : [{ slug: idOrSlug }],
    },
    include: {
      media: {
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      },
    },
  });

  if (!vehicle) {
    throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
  }

  return serializeVehicle(vehicle);
}
