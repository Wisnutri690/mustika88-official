import { z } from 'zod';

const optionalNullableString = (maxLen: number) =>
  z
    .string()
    .trim()
    .max(maxLen)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null));

const optionalNullableHttpUrl = z
  .union([z.string().trim().max(1000), z.null()])
  .optional()
  .transform((value, ctx) => {
    if (value === undefined || value === null || value.length === 0) {
      return value === undefined ? undefined : null;
    }
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'URL harus menggunakan protokol http atau https',
        });
        return z.NEVER;
      }
      return value;
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Format URL tidak valid',
      });
      return z.NEVER;
    }
  });

const booleanFormField = z.preprocess((val) => {
  if (typeof val === 'string') {
    const normalized = val.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return val;
}, z.boolean());

export const marketingStatusSchema = z.enum(['ACTIVE', 'OFFLINE', 'ON_LEAVE']);

export const marketingIdParamSchema = z.object({
  id: z.string().uuid('Marketing ID harus berupa UUID yang valid'),
});

export const createMarketingBodySchema = z.object({
  name: z.string().trim().min(2, 'Nama marketing minimal 2 karakter').max(120),
  phone: optionalNullableString(30),
  photoUrl: optionalNullableHttpUrl,
  bio: optionalNullableString(1000),
  status: marketingStatusSchema.default('ACTIVE'),
  isActive: booleanFormField.optional().default(true),
  sortOrder: z.coerce.number().int().min(0).max(10000).default(0),
});

export const updateMarketingBodySchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: optionalNullableString(30),
    photoUrl: optionalNullableHttpUrl,
    bio: optionalNullableString(1000),
    status: marketingStatusSchema.optional(),
    isActive: booleanFormField.optional(),
    sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim untuk memperbarui data marketing',
  });

export const updateMarketingStatusBodySchema = z.object({
  status: marketingStatusSchema,
});

export const adminMarketingQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  minimal: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export const reorderMarketingsBodySchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid('Marketing ID harus berupa UUID yang valid'),
        sortOrder: z.coerce.number().int().min(0).max(10000),
      })
    )
    .min(1, 'Minimal satu marketing harus disertakan untuk mengatur urutan')
    .max(100)
    .refine(
      (items) => new Set(items.map((item) => item.id)).size === items.length,
      { message: 'Marketing ID tidak boleh duplikat dalam satu permintaan urutan' }
    ),
});

export type CreateMarketingBody = z.infer<typeof createMarketingBodySchema>;
export type UpdateMarketingBody = z.infer<typeof updateMarketingBodySchema>;
export type UpdateMarketingStatusBody = z.infer<typeof updateMarketingStatusBodySchema>;
export type AdminMarketingQuery = z.infer<typeof adminMarketingQuerySchema>;
export type ReorderMarketingsBody = z.infer<typeof reorderMarketingsBodySchema>;
