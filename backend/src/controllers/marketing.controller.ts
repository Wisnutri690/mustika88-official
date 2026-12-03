import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  validateUploadedImageFiles,
} from '../middlewares/upload.middleware';
import * as marketingService from '../services/marketing.service';
import { getStorageProvider } from '../services/storage';
import type {
  AdminMarketingQuery,
  CreateMarketingBody,
  ReorderMarketingsBody,
  UpdateMarketingBody,
  UpdateMarketingStatusBody,
} from '../validators/marketing.validator';

async function uploadMarketingPhotoIfPresent(
  file: Express.Multer.File | undefined
): Promise<string | undefined> {
  if (!file) {
    return undefined;
  }

  const [validated] = validateUploadedImageFiles([file]);
  const ext = ALLOWED_IMAGE_MIME_TYPES.get(validated.mimetype) ?? 'bin';
  const storagePath = `marketing/${crypto.randomUUID()}.${ext}`;
  const uploaded = await getStorageProvider().uploadFile({
    path: storagePath,
    buffer: validated.buffer,
    contentType: validated.mimetype,
  });

  return uploaded.publicUrl;
}

export async function listAdminMarketings(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as AdminMarketingQuery;
    const result = await marketingService.listAdminMarketings(query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function listPublicMarketings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const items = await marketingService.listPublicMarketings();
    res.status(200).json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function createMarketing(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as CreateMarketingBody;
    const uploadedPhotoUrl = await uploadMarketingPhotoIfPresent(req.file);
    const marketing = await marketingService.createMarketing(
      {
        ...body,
        ...(uploadedPhotoUrl !== undefined ? { photoUrl: uploadedPhotoUrl } : {}),
      },
      req.admin
    );
    res.status(201).json({ success: true, data: { marketing } });
  } catch (err) {
    next(err);
  }
}

export async function updateMarketing(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as UpdateMarketingBody;
    const uploadedPhotoUrl = await uploadMarketingPhotoIfPresent(req.file);
    const marketing = await marketingService.updateMarketing(
      req.params.id,
      {
        ...body,
        ...(uploadedPhotoUrl !== undefined ? { photoUrl: uploadedPhotoUrl } : {}),
      },
      req.admin
    );
    res.status(200).json({ success: true, data: { marketing } });
  } catch (err) {
    next(err);
  }
}

export async function updateMarketingStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as UpdateMarketingStatusBody;
    const marketing = await marketingService.updateMarketingStatus(req.params.id, body, req.admin);
    res.status(200).json({ success: true, data: { marketing } });
  } catch (err) {
    next(err);
  }
}

export async function deleteMarketing(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const result = await marketingService.deleteMarketing(req.params.id, req.admin);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function reorderMarketings(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as ReorderMarketingsBody;
    const result = await marketingService.reorderMarketings(body, req.admin);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
