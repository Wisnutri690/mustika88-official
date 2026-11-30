import crypto from 'crypto';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const booleanStringSchema = (defaultValue: boolean) =>
  z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? defaultValue : value === 'true'));

const optionalNonEmptyString = z
  .string()
  .optional()
  .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined));

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
    FRONTEND_URL: optionalNonEmptyString,
    TRUST_PROXY: booleanStringSchema(false),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    ADMIN_SEED_EMAIL: z.string().email().optional(),
    ADMIN_SEED_PASSWORD: z.string().min(1).optional(),
    ADMIN_SEED_NAME: z.string().min(1).default('Administrator Mustika 88'),
    BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
    JWT_EXPIRES_IN: z
      .string()
      .regex(/^\d+[smhd]$/i, 'JWT_EXPIRES_IN must match <number><s|m|h|d>, e.g. 1d')
      .default('1d'),
    COOKIE_SECURE: booleanStringSchema(false),
    AUTH_COOKIE_NAME: z.string().min(1).default('mustika88_auth'),
    CSRF_COOKIE_NAME: z.string().min(1).default('mustika88_csrf'),
    CSRF_SECRET: optionalNonEmptyString,
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
    LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
    LEAD_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
    SUPABASE_URL: optionalNonEmptyString,
    SUPABASE_SERVICE_ROLE_KEY: optionalNonEmptyString,
    SUPABASE_STORAGE_BUCKET: z.string().min(1).default('vehicle-media'),
    MAX_IMAGE_FILE_SIZE_MB: z.coerce.number().int().positive().max(25).default(4),
    MAX_IMAGES_PER_UPLOAD: z.coerce.number().int().positive().max(20).default(10),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && data.JWT_SECRET.startsWith('CHANGE_ME')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET must not use placeholder value in production',
      });
    }
    if (data.CSRF_SECRET && data.CSRF_SECRET.length < 32) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CSRF_SECRET'],
        message: 'CSRF_SECRET must be at least 32 characters when provided',
      });
    }
    if (data.SUPABASE_URL) {
      const urlCheck = z.string().url().safeParse(data.SUPABASE_URL);
      if (!urlCheck.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['SUPABASE_URL'],
          message: 'SUPABASE_URL must be a valid URL when provided',
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Environment validation failed');
}

if (parsed.data.NODE_ENV !== 'test' && parsed.data.JWT_SECRET.startsWith('CHANGE_ME')) {
  console.warn(
    '[Security Warning] JWT_SECRET is still using a placeholder value in backend/.env. Replace it with a strong random secret.'
  );
}

const derivedCsrfSecret =
  parsed.data.CSRF_SECRET ??
  crypto.createHmac('sha256', parsed.data.JWT_SECRET).update('mustika88-csrf-key').digest('hex');

export const env = {
  ...parsed.data,
  EFFECTIVE_CSRF_SECRET: derivedCsrfSecret,
};
