import { NextFunction, Request, Response } from 'express';
import * as dashboardService from '../services/dashboard.service';

export async function getDashboardOverview(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const overview = await dashboardService.getDashboardOverview();
    res.status(200).json({ success: true, data: overview });
  } catch (err) {
    next(err);
  }
}
