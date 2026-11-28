import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../../utils/AppError';
import type { StorageProvider, StorageUploadInput, StorageUploadResult } from './storage.provider';

export interface SupabaseStorageConfig {
  supabaseUrl?: string;
  serviceRoleKey?: string;
  bucket: string;
}

export class SupabaseStorageAdapter implements StorageProvider {
  public readonly providerName = 'supabase';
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

    this.bucket = config.bucket;
    this.client = createClient(config.supabaseUrl, config.serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  public async uploadFile(input: StorageUploadInput): Promise<StorageUploadResult> {
    let uploadErrorMessage: string | null = null;

    try {
      const { error } = await this.client.storage
        .from(this.bucket)
        .upload(input.path, input.buffer, {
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

    const { data } = this.client.storage.from(this.bucket).getPublicUrl(input.path);

    return {
      storagePath: input.path,
      publicUrl: data.publicUrl,
    };
  }

  public async deleteFiles(paths: string[]): Promise<void> {
    if (paths.length === 0) {
      return;
    }

    const { error } = await this.client.storage.from(this.bucket).remove(paths);
    if (error) {
      throw new AppError(
        `Failed to delete files from Supabase Storage: ${error.message}`,
        502,
        'STORAGE_DELETE_FAILED'
      );
    }
  }
}
