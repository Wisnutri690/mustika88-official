import { apiClient } from './api';
import type { ApiSuccessResponse, PaginationMeta } from '../types/api';
import type {
  CreateMarketingPayload,
  MarketingItem,
  MarketingStatus,
  UpdateMarketingPayload,
} from '../types/marketing';

export interface AdminMarketingQueryParams {
  page?: number;
  limit?: number;
  minimal?: boolean;
}

export interface AdminMarketingListResponse {
  items: MarketingItem[];
  pagination?: PaginationMeta;
}

export async function listAdminMarketings(
  query: AdminMarketingQueryParams = {}
): Promise<MarketingItem[]> {
  const params: Record<string, string | number> = {};
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;
  if (query.minimal) params.minimal = 'true';

  const response = await apiClient.get<ApiSuccessResponse<AdminMarketingListResponse>>(
    '/admin/marketings',
    { params }
  );
  return response.data.data.items;
}

function buildMarketingFormData(payload: CreateMarketingPayload | UpdateMarketingPayload): FormData {
  const formData = new FormData();

  if (payload.name !== undefined) {
    formData.append('name', payload.name);
  }
  if (payload.phone !== undefined) {
    formData.append('phone', payload.phone ?? '');
  }
  if (payload.bio !== undefined) {
    formData.append('bio', payload.bio ?? '');
  }
  if (payload.status !== undefined) {
    formData.append('status', payload.status);
  }
  if (payload.isActive !== undefined) {
    formData.append('isActive', String(payload.isActive));
  }
  if (payload.sortOrder !== undefined) {
    formData.append('sortOrder', String(payload.sortOrder));
  }

  if (payload.photo) {
    formData.append('photo', payload.photo);
  } else if (payload.photoUrl === null) {
    formData.append('photoUrl', '');
  }

  return formData;
}

export async function createMarketing(
  payload: CreateMarketingPayload
): Promise<MarketingItem> {
  const formData = buildMarketingFormData(payload);
  const response = await apiClient.post<ApiSuccessResponse<{ marketing: MarketingItem }>>(
    '/admin/marketings',
    formData,
    { timeout: 30000 }
  );
  return response.data.data.marketing;
}

export async function updateMarketing(
  id: string,
  payload: UpdateMarketingPayload
): Promise<MarketingItem> {
  const formData = buildMarketingFormData(payload);
  const response = await apiClient.put<ApiSuccessResponse<{ marketing: MarketingItem }>>(
    `/admin/marketings/${id}`,
    formData,
    { timeout: 30000 }
  );
  return response.data.data.marketing;
}

export async function updateMarketingStatus(
  id: string,
  status: MarketingStatus
): Promise<MarketingItem> {
  const response = await apiClient.patch<ApiSuccessResponse<{ marketing: MarketingItem }>>(
    `/admin/marketings/${id}/status`,
    { status }
  );
  return response.data.data.marketing;
}

export interface DeleteMarketingResult {
  deletedId: string;
  name: string;
}

export async function deleteMarketing(id: string): Promise<DeleteMarketingResult> {
  const response = await apiClient.delete<ApiSuccessResponse<DeleteMarketingResult>>(
    `/admin/marketings/${id}`
  );
  return response.data.data;
}

export interface ReorderMarketingItemPayload {
  id: string;
  sortOrder: number;
}

export async function reorderMarketings(
  items: ReorderMarketingItemPayload[]
): Promise<{ updatedCount: number }> {
  const response = await apiClient.patch<ApiSuccessResponse<{ updatedCount: number }>>(
    '/admin/marketings/reorder',
    { items }
  );
  return response.data.data;
}
