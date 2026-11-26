import { AppError } from '../../utils/AppError';
import type { StorageProvider, StorageUploadInput, StorageUploadResult } from './storage.provider';

export interface MockStoredObject {
  buffer: Buffer;
  contentType: string;
  publicUrl: string;
}

export class MockStorageAdapter implements StorageProvider {
  public readonly providerName = 'mock';
  public readonly objects = new Map<string, MockStoredObject>();
  public readonly deleteCalls: string[][] = [];
  private failOnUploadCallNumber: number | null = null;
  private uploadCounter = 0;

  constructor(nodeEnv: string = process.env.NODE_ENV ?? '') {
    if (nodeEnv !== 'test') {
      throw new Error('MockStorageAdapter is strictly restricted to NODE_ENV=test');
    }
  }

  public setFailOnUploadCall(callNumber: number | null): void {
    this.failOnUploadCallNumber = callNumber;
    this.uploadCounter = 0;
  }

  public reset(): void {
    this.objects.clear();
    this.deleteCalls.length = 0;
    this.failOnUploadCallNumber = null;
    this.uploadCounter = 0;
  }

  public async uploadFile(input: StorageUploadInput): Promise<StorageUploadResult> {
    this.uploadCounter += 1;
    if (
      this.failOnUploadCallNumber !== null &&
      this.uploadCounter === this.failOnUploadCallNumber
    ) {
      throw new AppError('Simulated storage upload failure', 502, 'STORAGE_UPLOAD_FAILED');
    }

    const publicUrl = `https://mock-storage.mustika88.test/${input.path}`;
    this.objects.set(input.path, {
      buffer: input.buffer,
      contentType: input.contentType,
      publicUrl,
    });

    return {
      storagePath: input.path,
      publicUrl,
    };
  }

  public async deleteFiles(paths: string[]): Promise<void> {
    this.deleteCalls.push([...paths]);
    for (const p of paths) {
      this.objects.delete(p);
    }
  }
}
