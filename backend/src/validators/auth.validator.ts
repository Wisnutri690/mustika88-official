import { z } from 'zod';

export const loginBodySchema = z.object({
  email: z.string().trim().email('Format email tidak valid').transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Password wajib diisi'),
});

export type LoginBody = z.infer<typeof loginBodySchema>;
