import rateLimit, { RateLimitRequestHandler } from 'express-rate-limit';
import { env } from '../config/env';

function buildRateLimiter(
  max: number,
  windowMs: number,
  message: string
): RateLimitRequestHandler {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message,
        },
      });
    },
  });
}

export function createLoginRateLimiter(
  max: number = env.LOGIN_RATE_LIMIT_MAX,
  windowMs: number = env.RATE_LIMIT_WINDOW_MS
): RateLimitRequestHandler {
  return buildRateLimiter(
    max,
    windowMs,
    'Terlalu banyak percobaan login. Silakan coba lagi beberapa saat lagi.'
  );
}

export function createPublicLeadRateLimiter(
  max: number = env.LEAD_RATE_LIMIT_MAX,
  windowMs: number = env.RATE_LIMIT_WINDOW_MS
): RateLimitRequestHandler {
  return buildRateLimiter(
    max,
    windowMs,
    'Terlalu banyak permintaan kontak WhatsApp. Silakan coba lagi beberapa saat lagi.'
  );
}

export const loginRateLimiter = createLoginRateLimiter();
export const publicLeadRateLimiter = createPublicLeadRateLimiter();
