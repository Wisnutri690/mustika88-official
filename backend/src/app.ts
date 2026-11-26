import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import { env } from './config/env';
import healthRoute from './routes/health.route';
import { createAuthRouter } from './routes/auth.route';
import adminRouter from './routes/admin.route';
import { createPublicRouter } from './routes/public.route';
import { requireAdminAuth } from './middlewares/auth.middleware';
import { requireCsrfForMutations } from './middlewares/csrf.middleware';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';

export interface CreateAppOptions {
  loginLimiter?: RateLimitRequestHandler;
  publicLeadLimiter?: RateLimitRequestHandler;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();

  if (env.TRUST_PROXY) {
    app.set('trust proxy', 1);
  }

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.use('/api/health', healthRoute);
  app.use('/api/auth', createAuthRouter({ loginLimiter: options.loginLimiter }));
  app.use('/api/public', createPublicRouter({ publicLeadLimiter: options.publicLeadLimiter }));
  app.use('/api/admin', requireAdminAuth, requireCsrfForMutations, adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
