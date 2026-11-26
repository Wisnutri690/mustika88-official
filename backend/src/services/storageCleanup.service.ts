import crypto from 'crypto';
import { CleanupReason } from '@prisma/client';
import type { PrismaDbClient } from './auditLog.service';

/**
 * Menambahkan job cleanup storage ke tabel StorageCleanupJob secara idempotent
 * dengan menghormati partial unique index idx_unique_active_cleanup_per_path.
 */
export async function enqueueStorageCleanupJobs(
  db: PrismaDbClient,
  storagePaths: Array<string | null | undefined>,
  reason: CleanupReason
): Promise<number> {
  const uniquePaths = Array.from(
    new Set(
      storagePaths
        .filter((p): p is string => typeof p === 'string')
        .map((p) => p.trim())
        .filter((p) => p.length > 0)
    )
  );

  if (uniquePaths.length === 0) {
    return 0;
  }

  let insertedCount = 0;

  for (const storagePath of uniquePaths) {
    const id = crypto.randomUUID();
    const affected = await db.$executeRaw`
      INSERT INTO "StorageCleanupJob" (
        "id",
        "storagePath",
        "reason",
        "status",
        "retryCount",
        "maxRetries",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        ${id},
        ${storagePath},
        ${reason}::"CleanupReason",
        'PENDING'::"CleanupStatus",
        0,
        5,
        NOW(),
        NOW()
      )
      ON CONFLICT ("storagePath")
      WHERE (
        "status" IN ('PENDING', 'PROCESSING')
        OR ("status" = 'FAILED' AND "retryCount" < "maxRetries")
      )
      DO NOTHING
    `;

    insertedCount += Number(affected);
  }

  return insertedCount;
}
