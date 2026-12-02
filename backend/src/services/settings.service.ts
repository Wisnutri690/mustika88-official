import { Prisma, WebsiteSetting } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import type { AuthenticatedAdmin } from '../middlewares/auth.middleware';
import type { UpdateSettingsBody } from '../validators/settings.validator';
import { recordAuditLog } from './auditLog.service';

export async function getWebsiteSetting(): Promise<WebsiteSetting> {
  const setting = await prisma.websiteSetting.findUnique({
    where: { id: 1 },
  });

  if (!setting) {
    throw new AppError('WebsiteSetting singleton (id=1) belum tersedia', 404, 'SETTINGS_NOT_FOUND');
  }

  return setting;
}

export async function updateWebsiteSetting(
  input: UpdateSettingsBody,
  actor: AuthenticatedAdmin
): Promise<WebsiteSetting> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.websiteSetting.findUnique({ where: { id: 1 } });
    if (!existing) {
      throw new AppError('WebsiteSetting singleton (id=1) belum tersedia', 404, 'SETTINGS_NOT_FOUND');
    }

    const updateData: Prisma.WebsiteSettingUpdateInput = {};
    if (input.companyName !== undefined) updateData.companyName = input.companyName;
    if (input.companyDescription !== undefined) {
      updateData.companyDescription = input.companyDescription;
    }
    if (input.companyLogoUrl !== undefined) updateData.companyLogoUrl = input.companyLogoUrl;
    if (input.officialWhatsappNumber !== undefined) {
      updateData.officialWhatsappNumber = input.officialWhatsappNumber;
    }
    if (input.showroomAddress !== undefined) updateData.showroomAddress = input.showroomAddress;
    if (input.googleMapsUrl !== undefined) updateData.googleMapsUrl = input.googleMapsUrl;
    if (input.googleMapsEmbedUrl !== undefined) {
      updateData.googleMapsEmbedUrl = input.googleMapsEmbedUrl;
    }
    if (input.operatingHours !== undefined) {
      updateData.operatingHours = input.operatingHours as Prisma.InputJsonValue;
    }
    if (input.contactPhone !== undefined) updateData.contactPhone = input.contactPhone;
    if (input.contactEmail !== undefined) updateData.contactEmail = input.contactEmail;
    if (input.websiteConfig !== undefined) {
      updateData.websiteConfig =
        input.websiteConfig === null
          ? Prisma.JsonNull
          : (input.websiteConfig as Prisma.InputJsonValue);
    }

    const updated = await tx.websiteSetting.update({
      where: { id: 1 },
      data: updateData,
    });

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'SETTINGS_UPDATED',
      entity: 'WebsiteSetting',
      entityId: '1',
      beforeData: {
        companyName: existing.companyName,
        officialWhatsappNumber: existing.officialWhatsappNumber,
        showroomAddress: existing.showroomAddress,
        contactPhone: existing.contactPhone,
        contactEmail: existing.contactEmail,
      },
      afterData: {
        companyName: updated.companyName,
        officialWhatsappNumber: updated.officialWhatsappNumber,
        showroomAddress: updated.showroomAddress,
        contactPhone: updated.contactPhone,
        contactEmail: updated.contactEmail,
      },
    });

    return updated;
  });
}

export async function updateWebsiteLogo(
  logoUrl: string,
  actor: AuthenticatedAdmin
): Promise<WebsiteSetting> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.websiteSetting.findUnique({ where: { id: 1 } });
    if (!existing) {
      throw new AppError('WebsiteSetting singleton (id=1) belum tersedia', 404, 'SETTINGS_NOT_FOUND');
    }

    const updated = await tx.websiteSetting.update({
      where: { id: 1 },
      data: { companyLogoUrl: logoUrl },
    });

    await recordAuditLog(tx, {
      actorId: actor.id,
      actorName: actor.name,
      action: 'SETTINGS_UPDATED',
      entity: 'WebsiteSetting',
      entityId: '1',
      beforeData: { companyLogoUrl: existing.companyLogoUrl },
      afterData: { companyLogoUrl: updated.companyLogoUrl },
    });

    return updated;
  });
}
