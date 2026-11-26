import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Jalankan file test secara berurutan agar singleton DB state (RoundRobinState/WebsiteSetting) tidak saling bentrok antar suite
    fileParallelism: false,
  },
});
