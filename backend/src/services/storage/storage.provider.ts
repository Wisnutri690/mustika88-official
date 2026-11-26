export interface StorageUploadInput {
  path: string;
  buffer: Buffer;
  contentType: string;
}

export interface StorageUploadResult {
  storagePath: string;
  publicUrl: string;
}

export interface StorageProvider {
  readonly providerName: string;
  uploadFile(input: StorageUploadInput): Promise<StorageUploadResult>;
  deleteFiles(paths: string[]): Promise<void>;
}
