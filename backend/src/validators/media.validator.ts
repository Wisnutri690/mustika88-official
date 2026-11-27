import { z } from 'zod';

export const vehicleMediaItemParamSchema = z.object({
  id: z.string().uuid('Vehicle ID harus berupa UUID yang valid'),
  mediaId: z.string().uuid('Media ID harus berupa UUID yang valid'),
});

export const reorderMediaBodySchema = z.object({
  orderedMediaIds: z
    .array(z.string().uuid('Media ID harus berupa UUID yang valid'))
    .min(1, 'Minimal satu media ID wajib disertakan')
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'orderedMediaIds tidak boleh mengandung duplikat',
    }),
});

export const externalVideoUrlSchema = z
  .string()
  .trim()
  .url('URL video tidak valid')
  .max(1000)
  .refine((url) => {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'URL video harus menggunakan protokol http atau https');

export const createVideoBodySchema = z.object({
  url: externalVideoUrlSchema,
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const updateVideoBodySchema = z
  .object({
    url: externalVideoUrlSchema.optional(),
    sortOrder: z.coerce.number().int().min(0).optional(),
  })
  .refine((data) => data.url !== undefined || data.sortOrder !== undefined, {
    message: 'Minimal satu field (url atau sortOrder) wajib diisi',
  });

export type ReorderMediaBody = z.infer<typeof reorderMediaBodySchema>;
export type CreateVideoBody = z.infer<typeof createVideoBodySchema>;
export type UpdateVideoBody = z.infer<typeof updateVideoBodySchema>;
