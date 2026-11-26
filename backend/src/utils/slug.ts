import crypto from 'crypto';
import type { PrismaDbClient } from '../services/auditLog.service';

export function slugifyText(input: string): string {
  const slug = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || 'vehicle';
}

export async function generateUniqueVehicleSlug(
  db: PrismaDbClient,
  name: string,
  excludeVehicleId?: string
): Promise<string> {
  const baseSlug = slugifyText(name);

  let candidate = baseSlug;
  for (let attempt = 0; attempt < 5; attempt++) {
    const existing = await db.vehicle.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || (excludeVehicleId && existing.id === excludeVehicleId)) {
      return candidate;
    }
    candidate = `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;
  }

  return `${baseSlug}-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
}
