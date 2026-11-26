import { Router } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import publicVehicleRouter from './publicVehicle.route';
import publicMarketingRouter from './publicMarketing.route';
import publicSettingsRouter from './publicSettings.route';
import { createPublicLeadRouter } from './publicLead.route';

export interface PublicRouterOptions {
  publicLeadLimiter?: RateLimitRequestHandler;
}

export function createPublicRouter(options: PublicRouterOptions = {}): Router {
  const publicRouter = Router();

  publicRouter.use('/vehicles', publicVehicleRouter);
  publicRouter.use('/marketings', publicMarketingRouter);
  publicRouter.use('/settings', publicSettingsRouter);
  publicRouter.use('/leads', createPublicLeadRouter({ publicLeadLimiter: options.publicLeadLimiter }));

  return publicRouter;
}

export default createPublicRouter();
