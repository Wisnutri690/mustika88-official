import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import {
  ALLOWED_LOGO_MIME_TYPES,
  validateUploadedLogoFile,
} from '../middlewares/upload.middleware';
import * as settingsService from '../services/settings.service';
import { getStorageProvider } from '../services/storage';
import type { UpdateSettingsBody } from '../validators/settings.validator';

export async function getPublicSettings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const settings = await settingsService.getWebsiteSetting();
    res.status(200).json({ success: true, data: { settings } });
  } catch (err) {
    next(err);
  }
}

export async function getAdminSettings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const settings = await settingsService.getWebsiteSetting();
    res.status(200).json({ success: true, data: { settings } });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminSettings(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as UpdateSettingsBody;
    const settings = await settingsService.updateWebsiteSetting(body, req.admin);
    res.status(200).json({ success: true, data: { settings } });
  } catch (err) {
    next(err);
  }
}

export async function uploadAdminLogo(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const file = validateUploadedLogoFile(req.file);
    const ext = ALLOWED_LOGO_MIME_TYPES.get(file.mimetype) ?? 'bin';
    const uploaded = await getStorageProvider().uploadFile({
      path: `settings/logo-${crypto.randomUUID()}.${ext}`,
      buffer: file.buffer,
      contentType: file.mimetype,
    });
    const settings = await settingsService.updateWebsiteLogo(uploaded.publicUrl, req.admin);
    res.status(200).json({ success: true, data: { settings, logoUrl: uploaded.publicUrl } });
  } catch (err) {
    next(err);
  }
}
