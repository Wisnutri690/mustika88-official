import { z } from 'zod';

const optionalBooleanQuery = z
  .enum(['true', 'false'])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === 'true'));

export const leadIdParamSchema = z.object({
  id: z.string().uuid('Notification ID harus berupa UUID yang valid'),
});

const optionalCustomerPhoneSchema = z.preprocess(
  (value) => {
    if (value === undefined || value === null) {
      return undefined;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed.length === 0 ? undefined : trimmed;
    }
    return value;
  },
  z
    .string()
    .min(7, 'Nomor telepon customer minimal 7 karakter')
    .max(25, 'Nomor telepon customer maksimal 25 karakter')
    .regex(/^[+\d\s()-]+$/, 'Format nomor telepon customer tidak valid')
    .optional()
);

export const createWhatsappLeadBodySchema = z
  .object({
    customerPhone: optionalCustomerPhoneSchema,
    vehicleId: z.string().uuid('Vehicle ID harus berupa UUID yang valid').optional().nullable(),
    assignmentType: z
      .enum(['AUTO_ROUND_ROBIN', 'MANUAL_SELECTION', 'MANUAL'])
      .default('AUTO_ROUND_ROBIN')
      .transform((value) => (value === 'MANUAL' ? 'MANUAL_SELECTION' : value)),
    marketingId: z.string().uuid('Marketing ID harus berupa UUID yang valid').optional().nullable(),
    leadSource: z
      .enum(['WEBSITE_CATALOG', 'WEBSITE_DETAIL', 'FLOATING_WA', 'HERMES_INBOUND'])
      .default('WEBSITE_CATALOG'),
  })
  .superRefine((data, ctx) => {
    if (data.assignmentType === 'MANUAL_SELECTION' && !data.marketingId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['marketingId'],
        message: 'marketingId wajib diisi saat memilih marketing secara manual',
      });
    }
  });

export const adminNotificationsQuerySchema = z
  .object({
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format startDate harus YYYY-MM-DD')
      .optional(),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format endDate harus YYYY-MM-DD')
      .optional(),
    marketingId: z.string().uuid().optional(),
    vehicleId: z.string().uuid().optional(),
    isRead: optionalBooleanQuery,
    notificationStatus: z.enum(['PENDING', 'SENT', 'DELIVERED', 'FAILED']).optional(),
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

export type CreateWhatsappLeadBody = z.infer<typeof createWhatsappLeadBodySchema>;
export type AdminNotificationsQuery = z.infer<typeof adminNotificationsQuerySchema>;
