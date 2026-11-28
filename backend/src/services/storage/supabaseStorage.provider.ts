import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../../utils/AppError';
import type { StorageProvider, StorageUploadInput, StorageUploadResult } from './storage.provider';

export interface SupabaseStorageConfig {
  supabaseUrl?: string;
  serviceRoleKey?: string;
  bucket: string;
}

function normalizeObjectKey(rawPath: string): string {
  const cleaned = rawPath.trim().replace(/^\/+/, '').replace(/\/{2,}/g, '/');
  const encodedSegments = cleaned
    .split('/')
    .filter((segment) => segment.length > 0)
    .map((segment) => encodeURIComponent(segment));

  if (encodedSegments.length === 0) {
    throw new AppError('Invalid empty storage object path', 400, 'INVALID_STORAGE_PATH');
  }

  return encodedSegments.join('/');
}

export class SupabaseStorageAdapter implements StorageProvider {
  public readonly providerName = 'supabase';
  private readonly supabaseUrl: string;
  private readonly bucket: string;
  private readonly client: SupabaseClient;

  constructor(config: SupabaseStorageConfig) {
    if (!config.supabaseUrl || !config.serviceRoleKey) {
      throw new AppError(
        'Supabase Storage credentials (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) are not configured',
        503,
        'STORAGE_NOT_CONFIGURED'
      );
    }

    this.supabaseUrl = config.supabaseUrl.trim().replace(/\/+$/, '');
    this.bucket = config.bucket.trim();
    this.client = createClient(this.supabaseUrl, config.serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  public async uploadFile(input: StorageUploadInput): Promise<StorageUploadResult> {
    const objectKey = normalizeObjectKey(input.path);
    let uploadErrorMessage: string | null = null;

    try {
      const { error } = await this.client.storage
        .from(this.bucket)
        .upload(objectKey, input.buffer, {
          contentType: input.contentType,
          upsert: true,
        });

      if (error) {
        uploadErrorMessage = error.message;
      }
    } catch (err) {
      uploadErrorMessage =
        err instanceof Error ? err.message : 'Unexpected error communicating with Supabase Storage';
    }

    if (uploadErrorMessage) {
      throw new AppError(
        `Failed to upload media to Supabase Storage bucket "${this.bucket}": ${uploadErrorMessage}`,
        502,
        'STORAGE_UPLOAD_FAILED'
      );
    }

    const { data } = this.client.storage.from(this.bucket).getPublicUrl(objectKey);

    return {
      storagePath: objectKey,
      publicUrl: data.publicUrl,
    };
  }

  public async deleteFiles(paths: string[]): Promise<void> {
    const normalizedPaths = paths
      .map((path) => path.trim())
      .filter((path) => path.length > 0)
      .map((path) => normalizeObjectKey(path));

    if (normalizedPaths.length === 0) {
      return;
    }

    const { error } = await this.client.storage.from(this.bucket).remove(normalizedPaths);
    if (error) {
      throw new AppError(
        `Failed to delete files from Supabase Storage: ${error.message}`,
        502,
        'STORAGE_DELETE_FAILED'
      );
    }
  }
}
