import { Router } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import { changePassword, getCsrfToken, login, logout, me } from '../controllers/auth.controller';
import { requireAdminAuth } from '../middlewares/auth.middleware';
import { requireCsrfForMutations } from '../middlewares/csrf.middleware';
import { loginRateLimiter } from '../middlewares/rateLimit.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { changePasswordBodySchema, loginBodySchema } from '../validators/auth.validator';

export interface AuthRouterOptions {
  loginLimiter?: RateLimitRequestHandler;
}

export function createAuthRouter(options: AuthRouterOptions = {}): Router {
  const router = Router();
  const limiter = options.loginLimiter ?? loginRateLimiter;

  router.get('/csrf-token', getCsrfToken);
  router.post('/login', limiter, validateRequest({ body: loginBodySchema }), login);
  router.post('/logout', requireAdminAuth, requireCsrfForMutations, logout);
  router.get('/me', requireAdminAuth, me);
  router.put(
    '/change-password',
    requireAdminAuth,
    requireCsrfForMutations,
    validateRequest({ body: changePasswordBodySchema }),
    changePassword
  );

  return router;
}

export default createAuthRouter();
