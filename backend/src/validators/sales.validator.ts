import { z } from 'zod';
import { positiveRupiahStringSchema } from './vehicle.validator';

const optionalNullableTrimmedString = (maxLen: number) =>
  z
    .string()
    .trim()
    .max(maxLen)
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null));

export const markSoldBodySchema = z.object({
  actualSellingPrice: positiveRupiahStringSchema,
  marketingId: z.string().uuid('Marketing ID harus berupa UUID yang valid'),
  buyerName: optionalNullableTrimmedString(150),
  paymentMethod: optionalNullableTrimmedString(100),
  notes: optionalNullableTrimmedString(2000),
});

export const salesIdParamSchema = z.object({
  id: z.string().uuid('Sales ID harus berupa UUID yang valid'),
});

export const salesQuerySchema = z
  .object({
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format startDate harus YYYY-MM-DD')
      .optional(),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format endDate harus YYYY-MM-DD')
      .optional(),
    marketingId: z.string().uuid('Marketing ID harus berupa UUID yang valid').optional(),
    vehicleId: z.string().uuid('Vehicle ID harus berupa UUID yang valid').optional(),
    status: z.enum(['COMPLETED']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine(
    (data) => !data.startDate || !data.endDate || data.startDate <= data.endDate,
    {
      message: 'startDate tidak boleh lebih besar dari endDate',
      path: ['startDate'],
    }
  );

export type MarkSoldBody = z.infer<typeof markSoldBodySchema>;
export type SalesQuery = z.infer<typeof salesQuerySchema>;
