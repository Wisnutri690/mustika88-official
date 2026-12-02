import { z } from 'zod';

const MAX_RUPIAH_DECIMAL = 999999999999999n;

export const positiveRupiahStringSchema = z
  .union([z.string(), z.number()])
  .transform((value, ctx) => {
    if (typeof value === 'number') {
      if (!Number.isSafeInteger(value) || value <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Nominal harga harus berupa bilangan bulat positif (Rupiah)',
        });
        return z.NEVER;
      }
      return String(value);
    }

    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Nominal harga harus berupa angka bulat positif tanpa titik/koma',
      });
      return z.NEVER;
    }

    const parsed = BigInt(trimmed);
    if (parsed <= 0n || parsed > MAX_RUPIAH_DECIMAL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Nominal harga di luar batas Decimal(15, 0) positif',
      });
      return z.NEVER;
    }

    return parsed.toString();
  });

export const vehicleConditionSchema = z.enum(['NEW', 'USED']);
export const nonSoldVehicleStatusSchema = z.enum(['DRAFT', 'AVAILABLE', 'BOOKING']);
export const vehicleStatusSchema = z.enum(['DRAFT', 'AVAILABLE', 'BOOKING', 'SOLD']);

export const vehicleIdParamSchema = z.object({
  id: z.string().uuid('Vehicle ID harus berupa UUID yang valid'),
});

export const publicVehicleParamSchema = z.object({
  idOrSlug: z.string().trim().min(1).max(220),
});

export const createVehicleBodySchema = z.object({
  name: z.string().trim().min(2, 'Nama kendaraan minimal 2 karakter').max(200),
  brand: z.string().trim().min(1, 'Brand wajib diisi').max(100),
  model: z.string().trim().min(1, 'Model wajib diisi').max(100),
  year: z.coerce.number().int().min(1950).max(2100),
  category: z.string().trim().min(1, 'Kategori wajib diisi').max(100),
  condition: vehicleConditionSchema,
  catalogPrice: positiveRupiahStringSchema,
  status: nonSoldVehicleStatusSchema.default('DRAFT'),
  isFeatured: z.boolean().optional().default(false),
  transmission: z.string().trim().max(100).optional().nullable(),
  fuelType: z.string().trim().max(100).optional().nullable(),
  mileage: z.coerce.number().int().min(0).optional().nullable(),
  color: z.string().trim().max(100).optional().nullable(),
  engineCapacity: z.string().trim().max(100).optional().nullable(),
  description: z.string().trim().max(5000).optional().nullable(),
  specifications: z.record(z.unknown()).optional().nullable(),
});

export const updateVehicleBodySchema = z
  .object({
    name: z.string().trim().min(2).max(200).optional(),
    brand: z.string().trim().min(1).max(100).optional(),
    model: z.string().trim().min(1).max(100).optional(),
    year: z.coerce.number().int().min(1950).max(2100).optional(),
    category: z.string().trim().min(1).max(100).optional(),
    condition: vehicleConditionSchema.optional(),
    catalogPrice: positiveRupiahStringSchema.optional(),
    isFeatured: z.boolean().optional(),
    transmission: z.string().trim().max(100).optional().nullable(),
    fuelType: z.string().trim().max(100).optional().nullable(),
    mileage: z.coerce.number().int().min(0).optional().nullable(),
    color: z.string().trim().max(100).optional().nullable(),
    engineCapacity: z.string().trim().max(100).optional().nullable(),
    description: z.string().trim().max(5000).optional().nullable(),
    specifications: z.record(z.unknown()).optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim untuk pembaruan kendaraan',
  });

export const updateVehicleStatusBodySchema = z.object({
  status: vehicleStatusSchema,
});

const optionalBooleanQuery = z
  .enum(['true', 'false'])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === 'true'));

export const adminVehicleQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  condition: vehicleConditionSchema.optional(),
  status: vehicleStatusSchema.optional(),
  includeArchived: optionalBooleanQuery,
  isFeatured: optionalBooleanQuery,
  sort: z.enum(['newest', 'oldest', 'price_asc', 'price_desc']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const publicVehicleQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  condition: vehicleConditionSchema.optional(),
  status: z.enum(['AVAILABLE', 'BOOKING', 'SOLD']).optional(),
  featured: optionalBooleanQuery,
  sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type CreateVehicleBody = z.infer<typeof createVehicleBodySchema>;
export type UpdateVehicleBody = z.infer<typeof updateVehicleBodySchema>;
export type UpdateVehicleStatusBody = z.infer<typeof updateVehicleStatusBodySchema>;
export type AdminVehicleQuery = z.infer<typeof adminVehicleQuerySchema>;
export type PublicVehicleQuery = z.infer<typeof publicVehicleQuerySchema>;
