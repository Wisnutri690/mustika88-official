import { Router } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import { createPublicWhatsappLead } from '../controllers/lead.controller';
import { publicLeadRateLimiter } from '../middlewares/rateLimit.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { createWhatsappLeadBodySchema } from '../validators/lead.validator';

export interface PublicLeadRouterOptions {
  publicLeadLimiter?: RateLimitRequestHandler;
}

export function createPublicLeadRouter(options: PublicLeadRouterOptions = {}): Router {
  const router = Router();
  const limiter = options.publicLeadLimiter ?? publicLeadRateLimiter;

  router.post(
    '/whatsapp',
    limiter,
    validateRequest({ body: createWhatsappLeadBodySchema }),
    createPublicWhatsappLead
  );

  return router;
}

export default createPublicLeadRouter();
