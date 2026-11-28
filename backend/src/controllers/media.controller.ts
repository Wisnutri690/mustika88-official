import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import * as mediaService from '../services/media.service';
import {
  createVideoBodySchema,
  type ReorderMediaBody,
  type UpdateVideoBody,
} from '../validators/media.validator';

export async function uploadImages(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const files = req.files as Express.Multer.File[] | undefined;
    const media = await mediaService.uploadVehicleImages(req.params.id, files, req.admin);
    res.status(201).json({ success: true, data: { media } });
  } catch (err) {
    next(err);
  }
}

export async function reorderMedia(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as ReorderMediaBody;
    const media = await mediaService.reorderVehicleMedia(req.params.id, body, req.admin);
    res.status(200).json({ success: true, data: { media } });
  } catch (err) {
    next(err);
  }
}

export async function setPrimaryImage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const media = await mediaService.setPrimaryVehicleImage(
      req.params.id,
      req.params.mediaId,
      req.admin
    );
    res.status(200).json({ success: true, data: { media } });
  } catch (err) {
    next(err);
  }
}

export async function addVideo(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    if (req.file || req.is('multipart/form-data')) {
      const media = await mediaService.uploadVehicleVideo(req.params.id, req.file, req.admin);
      res.status(201).json({ success: true, data: { media } });
      return;
    }

    const body = createVideoBodySchema.parse(req.body);
    const media = await mediaService.addVehicleVideo(req.params.id, body, req.admin);
    res.status(201).json({ success: true, data: { media } });
  } catch (err) {
    next(err);
  }
}

export async function updateVideo(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as UpdateVideoBody;
    const media = await mediaService.updateVehicleVideo(
      req.params.id,
      req.params.mediaId,
      body,
      req.admin
    );
    res.status(200).json({ success: true, data: { media } });
  } catch (err) {
    next(err);
  }
}

export async function deleteMedia(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const result = await mediaService.deleteVehicleMedia(
      req.params.id,
      req.params.mediaId,
      req.admin
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
