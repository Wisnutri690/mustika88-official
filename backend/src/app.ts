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

  if (env.TRUST_PROXY || Boolean(process.env.VERCEL)) {
    app.set('trust proxy', 1);
  }

  const allowedOrigins = new Set<string>();
  const addOrigins = (val: string | undefined) => {
    if (!val) return;
    val.split(',').map(s => s.trim()).filter(Boolean).forEach(orig => {
      allowedOrigins.add(orig.replace(/\/+$/, ''));
    });
  };
  addOrigins(env.CORS_ORIGIN);
  addOrigins(env.FRONTEND_URL);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
        if (!origin) {
          return callback(null, true);
        }
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.has('*') || allowedOrigins.has(normalized)) {
          return callback(null, true);
        }
        // In preview environments on Vercel, allow *.vercel.app if configured or frontend domain
        if (origin.endsWith('.vercel.app')) {
          return callback(null, true);
        }
        return callback(new Error(`CORS policy does not allow access from origin: ${origin}`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Requested-With'],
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
