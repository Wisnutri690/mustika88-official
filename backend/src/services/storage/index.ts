import { env } from '../../config/env';
import type { StorageProvider } from './storage.provider';
import { SupabaseStorageAdapter, type SupabaseStorageConfig } from './supabaseStorage.provider';
import { MockStorageAdapter } from './mockStorage.provider';

let activeTestProvider: StorageProvider | null = null;

export function setTestStorageProvider(provider: StorageProvider | null): void {
  if (env.NODE_ENV !== 'test') {
    throw new Error('setTestStorageProvider is only permitted when NODE_ENV=test');
  }
  activeTestProvider = provider;
}

/**
 * Mengembalikan implementasi StorageProvider sesuai environment:
 * - Di non-test (production/development): WAJIB memakai SupabaseStorageAdapter dan melempar
 *   error eksplisit jika kredensial belum dikonfigurasi (TIDAK pernah fallback ke mock).
 * - Di test (NODE_ENV=test): memakai test provider yang diinjeksi atau MockStorageAdapter.
 */
export function resolveStorageProvider(
  nodeEnv: string,
  supabaseConfig: SupabaseStorageConfig,
  testOverride: StorageProvider | null = null
): StorageProvider {
  if (nodeEnv === 'test') {
    return testOverride ?? new MockStorageAdapter(nodeEnv);
  }

  return new SupabaseStorageAdapter(supabaseConfig);
}

export function getStorageProvider(): StorageProvider {
  return resolveStorageProvider(
    env.NODE_ENV,
    {
      supabaseUrl: env.SUPABASE_URL,
      serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
      bucket: env.SUPABASE_STORAGE_BUCKET,
    },
    activeTestProvider
  );
}
