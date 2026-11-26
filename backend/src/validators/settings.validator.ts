import { z } from 'zod';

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

const optionalNullableString = (maxLen: number) =>
  z
    .string()
    .trim()
    .max(maxLen)
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null));

const optionalNullableEmail = z
  .union([z.string().trim().max(150), z.null()])
  .optional()
  .transform((value, ctx) => {
    if (value === undefined || value === null || value.length === 0) {
      return value === undefined ? undefined : null;
    }
    const emailCheck = z.string().email().safeParse(value);
    if (!emailCheck.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Format contactEmail tidak valid',
      });
      return z.NEVER;
    }
    return value;
  });

export const updateSettingsBodySchema = z
  .object({
    companyName: z.string().trim().min(2).max(150).optional(),
    companyDescription: z.string().trim().min(2).max(5000).optional(),
    companyLogoUrl: optionalNullableHttpUrl,
    officialWhatsappNumber: z
      .string()
      .trim()
      .min(7, 'Nomor WhatsApp resmi minimal 7 digit')
      .max(25)
      .regex(/^[+\d\s()-]+$/, 'Format nomor WhatsApp resmi tidak valid')
      .optional(),
    showroomAddress: z.string().trim().min(5).max(1000).optional(),
    googleMapsUrl: optionalNullableHttpUrl,
    googleMapsEmbedUrl: optionalNullableHttpUrl,
    operatingHours: z.record(z.unknown()).optional(),
    contactPhone: optionalNullableString(30),
    contactEmail: optionalNullableEmail,
    websiteConfig: z.record(z.unknown()).optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim untuk memperbarui pengaturan website',
  });

export type UpdateSettingsBody = z.infer<typeof updateSettingsBodySchema>;
