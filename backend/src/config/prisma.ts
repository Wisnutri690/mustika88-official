import { PrismaClient } from '@prisma/client';
import { env } from './env';

function resolveDatasourceUrl(rawUrl: string): string {
  if (!process.env.VERCEL) {
    return rawUrl;
  }
  let url = rawUrl;
  if (!/[?&]connection_limit=/i.test(url)) {
    url += (url.includes('?') ? '&' : '?') + 'connection_limit=5';
  }
  if (!/[?&]pool_timeout=/i.test(url)) {
    url += '&pool_timeout=20';
  }
  return url;
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: resolveDatasourceUrl(env.DATABASE_URL),
      },
    },
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

globalForPrisma.prisma = prisma;
