import { CookieOptions, NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import {
  generateCsrfToken,
  getCsrfCookieOptions,
  setCsrfCookie,
  verifyCsrfTokenSignature,
} from '../middlewares/csrf.middleware';
import { changeAdminPassword, loginAdmin, logoutAdmin } from '../services/auth.service';
import { parseDurationToMs } from '../utils/jwt';
import { AppError } from '../utils/AppError';
import type { ChangePasswordBody, LoginBody } from '../validators/auth.validator';

function getAuthCookieOptions(): CookieOptions {
  const isProduction =
    env.COOKIE_SECURE || env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: parseDurationToMs(env.JWT_EXPIRES_IN),
  };
}

export function getCsrfToken(_req: Request, res: Response): void {
  const csrfToken = generateCsrfToken();
  setCsrfCookie(res, csrfToken);
  res.status(200).json({
    success: true,
    data: {
      csrfToken,
    },
  });
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as LoginBody;
    const result = await loginAdmin(body);

    const csrfToken = generateCsrfToken();
    res.cookie(env.AUTH_COOKIE_NAME, result.token, getAuthCookieOptions());
    setCsrfCookie(res, csrfToken);

    res.status(200).json({
      success: true,
      data: {
        admin: result.admin,
        csrfToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    await logoutAdmin(req.admin);

    const { maxAge: _authMaxAge, ...clearAuthOpts } = getAuthCookieOptions();
    res.clearCookie(env.AUTH_COOKIE_NAME, clearAuthOpts);
    res.clearCookie(env.CSRF_COOKIE_NAME, getCsrfCookieOptions());

    res.status(200).json({
      success: true,
      data: {
        message: 'Logout berhasil',
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const existingCsrf = req.cookies?.[env.CSRF_COOKIE_NAME] as string | undefined;
    let csrfToken = existingCsrf;
    if (!csrfToken || !verifyCsrfTokenSignature(csrfToken)) {
      csrfToken = generateCsrfToken();
      setCsrfCookie(res, csrfToken);
    }

    res.status(200).json({
      success: true,
      data: {
        admin: {
          id: req.admin.id,
          email: req.admin.email,
          name: req.admin.name,
          role: req.admin.role,
          isActive: req.admin.isActive ?? true,
          createdAt: req.admin.createdAt,
        },
        csrfToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const body = req.body as ChangePasswordBody;
    await changeAdminPassword(req.admin, body);

    res.status(200).json({
      success: true,
      data: {
        message: 'Password berhasil diperbarui',
      },
    });
  } catch (err) {
    next(err);
  }
}
