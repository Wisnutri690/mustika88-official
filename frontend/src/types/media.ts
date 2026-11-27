export type MediaType = 'IMAGE' | 'VIDEO';

export interface VehicleMediaItem {
  id: string;
  vehicleId: string;
  type: MediaType;
  url: string;
  storagePath: string | null;
  isPrimary: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AddVehicleVideoPayload {
  url: string;
  sortOrder?: number;
}

export interface UpdateVehicleVideoPayload {
  url?: string;
  sortOrder?: number;
}

export interface DeleteMediaResult {
  deletedMediaId: string;
  promotedPrimaryMediaId: string | null;
  enqueuedCleanupCount: number;
}
