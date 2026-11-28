import crypto from 'crypto';
import { CleanupReason, VehicleMedia } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  validateUploadedImageFiles,
  validateUploadedVideoFile,
} from '../middlewares/upload.middleware';
import type { AuthenticatedAdmin } from '../middlewares/auth.middleware';
import type {
  CreateVideoBody,
  ReorderMediaBody,
  UpdateVideoBody,
} from '../validators/media.validator';
import { recordAuditLog } from './auditLog.service';
import { getStorageProvider } from './storage';
import { enqueueStorageCleanupJobs } from './storageCleanup.service';

export async function uploadVehicleImages(
  vehicleId: string,
  rawFiles: Express.Multer.File[] | undefined,
  actor: AuthenticatedAdmin
): Promise<VehicleMedia[]> {
  const files = validateUploadedImageFiles(rawFiles);

  const vehicleCheck = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    select: { id: true, isArchived: true },
  });

  if (!vehicleCheck) {
    throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
  }

  if (vehicleCheck.isArchived) {
    throw new AppError('Tidak dapat mengunggah media ke kendaraan yang diarsipkan', 409, 'VEHICLE_ARCHIVED');
  }

  const storage = getStorageProvider();
  const uploadedItems: Array<{ storagePath: string; publicUrl: string }> = [];

  try {
    for (const file of files) {
      const ext = ALLOWED_IMAGE_MIME_TYPES.get(file.mimetype) ?? 'bin';
      const storagePath = `vehicles/${vehicleId}/${crypto.randomUUID()}.${ext}`;
      const result = await storage.uploadFile({
        path: storagePath,
        buffer: file.buffer,
        contentType: file.mimetype,
      });
      uploadedItems.push(result);
    }

    const createdMedia = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${vehicleId} FOR UPDATE`;

      const lockedVehicle = await tx.vehicle.findUnique({
        where: { id: vehicleId },
        select: { id: true, isArchived: true },
      });

      if (!lockedVehicle || lockedVehicle.isArchived) {
        throw new AppError('Kendaraan tidak tersedia untuk penambahan media', 409, 'VEHICLE_UNAVAILABLE');
      }

      const existingImages = await tx.vehicleMedia.findMany({
        where: { vehicleId, type: 'IMAGE' },
        select: { isPrimary: true, sortOrder: true },
      });

      const hasPrimaryImage = existingImages.some((img) => img.isPrimary);
      const maxExistingSort = await tx.vehicleMedia.aggregate({
        where: { vehicleId },
        _max: { sortOrder: true },
      });
      const baseSortOrder = (maxExistingSort._max.sortOrder ?? -1) + 1;

      const inserted: VehicleMedia[] = [];
      for (let i = 0; i < uploadedItems.length; i++) {
        const item = uploadedItems[i];
        const media = await tx.vehicleMedia.create({
          data: {
            vehicleId,
            type: 'IMAGE',
            url: item.publicUrl,
            storagePath: item.storagePath,
            isPrimary: !hasPrimaryImage && i === 0,
            sortOrder: baseSortOrder + i,
          },
        });
        inserted.push(media);
      }

      await recordAuditLog(tx, {
        actorId: actor.id,
        actorName: actor.name,
        action: 'VEHICLE_IMAGES_UPLOADED',
        entity: 'Vehicle',
        entityId: vehicleId,
        afterData: {
          uploadedCount: inserted.length,
          mediaIds: inserted.map((m) => m.id),
        },
      });

      return inserted;
    });

    return createdMedia;
  } catch (err) {
    if (uploadedItems.length > 0) {
      await enqueueStorageCleanupJobs(
        prisma,
        uploadedItems.map((i) => i.storagePath),
        CleanupReason.UPLOAD_ROLLBACK
      ).catch((cleanupErr) => {
        console.error('[StorageRollbackError] Failed to enqueue UPLOAD_ROLLBACK:', cleanupErr);
      });
    }
    throw err;
  }
}

export async function reorderVehicleMedia(
  vehicleId: string,
  input: ReorderMediaBody,
  actor: AuthenticatedAdmin
): Promise<VehicleMedia[]> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${vehicleId} FOR UPDATE`;

    const vehicle = await tx.vehicle.findUnique({
      where: { id: vehicleId },
      select: { id: true, isArchived: true },
    });

    if (!vehicle) {
      throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
    }

    if (vehicle.isArchived) {
      throw new AppError('Kendaraan yang diarsipkan tidak dapat diubah medianya', 409, 'VEHICLE_ARCHIVED');
    }

    const existingMedia = await tx.vehicleMedia.findMany({
      where: { vehicleId },
      select: { id: true },
    });
    const existingSet = new Set(existingMedia.map((m) => m.id));

    for (const mediaId of input.orderedMediaIds) {
      if (!existingSet.has(mediaId)) {
        throw new AppError(
          `Media ${mediaId} tidak ditemukan pada kendaraan ini`,
          400,
          'INVALID_MEDIA_ORDER'
        );
      }
    }

    for (let i = 0; i < input.orderedMediaIds.length; i++) {
      await tx.vehicleMedia.update({
        where: { id: input.orderedMediaIds[i] },
        data: { sortOrder: i },
      });
    }

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'VEHICLE_MEDIA_REORDERED',
      entity: 'Vehicle',
      entityId: vehicleId,
      afterData: { orderedMediaIds: input.orderedMediaIds },
    });

    return tx.vehicleMedia.findMany({
      where: { vehicleId },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  });
}

export async function setPrimaryVehicleImage(
  vehicleId: string,
  mediaId: string,
  actor: AuthenticatedAdmin
): Promise<VehicleMedia> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${vehicleId} FOR UPDATE`;

    const vehicle = await tx.vehicle.findUnique({
      where: { id: vehicleId },
      select: { id: true, isArchived: true },
    });

    if (!vehicle) {
      throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
    }

    if (vehicle.isArchived) {
      throw new AppError('Kendaraan yang diarsipkan tidak dapat diubah medianya', 409, 'VEHICLE_ARCHIVED');
    }

    const target = await tx.vehicleMedia.findFirst({
      where: { id: mediaId, vehicleId },
    });

    if (!target) {
      throw new AppError('Media kendaraan tidak ditemukan', 404, 'MEDIA_NOT_FOUND');
    }

    if (target.type !== 'IMAGE') {
      throw new AppError('Hanya media bertipe IMAGE yang dapat dijadikan primary', 400, 'INVALID_MEDIA_TYPE');
    }

    await tx.vehicleMedia.updateMany({
      where: {
        vehicleId,
        type: 'IMAGE',
        isPrimary: true,
      },
      data: { isPrimary: false },
    });

    const updated = await tx.vehicleMedia.update({
      where: { id: mediaId },
      data: { isPrimary: true },
    });

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'VEHICLE_PRIMARY_IMAGE_UPDATED',
      entity: 'VehicleMedia',
      entityId: mediaId,
      afterData: { vehicleId, isPrimary: true },
    });

    return updated;
  });
}

export async function addVehicleVideo(
  vehicleId: string,
  input: CreateVideoBody,
  actor: AuthenticatedAdmin
): Promise<VehicleMedia> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${vehicleId} FOR UPDATE`;

    const vehicle = await tx.vehicle.findUnique({
      where: { id: vehicleId },
      select: { id: true, isArchived: true },
    });

    if (!vehicle) {
      throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
    }

    if (vehicle.isArchived) {
      throw new AppError('Kendaraan yang diarsipkan tidak dapat diubah medianya', 409, 'VEHICLE_ARCHIVED');
    }

    let sortOrder = input.sortOrder;
    if (sortOrder === undefined) {
      const agg = await tx.vehicleMedia.aggregate({
        where: { vehicleId },
        _max: { sortOrder: true },
      });
      sortOrder = (agg._max.sortOrder ?? -1) + 1;
    }

    const created = await tx.vehicleMedia.create({
      data: {
        vehicleId,
        type: 'VIDEO',
        url: input.url,
        storagePath: null,
        isPrimary: false,
        sortOrder,
      },
    });

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'VEHICLE_VIDEO_ADDED',
      entity: 'VehicleMedia',
      entityId: created.id,
      afterData: { vehicleId, url: created.url, sortOrder: created.sortOrder },
    });

    return created;
  });
}

export async function uploadVehicleVideo(
  vehicleId: string,
  rawFile: Express.Multer.File | undefined,
  actor: AuthenticatedAdmin
): Promise<VehicleMedia> {
  const file = validateUploadedVideoFile(rawFile);

  const vehicleCheck = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    select: { id: true, isArchived: true },
  });

  if (!vehicleCheck) {
    throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
  }

  if (vehicleCheck.isArchived) {
    throw new AppError('Tidak dapat mengunggah media ke kendaraan yang diarsipkan', 409, 'VEHICLE_ARCHIVED');
  }

  const ext = ALLOWED_VIDEO_MIME_TYPES.get(file.mimetype) ?? 'mp4';
  const storagePath = `vehicles/videos/${vehicleId}/${crypto.randomUUID()}.${ext}`;
  const uploaded = await getStorageProvider().uploadFile({
    path: storagePath,
    buffer: file.buffer,
    contentType: file.mimetype,
  });

  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${vehicleId} FOR UPDATE`;

      const lockedVehicle = await tx.vehicle.findUnique({
        where: { id: vehicleId },
        select: { id: true, isArchived: true },
      });

      if (!lockedVehicle || lockedVehicle.isArchived) {
        throw new AppError('Kendaraan tidak tersedia untuk penambahan video', 409, 'VEHICLE_UNAVAILABLE');
      }

      const agg = await tx.vehicleMedia.aggregate({
        where: { vehicleId },
        _max: { sortOrder: true },
      });
      const sortOrder = (agg._max.sortOrder ?? -1) + 1;

      const created = await tx.vehicleMedia.create({
        data: {
          vehicleId,
          type: 'VIDEO',
          url: uploaded.publicUrl,
          storagePath: uploaded.storagePath,
          isPrimary: false,
          sortOrder,
        },
      });

      await recordAuditLog(tx, {
        actorId: actor.id,
        actorName: actor.name,
        action: 'VEHICLE_VIDEO_UPLOADED',
        entity: 'VehicleMedia',
        entityId: created.id,
        afterData: {
          vehicleId,
          url: created.url,
          storagePath: created.storagePath,
          sortOrder: created.sortOrder,
        },
      });

      return created;
    });
  } catch (err) {
    await enqueueStorageCleanupJobs(
      prisma,
      [uploaded.storagePath],
      CleanupReason.UPLOAD_ROLLBACK
    ).catch((cleanupErr) => {
      console.error('[StorageRollbackError] Failed to enqueue video UPLOAD_ROLLBACK:', cleanupErr);
    });
    throw err;
  }
}

export async function updateVehicleVideo(
  vehicleId: string,
  mediaId: string,
  input: UpdateVideoBody,
  actor: AuthenticatedAdmin
): Promise<VehicleMedia> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.vehicleMedia.findFirst({
      where: { id: mediaId, vehicleId },
    });

    if (!existing) {
      throw new AppError('Media kendaraan tidak ditemukan', 404, 'MEDIA_NOT_FOUND');
    }

    if (existing.type !== 'VIDEO') {
      throw new AppError('Endpoint ini hanya untuk memperbarui media bertipe VIDEO', 400, 'INVALID_MEDIA_TYPE');
    }

    const updated = await tx.vehicleMedia.update({
      where: { id: mediaId },
      data: {
        ...(input.url !== undefined ? { url: input.url } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    });

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'VEHICLE_VIDEO_UPDATED',
      entity: 'VehicleMedia',
      entityId: mediaId,
      beforeData: { url: existing.url, sortOrder: existing.sortOrder },
      afterData: { url: updated.url, sortOrder: updated.sortOrder },
    });

    return updated;
  });
}

export interface DeleteMediaResult {
  deletedMediaId: string;
  promotedPrimaryMediaId: string | null;
  enqueuedCleanupCount: number;
}

export async function deleteVehicleMedia(
  vehicleId: string,
  mediaId: string,
  actor: AuthenticatedAdmin
): Promise<DeleteMediaResult> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${vehicleId} FOR UPDATE`;

    const existing = await tx.vehicleMedia.findFirst({
      where: { id: mediaId, vehicleId },
    });

    if (!existing) {
      throw new AppError('Media kendaraan tidak ditemukan', 404, 'MEDIA_NOT_FOUND');
    }

    await tx.vehicleMedia.delete({ where: { id: mediaId } });

    let promotedPrimaryMediaId: string | null = null;

    if (existing.type === 'IMAGE' && existing.isPrimary) {
      const nextPrimaryCandidate = await tx.vehicleMedia.findFirst({
        where: { vehicleId, type: 'IMAGE' },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      });

      if (nextPrimaryCandidate) {
        await tx.vehicleMedia.update({
          where: { id: nextPrimaryCandidate.id },
          data: { isPrimary: true },
        });
        promotedPrimaryMediaId = nextPrimaryCandidate.id;
      }
    }

    const enqueuedCleanupCount = await enqueueStorageCleanupJobs(
      tx,
      [existing.storagePath],
      CleanupReason.MEDIA_DELETED
    );

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'VEHICLE_MEDIA_DELETED',
      entity: 'VehicleMedia',
      entityId: mediaId,
      beforeData: {
        vehicleId,
        type: existing.type,
        url: existing.url,
        storagePath: existing.storagePath,
        isPrimary: existing.isPrimary,
      },
      afterData: {
        promotedPrimaryMediaId,
        enqueuedCleanupCount,
      },
    });

    return {
      deletedMediaId: mediaId,
      promotedPrimaryMediaId,
      enqueuedCleanupCount,
    };
  });
}
