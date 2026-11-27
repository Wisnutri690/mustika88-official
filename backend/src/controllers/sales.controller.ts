import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import * as salesService from '../services/sales.service';
import type { MarkSoldBody, SalesQuery } from '../validators/sales.validator';

export async function markVehicleAsSold(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as MarkSoldBody;
    const result = await salesService.markVehicleAsSold(req.params.id, body, req.admin);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function listSales(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as SalesQuery;
    const result = await salesService.listSalesRecords(query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getSaleById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sale = await salesService.getSalesRecordById(req.params.id);
    res.status(200).json({ success: true, data: { sale } });
  } catch (err) {
    next(err);
  }
}

export async function deleteSale(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const result = await salesService.deleteSalesRecord(req.params.id, req.admin);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
