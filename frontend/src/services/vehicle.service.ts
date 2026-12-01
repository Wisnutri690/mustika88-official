import { apiClient } from './api';
import type { ApiSuccessResponse } from '../types/api';
import type { MarketingItem } from '../types/marketing';
import type {
  AdminVehicleListQuery,
  AdminVehicleListResponse,
  CreateVehiclePayload,
  DeleteVehicleResult,
  EditableVehicleStatus,
  MarkVehicleSoldPayload,
  MarkVehicleSoldResult,
  UpdateVehiclePayload,
  VehicleDetailItem,
  VehicleItem,
} from '../types/vehicle';

export async function listAdminVehicles(
  query: AdminVehicleListQuery = {}
): Promise<AdminVehicleListResponse> {
  const params: Record<string, string | number> = {};
  if (query.search) params.search = query.search;
  if (query.category) params.category = query.category;
  if (query.condition) params.condition = query.condition;
  if (query.status) params.status = query.status;
  if (query.includeArchived !== undefined) {
    params.includeArchived = query.includeArchived ? 'true' : 'false';
  }
  if (query.isFeatured !== undefined) {
    params.isFeatured = query.isFeatured ? 'true' : 'false';
  }
  if (query.sort) params.sort = query.sort;
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;

  const response = await apiClient.get<ApiSuccessResponse<AdminVehicleListResponse>>(
    '/admin/vehicles',
    { params }
  );
  return response.data.data;
}

export async function getAdminVehicleById(id: string): Promise<VehicleDetailItem> {
  const response = await apiClient.get<ApiSuccessResponse<{ vehicle: VehicleDetailItem }>>(
    `/admin/vehicles/${id}`
  );
  return response.data.data.vehicle;
}

export async function createVehicle(
  payload: CreateVehiclePayload
): Promise<VehicleItem> {
  const response = await apiClient.post<ApiSuccessResponse<{ vehicle: VehicleItem }>>(
    '/admin/vehicles',
    payload
  );
  return response.data.data.vehicle;
}

export async function updateVehicle(
  id: string,
  payload: UpdateVehiclePayload
): Promise<VehicleItem> {
  const response = await apiClient.put<ApiSuccessResponse<{ vehicle: VehicleItem }>>(
    `/admin/vehicles/${id}`,
    payload
  );
  return response.data.data.vehicle;
}

export async function updateVehicleStatus(
  id: string,
  status: EditableVehicleStatus
): Promise<VehicleItem> {
  const response = await apiClient.patch<ApiSuccessResponse<{ vehicle: VehicleItem }>>(
    `/admin/vehicles/${id}/status`,
    { status }
  );
  return response.data.data.vehicle;
}

export async function markVehicleAsSold(
  id: string,
  payload: MarkVehicleSoldPayload
): Promise<MarkVehicleSoldResult> {
  const response = await apiClient.post<ApiSuccessResponse<MarkVehicleSoldResult>>(
    `/admin/vehicles/${id}/mark-sold`,
    payload
  );
  return response.data.data;
}

export async function deleteOrArchiveVehicle(
  id: string
): Promise<DeleteVehicleResult> {
  const response = await apiClient.delete<ApiSuccessResponse<DeleteVehicleResult>>(
    `/admin/vehicles/${id}`
  );
  return response.data.data;
}

export async function listMarketingOptions(): Promise<MarketingItem[]> {
  const response = await apiClient.get<ApiSuccessResponse<{ items: MarketingItem[] }>>(
    '/admin/marketings',
    { params: { minimal: 'true', limit: 100 } }
  );
  return response.data.data.items;
}
