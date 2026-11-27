import { apiClient } from './api';
import type { ApiSuccessResponse } from '../types/api';
import type {
  CreateMarketingPayload,
  MarketingItem,
  MarketingStatus,
  UpdateMarketingPayload,
} from '../types/marketing';

export async function listAdminMarketings(): Promise<MarketingItem[]> {
  const response = await apiClient.get<ApiSuccessResponse<{ items: MarketingItem[] }>>(
    '/admin/marketings'
  );
  return response.data.data.items;
}

export async function createMarketing(
  payload: CreateMarketingPayload
): Promise<MarketingItem> {
  const response = await apiClient.post<ApiSuccessResponse<{ marketing: MarketingItem }>>(
    '/admin/marketings',
    payload
  );
  return response.data.data.marketing;
}

export async function updateMarketing(
  id: string,
  payload: UpdateMarketingPayload
): Promise<MarketingItem> {
  const response = await apiClient.put<ApiSuccessResponse<{ marketing: MarketingItem }>>(
    `/admin/marketings/${id}`,
    payload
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
