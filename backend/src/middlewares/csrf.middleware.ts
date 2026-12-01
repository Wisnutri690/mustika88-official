import crypto from 'crypto';
import { CookieOptions, NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function signNonce(nonce: string): string {
  return crypto
    .createHmac('sha256', env.EFFECTIVE_CSRF_SECRET)
    .update(nonce)
    .digest('hex');
}

export function generateCsrfToken(): string {
  const nonce = crypto.randomBytes(32).toString('hex');
  const signature = signNonce(nonce);
  return `${nonce}.${signature}`;
}

export function verifyCsrfTokenSignature(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }
  const [nonce, signature] = parts;
  if (!nonce || !signature || !/^[a-f0-9]+$/i.test(nonce) || !/^[a-f0-9]+$/i.test(signature)) {
    return false;
  }

  const expectedSignature = signNonce(nonce);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSignature, 'utf8');

  if (sigBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export function getCsrfCookieOptions(): CookieOptions {
  const isProduction =
    env.COOKIE_SECURE || env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  return {
    httpOnly: false,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  };
}

export function setCsrfCookie(res: Response, token: string): void {
  res.cookie(env.CSRF_COOKIE_NAME, token, getCsrfCookieOptions());
}

export function requireCsrfForMutations(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const cookieToken = req.cookies?.[env.CSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.get('x-csrf-token');

  if (!cookieToken || !headerToken) {
    next(new AppError('CSRF token is required', 403, 'CSRF_INVALID'));
    return;
  }

  const cookieBuf = Buffer.from(cookieToken, 'utf8');
  const headerBuf = Buffer.from(headerToken, 'utf8');

  if (
    cookieBuf.length !== headerBuf.length ||
    !crypto.timingSafeEqual(cookieBuf, headerBuf) ||
    !verifyCsrfTokenSignature(cookieToken)
  ) {
    next(new AppError('Invalid CSRF token', 403, 'CSRF_INVALID'));
    return;
  }

  next();
}
