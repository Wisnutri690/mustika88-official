import { LeadNotification, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatDecimalToString } from '../utils/decimal';
import {
  formatLeadCode,
  getWibDateKey,
  getWibDayEndExclusiveUtc,
  getWibDayStartUtc,
} from '../utils/dateWib';
import type {
  AdminNotificationsQuery,
  CreateWhatsappLeadBody,
} from '../validators/lead.validator';

export interface PublicMarketingSummary {
  id: string;
  name: string;
  photoUrl: string | null;
  bio: string | null;
}

interface InternalMarketingWithPhone extends PublicMarketingSummary {
  phone: string | null;
}

export interface PublicWhatsappLeadResponse {
  id: string;
  leadCode: string;
  assignmentType: string;
  leadSource: string;
  notificationStatus: string;
  vehicleId: string | null;
  vehicleNameSnapshot: string | null;
  vehicleCatalogPrice: string | null;
  assignedMarketing: PublicMarketingSummary | null;
  whatsappRedirectUrl: string;
  officialWhatsappNumber: string;
  createdAt: Date;
}

export interface CreateWhatsappLeadResult {
  isIdempotentReplay: boolean;
  lead: PublicWhatsappLeadResponse;
}

function normalizeWhatsappDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

function resolveTargetWhatsappNumber(
  marketingPhone: string | null | undefined,
  officialWhatsappNumber: string
): string {
  if (marketingPhone && normalizeWhatsappDigits(marketingPhone).length > 0) {
    return marketingPhone;
  }
  return officialWhatsappNumber;
}

export interface WhatsappVehicleDetails {
  name?: string | null;
  year?: number | null;
  catalogPrice?: string | null;
}

function formatRupiahText(value: string): string {
  const digits = formatDecimalToString(value);
  const isNegative = digits.startsWith('-');
  const unsigned = isNegative ? digits.slice(1) : digits;
  const formatted = unsigned.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNegative ? '-' : ''}Rp ${formatted}`;
}

export function buildWhatsappRedirectUrl(
  targetWhatsappNumber: string,
  leadCode: string,
  vehicle?: WhatsappVehicleDetails | null
): string {
  const waDigits = normalizeWhatsappDigits(targetWhatsappNumber);

  let message: string;
  if (vehicle?.name) {
    const unitLabel = vehicle.year ? `${vehicle.name} (${vehicle.year})` : vehicle.name;
    const priceSegment = vehicle.catalogPrice
      ? ` dengan harga katalog ${formatRupiahText(vehicle.catalogPrice)}`
      : '';
    message = `Halo Mustika 88, saya tertarik dengan unit ${unitLabel}${priceSegment}. Apakah unit ini masih tersedia? [Ref: ${leadCode}]`;
  } else {
    message = `Halo Mustika 88, saya ingin berkonsultasi mengenai ketersediaan unit di Mustika 88. [Ref: ${leadCode}]`;
  }

  return `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`;
}

function isIdempotencyKeyP2002(err: unknown): boolean {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002') {
    return false;
  }
  const target = err.meta?.target;
  if (Array.isArray(target)) {
    return target.includes('idempotencyKey');
  }
  if (typeof target === 'string') {
    return target.includes('idempotencyKey');
  }
  return false;
}

function serializePublicLead(
  lead: LeadNotification & {
    marketing?: InternalMarketingWithPhone | null;
    vehicle?: { year: number; catalogPrice: { toString(): string } } | null;
  },
  officialWhatsappNumber: string,
  overrideCatalogPrice?: string | null,
  overrideVehicleYear?: number | null
): PublicWhatsappLeadResponse {
  const vehicleCatalogPrice =
    overrideCatalogPrice !== undefined
      ? overrideCatalogPrice
      : lead.vehicle?.catalogPrice
        ? formatDecimalToString(lead.vehicle.catalogPrice)
        : null;

  const vehicleYear =
    overrideVehicleYear !== undefined
      ? overrideVehicleYear
      : (lead.vehicle?.year ?? null);

  const assignedMarketing: PublicMarketingSummary | null = lead.marketing
    ? {
        id: lead.marketing.id,
        name: lead.marketing.name,
        photoUrl: lead.marketing.photoUrl,
        bio: lead.marketing.bio,
      }
    : lead.marketingId && lead.marketingNameSnapshot
      ? {
          id: lead.marketingId,
          name: lead.marketingNameSnapshot,
          photoUrl: null,
          bio: null,
        }
      : null;

  const redirectTargetNumber = resolveTargetWhatsappNumber(
    lead.marketing?.phone,
    officialWhatsappNumber
  );

  return {
    id: lead.id,
    leadCode: lead.leadCode,
    assignmentType: lead.assignmentType,
    leadSource: lead.leadSource,
    notificationStatus: lead.notificationStatus,
    vehicleId: lead.vehicleId,
    vehicleNameSnapshot: lead.vehicleNameSnapshot,
    vehicleCatalogPrice,
    assignedMarketing,
    whatsappRedirectUrl: buildWhatsappRedirectUrl(
      redirectTargetNumber,
      lead.leadCode,
      lead.vehicleNameSnapshot
        ? {
            name: lead.vehicleNameSnapshot,
            year: vehicleYear,
            catalogPrice: vehicleCatalogPrice,
          }
        : null
    ),
    officialWhatsappNumber,
    createdAt: lead.createdAt,
  };
}

async function fetchExistingLeadByIdempotencyKey(
  idempotencyKey: string
): Promise<PublicWhatsappLeadResponse | null> {
  const [existing, setting] = await Promise.all([
    prisma.leadNotification.findUnique({
      where: { idempotencyKey },
      include: {
        marketing: {
          select: {
            id: true,
            name: true,
            phone: true,
            photoUrl: true,
            bio: true,
          },
        },
        vehicle: {
          select: {
            year: true,
            catalogPrice: true,
          },
        },
      },
    }),
    prisma.websiteSetting.findUnique({
      where: { id: 1 },
      select: { officialWhatsappNumber: true },
    }),
  ]);

  if (!existing) {
    return null;
  }

  return serializePublicLead(existing, setting?.officialWhatsappNumber ?? '');
}

export async function createPublicWhatsappLead(
  idempotencyKey: string | undefined,
  input: CreateWhatsappLeadBody
): Promise<CreateWhatsappLeadResult> {
  const trimmedKey = idempotencyKey?.trim();
  if (!trimmedKey) {
    throw new AppError(
      'Header Idempotency-Key wajib disertakan',
      400,
      'IDEMPOTENCY_KEY_REQUIRED'
    );
  }

  const fastReplay = await fetchExistingLeadByIdempotencyKey(trimmedKey);
  if (fastReplay) {
    return {
      isIdempotentReplay: true,
      lead: fastReplay,
    };
  }

  try {
    const createdLead = await prisma.$transaction(async (tx) => {
      const setting = await tx.websiteSetting.findUnique({
        where: { id: 1 },
        select: { officialWhatsappNumber: true },
      });

      if (!setting) {
        throw new AppError('Konfigurasi WhatsApp resmi perusahaan belum tersedia', 500, 'SETTINGS_NOT_FOUND');
      }

      // Lock RoundRobinState singleton id = 1 dalam transaksi (PRD 11.3)
      await tx.$executeRaw`
        INSERT INTO "RoundRobinState" ("id", "updatedAt")
        VALUES (1, NOW())
        ON CONFLICT ("id") DO NOTHING
      `;
      await tx.$queryRaw`SELECT "id" FROM "RoundRobinState" WHERE "id" = 1 FOR UPDATE`;
      const rrState = await tx.roundRobinState.findUnique({
        where: { id: 1 },
        select: { lastMarketingId: true },
      });

      let vehicleNameSnapshot: string | null = null;
      let vehicleYear: number | null = null;
      let vehicleCatalogPrice: string | null = null;

      if (input.vehicleId) {
        const vehicle = await tx.vehicle.findUnique({
          where: { id: input.vehicleId },
          select: {
            id: true,
            name: true,
            year: true,
            catalogPrice: true,
            status: true,
            isArchived: true,
          },
        });

        if (!vehicle || vehicle.isArchived) {
          throw new AppError('Kendaraan tidak ditemukan', 404, 'VEHICLE_NOT_FOUND');
        }

        if (vehicle.status !== 'AVAILABLE' && vehicle.status !== 'BOOKING') {
          throw new AppError(
            'Kendaraan ini sudah terjual atau belum dipublikasikan',
            409,
            'VEHICLE_NOT_AVAILABLE'
          );
        }

        vehicleNameSnapshot = vehicle.name;
        vehicleYear = vehicle.year;
        vehicleCatalogPrice = formatDecimalToString(vehicle.catalogPrice);
      }

      let selectedMarketing: InternalMarketingWithPhone;

      if (input.assignmentType === 'MANUAL_SELECTION') {
        const manualMarketing = await tx.marketing.findUnique({
          where: { id: input.marketingId! },
          select: {
            id: true,
            name: true,
            phone: true,
            photoUrl: true,
            bio: true,
            status: true,
            isActive: true,
          },
        });

        if (!manualMarketing) {
          throw new AppError('Marketing tidak ditemukan', 404, 'MARKETING_NOT_FOUND');
        }

        if (!manualMarketing.isActive || manualMarketing.status !== 'ACTIVE') {
          throw new AppError(
            'Marketing yang dipilih sedang tidak tersedia untuk menerima lead',
            409,
            'MARKETING_NOT_ELIGIBLE',
            { officialWhatsappNumber: setting.officialWhatsappNumber }
          );
        }

        selectedMarketing = {
          id: manualMarketing.id,
          name: manualMarketing.name,
          phone: manualMarketing.phone,
          photoUrl: manualMarketing.photoUrl,
          bio: manualMarketing.bio,
        };
      } else {
        const candidates = await tx.marketing.findMany({
          where: {
            isActive: true,
            status: 'ACTIVE',
          },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            name: true,
            phone: true,
            photoUrl: true,
            bio: true,
            sortOrder: true,
            createdAt: true,
          },
        });

        if (candidates.length === 0) {
          throw new AppError(
            'Tim marketing sedang tidak tersedia. Silakan hubungi nomor WhatsApp resmi perusahaan.',
            409,
            'NO_ACTIVE_MARKETING',
            { officialWhatsappNumber: setting.officialWhatsappNumber }
          );
        }

        let nextCandidate = candidates[0];

        if (rrState?.lastMarketingId) {
          const currentIndex = candidates.findIndex((c) => c.id === rrState.lastMarketingId);
          if (currentIndex !== -1) {
            nextCandidate = candidates[(currentIndex + 1) % candidates.length];
          } else {
            const lastMarketing = await tx.marketing.findUnique({
              where: { id: rrState.lastMarketingId },
              select: { id: true, sortOrder: true, createdAt: true },
            });

            if (lastMarketing) {
              const afterLast = candidates.find(
                (c) =>
                  c.sortOrder > lastMarketing.sortOrder ||
                  (c.sortOrder === lastMarketing.sortOrder &&
                    c.createdAt.getTime() > lastMarketing.createdAt.getTime()) ||
                  (c.sortOrder === lastMarketing.sortOrder &&
                    c.createdAt.getTime() === lastMarketing.createdAt.getTime() &&
                    c.id > lastMarketing.id)
              );
              if (afterLast) {
                nextCandidate = afterLast;
              }
            }
          }
        }

        await tx.roundRobinState.update({
          where: { id: 1 },
          data: { lastMarketingId: nextCandidate.id },
        });

        selectedMarketing = {
          id: nextCandidate.id,
          name: nextCandidate.name,
          phone: nextCandidate.phone,
          photoUrl: nextCandidate.photoUrl,
          bio: nextCandidate.bio,
        };
      }

      // DailySequence atomik berbasis tanggal Asia/Jakarta (PRD 11.5)
      const dateKey = getWibDateKey();
      const seqRows = await tx.$queryRaw<Array<{ lastSeq: number }>>`
        INSERT INTO "DailySequence" ("dateKey", "lastSeq", "updatedAt")
        VALUES (${dateKey}, 1, NOW())
        ON CONFLICT ("dateKey")
        DO UPDATE SET
          "lastSeq" = "DailySequence"."lastSeq" + 1,
          "updatedAt" = NOW()
        RETURNING "lastSeq"
      `;

      const sequenceNumber = Number(seqRows[0].lastSeq);
      const leadCode = formatLeadCode(dateKey, sequenceNumber);

      const resolvedCustomerPhone =
        input.customerPhone && input.customerPhone.trim().length > 0
          ? input.customerPhone.trim()
          : '-';

      // LeadNotification hanya menyimpan metadata (tanpa isi percakapan WA - PRD Section 8)
      const lead = await tx.leadNotification.create({
        data: {
          leadCode,
          idempotencyKey: trimmedKey,
          customerPhone: resolvedCustomerPhone,
          vehicleId: input.vehicleId ?? null,
          vehicleNameSnapshot,
          marketingId: selectedMarketing.id,
          marketingNameSnapshot: selectedMarketing.name,
          assignmentType: input.assignmentType,
          leadSource: input.leadSource,
          notificationStatus: 'PENDING',
          isRead: false,
        },
      });

      // Transactional Outbox Pattern: insert HermesOutbox dalam transaksi yang sama (PRD 12.2)
      await tx.hermesOutbox.create({
        data: {
          leadNotificationId: lead.id,
          leadCode: lead.leadCode,
          status: 'PENDING',
          payload: {
            leadCode: lead.leadCode,
            customerPhone: lead.customerPhone,
            vehicleId: lead.vehicleId,
            vehicleNameSnapshot: lead.vehicleNameSnapshot,
            vehicleCatalogPrice,
            marketingId: selectedMarketing.id,
            marketingNameSnapshot: selectedMarketing.name,
            assignmentType: lead.assignmentType,
            leadSource: lead.leadSource,
          },
        },
      });

      return serializePublicLead(
        {
          ...lead,
          marketing: selectedMarketing,
        },
        setting.officialWhatsappNumber,
        vehicleCatalogPrice,
        vehicleYear
      );
    });

    return {
      isIdempotentReplay: false,
      lead: createdLead,
    };
  } catch (err) {
    // Penanganan P2002 khusus untuk konflik idempotencyKey (PRD 11.4)
    if (isIdempotencyKeyP2002(err)) {
      const existingLead = await fetchExistingLeadByIdempotencyKey(trimmedKey);
      if (existingLead) {
        return {
          isIdempotentReplay: true,
          lead: existingLead,
        };
      }
    }
    throw err;
  }
}

export async function listAdminNotifications(query: AdminNotificationsQuery) {
  const createdAtFilter: Prisma.DateTimeFilter = {};
  if (query.startDate) {
    createdAtFilter.gte = getWibDayStartUtc(query.startDate);
  }
  if (query.endDate) {
    createdAtFilter.lt = getWibDayEndExclusiveUtc(query.endDate);
  }

  const where: Prisma.LeadNotificationWhereInput = {
    ...(query.marketingId ? { marketingId: query.marketingId } : {}),
    ...(query.vehicleId ? { vehicleId: query.vehicleId } : {}),
    ...(query.isRead !== undefined ? { isRead: query.isRead } : {}),
    ...(query.notificationStatus ? { notificationStatus: query.notificationStatus } : {}),
    ...(query.startDate || query.endDate ? { createdAt: createdAtFilter } : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [items, total, unreadCount] = await Promise.all([
    prisma.leadNotification.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: query.limit,
    }),
    prisma.leadNotification.count({ where }),
    prisma.leadNotification.count({ where: { isRead: false } }),
  ]);

  return {
    items,
    unreadCount,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function markNotificationAsRead(id: string): Promise<LeadNotification> {
  const existing = await prisma.leadNotification.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Notifikasi lead tidak ditemukan', 404, 'NOTIFICATION_NOT_FOUND');
  }

  if (existing.isRead) {
    return existing;
  }

  return prisma.leadNotification.update({
    where: { id },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });
}
