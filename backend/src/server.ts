import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

async function startServer() {
  const server = app.listen(env.PORT, () => {
    console.log(`[Backend] Mustika 88 API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[Backend] ${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

if (!process.env.VERCEL) {
  void startServer();
}

export default app;
