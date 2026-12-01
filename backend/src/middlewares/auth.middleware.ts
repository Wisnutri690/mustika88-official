import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { verifyAdminJwt } from '../utils/jwt';

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN';
  isActive?: boolean;
  createdAt?: Date;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthenticatedAdmin;
    }
  }
}

export async function requireAdminAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[env.AUTH_COOKIE_NAME] as string | undefined;
    if (!token) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const payload = verifyAdminJwt(token);

    const admin = await prisma.admin.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!admin || !admin.isActive) {
      throw new AppError('Admin account is inactive or not found', 401, 'UNAUTHORIZED');
    }

    if (admin.role !== 'ADMIN') {
      throw new AppError('Forbidden: Admin role required', 403, 'FORBIDDEN');
    }

    req.admin = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: 'ADMIN',
      isActive: admin.isActive,
      createdAt: admin.createdAt,
    };

    next();
  } catch (err) {
    next(err);
  }
}
