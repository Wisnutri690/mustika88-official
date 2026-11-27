import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import * as marketingService from '../services/marketing.service';
import type {
  CreateMarketingBody,
  UpdateMarketingBody,
  UpdateMarketingStatusBody,
} from '../validators/marketing.validator';

export async function listAdminMarketings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const items = await marketingService.listAdminMarketings();
    res.status(200).json({ success: true, data: { items } });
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
    const marketing = await marketingService.createMarketing(body, req.admin);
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
    const marketing = await marketingService.updateMarketing(req.params.id, body, req.admin);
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
