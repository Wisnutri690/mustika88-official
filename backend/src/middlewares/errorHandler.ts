import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { env } from '../config/env';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404, 'ROUTE_NOT_FOUND'));
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request payload',
        details: err.flatten(),
      },
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    let message = err.message;
    if (err.code === 'LIMIT_FILE_SIZE') {
      if (req.originalUrl.includes('/videos')) {
        message = 'Ukuran file video melebihi batas maksimal 4 MB';
      } else if (req.originalUrl.includes('/marketings')) {
        message = 'Ukuran foto profil marketing melebihi batas maksimal 2 MB';
      } else if (req.originalUrl.includes('/settings/logo')) {
        message = 'Ukuran file logo melebihi batas maksimal 2 MB';
      } else {
        message = `Ukuran file melebihi batas maksimal ${env.MAX_IMAGE_FILE_SIZE_MB} MB`;
      }
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = req.originalUrl.includes('/videos')
        ? 'Hanya 1 file video yang dapat diunggah per permintaan'
        : `Jumlah file melebihi batas maksimal ${env.MAX_IMAGES_PER_UPLOAD} file per unggahan`;
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = `Field upload file tidak sesuai${err.field ? ` ("${err.field}")` : ''}`;
    }

    res.status(400).json({
      success: false,
      error: {
        code: `FILE_UPLOAD_${err.code}`,
        message,
      },
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body',
      },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        success: false,
        error: {
          code: 'UNIQUE_CONSTRAINT_VIOLATION',
          message: 'Data konflik dengan record yang sudah ada',
          ...(env.NODE_ENV !== 'production' ? { details: err.meta } : {}),
        },
      });
      return;
    }

    if (err.code === 'P2025') {
      res.status(404).json({
        success: false,
        error: {
          code: 'RECORD_NOT_FOUND',
          message: 'Data yang diminta tidak ditemukan',
        },
      });
      return;
    }

    if (err.code === 'P2003') {
      res.status(400).json({
        success: false,
        error: {
          code: 'FOREIGN_KEY_CONSTRAINT_VIOLATION',
          message: 'Referensi relasi data tidak valid',
        },
      });
      return;
    }
  }

  const message =
    env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err instanceof Error
        ? err.message
        : 'Unknown internal server error';

  if (env.NODE_ENV !== 'test') {
    console.error('[UnhandledError]', err);
  }

  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message,
    },
  });
}
