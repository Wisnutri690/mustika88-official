import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import * as settingsService from '../services/settings.service';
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
