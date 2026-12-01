import { NextFunction, Request, Response } from 'express';
import * as leadService from '../services/lead.service';
import type {
  AdminNotificationsQuery,
  CreateWhatsappLeadBody,
} from '../validators/lead.validator';

export async function createPublicWhatsappLead(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idempotencyKey = req.get('idempotency-key');
    const body = req.body as CreateWhatsappLeadBody;
    const result = await leadService.createPublicWhatsappLead(idempotencyKey, body);
    const statusCode = result.isIdempotentReplay ? 200 : 201;
    res.status(statusCode).json({
      success: true,
      data: {
        lead: result.lead,
        isIdempotentReplay: result.isIdempotentReplay,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getUnreadNotificationCount(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const unreadCount = await leadService.getUnreadNotificationCount();
    res.status(200).json({ success: true, data: { unreadCount } });
  } catch (err) {
    next(err);
  }
}

export async function listAdminNotifications(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as AdminNotificationsQuery;
    const result = await leadService.listAdminNotifications(query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationAsRead(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const notification = await leadService.markNotificationAsRead(req.params.id);
    res.status(200).json({ success: true, data: { notification } });
  } catch (err) {
    next(err);
  }
}
