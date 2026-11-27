import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export type PrismaDbClient = Prisma.TransactionClient | typeof prisma;

export interface AuditLogInput {
  actorId?: string | null;
  actorName: string;
  action: string;
  entity: string;
  entityId: string;
  beforeData?: unknown;
  afterData?: unknown;
}

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'jwttoken',
  'csrftoken',
  'secret',
  'servicekey',
]);

function sanitizeValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sanitized: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(record)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        continue;
      }
      sanitized[key] = sanitizeValue(val);
    }
    return sanitized;
  }
  return value;
}

function toPrismaJson(
  value: unknown
): Prisma.InputJsonValue | typeof Prisma.JsonNull | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return Prisma.JsonNull;
  }
  const sanitized = sanitizeValue(value);
  return sanitized === null ? Prisma.JsonNull : (sanitized as Prisma.InputJsonValue);
}

export async function recordAuditLog(db: PrismaDbClient, input: AuditLogInput): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      actorName: input.actorName,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      beforeData: toPrismaJson(input.beforeData),
      afterData: toPrismaJson(input.afterData),
    },
  });
}
