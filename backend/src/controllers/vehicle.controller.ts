import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import * as vehicleService from '../services/vehicle.service';
import type {
  AdminVehicleQuery,
  CreateVehicleBody,
  PublicVehicleQuery,
  UpdateVehicleBody,
  UpdateVehicleStatusBody,
} from '../validators/vehicle.validator';

export async function listAdminVehicles(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as AdminVehicleQuery;
    const result = await vehicleService.listAdminVehicles(query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getAdminVehicleById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const vehicle = await vehicleService.getAdminVehicleById(req.params.id);
    res.status(200).json({ success: true, data: { vehicle } });
  } catch (err) {
    next(err);
  }
}

export async function createVehicle(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as CreateVehicleBody;
    const vehicle = await vehicleService.createVehicle(body, req.admin);
    res.status(201).json({ success: true, data: { vehicle } });
  } catch (err) {
    next(err);
  }
}

export async function updateVehicle(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as UpdateVehicleBody;
    const vehicle = await vehicleService.updateVehicle(req.params.id, body, req.admin);
    res.status(200).json({ success: true, data: { vehicle } });
  } catch (err) {
    next(err);
  }
}

export async function updateVehicleStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const body = req.body as UpdateVehicleStatusBody;
    const vehicle = await vehicleService.updateVehicleStatus(req.params.id, body, req.admin);
    res.status(200).json({ success: true, data: { vehicle } });
  } catch (err) {
    next(err);
  }
}

export async function deleteOrArchiveVehicle(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const result = await vehicleService.deleteOrArchiveVehicle(req.params.id, req.admin);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function listPublicVehicles(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as PublicVehicleQuery;
    const result = await vehicleService.listPublicVehicles(query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getPublicVehicleByIdOrSlug(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const vehicle = await vehicleService.getPublicVehicleByIdOrSlug(req.params.idOrSlug);
    res.status(200).json({ success: true, data: { vehicle } });
  } catch (err) {
    next(err);
  }
}
