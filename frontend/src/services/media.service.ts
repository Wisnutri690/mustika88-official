import { apiClient } from './api';
import type { ApiSuccessResponse } from '../types/api';
import type {
  AddVehicleVideoPayload,
  DeleteMediaResult,
  UpdateVehicleVideoPayload,
  VehicleMediaItem,
} from '../types/media';

export async function uploadVehicleImages(
  vehicleId: string,
  files: File[]
): Promise<VehicleMediaItem[]> {
  const allUploaded: VehicleMediaItem[] = [];

  // Mengunggah 1 per 1 agar payload per request tetap aman di bawah limit 4.5 MB Vercel Serverless
  for (const file of files) {
    const formData = new FormData();
    formData.append('images', file);

    const response = await apiClient.post<ApiSuccessResponse<{ media: VehicleMediaItem[] }>>(
      `/admin/vehicles/${vehicleId}/media/images`,
      formData,
      { timeout: 60000 }
    );

    if (response.data.data.media) {
      allUploaded.push(...response.data.data.media);
    }
  }

  return allUploaded;
}

export async function reorderVehicleMedia(
  vehicleId: string,
  orderedMediaIds: string[]
): Promise<VehicleMediaItem[]> {
  const response = await apiClient.patch<ApiSuccessResponse<{ media: VehicleMediaItem[] }>>(
    `/admin/vehicles/${vehicleId}/media/reorder`,
    { orderedMediaIds }
  );
  return response.data.data.media;
}

export async function setPrimaryVehicleImage(
  vehicleId: string,
  mediaId: string
): Promise<VehicleMediaItem> {
  const response = await apiClient.patch<ApiSuccessResponse<{ media: VehicleMediaItem }>>(
    `/admin/vehicles/${vehicleId}/media/${mediaId}/primary`
  );
  return response.data.data.media;
}

export async function uploadVehicleVideo(
  vehicleId: string,
  file: File
): Promise<VehicleMediaItem> {
  const formData = new FormData();
  formData.append('video', file);

  const response = await apiClient.post<ApiSuccessResponse<{ media: VehicleMediaItem }>>(
    `/admin/vehicles/${vehicleId}/media/videos`,
    formData,
    { timeout: 120000 }
  );
  return response.data.data.media;
}

export async function addVehicleVideo(
  vehicleId: string,
  payload: AddVehicleVideoPayload
): Promise<VehicleMediaItem> {
  const response = await apiClient.post<ApiSuccessResponse<{ media: VehicleMediaItem }>>(
    `/admin/vehicles/${vehicleId}/media/videos`,
    payload
  );
  return response.data.data.media;
}

export async function updateVehicleVideo(
  vehicleId: string,
  mediaId: string,
  payload: UpdateVehicleVideoPayload
): Promise<VehicleMediaItem> {
  const response = await apiClient.patch<ApiSuccessResponse<{ media: VehicleMediaItem }>>(
    `/admin/vehicles/${vehicleId}/media/${mediaId}`,
    payload
  );
  return response.data.data.media;
}

export async function deleteVehicleMedia(
  vehicleId: string,
  mediaId: string
): Promise<DeleteMediaResult> {
  const response = await apiClient.delete<ApiSuccessResponse<DeleteMediaResult>>(
    `/admin/vehicles/${vehicleId}/media/${mediaId}`
  );
  return response.data.data;
}
