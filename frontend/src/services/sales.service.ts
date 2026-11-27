import { apiClient } from './api';
import type { ApiSuccessResponse } from '../types/api';
import type {
  AdminSalesListQuery,
  AdminSalesListResponse,
  SalesRecordItem,
} from '../types/sales';

export async function listAdminSales(
  query: AdminSalesListQuery = {}
): Promise<AdminSalesListResponse> {
  const params: Record<string, string | number> = {};
  if (query.startDate) params.startDate = query.startDate;
  if (query.endDate) params.endDate = query.endDate;
  if (query.marketingId) params.marketingId = query.marketingId;
  if (query.vehicleId) params.vehicleId = query.vehicleId;
  if (query.status) params.status = query.status;
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;

  const response = await apiClient.get<ApiSuccessResponse<AdminSalesListResponse>>(
    '/admin/sales',
    { params }
  );
  return response.data.data;
}

export async function getAdminSaleById(id: string): Promise<SalesRecordItem> {
  const response = await apiClient.get<ApiSuccessResponse<{ sale: SalesRecordItem }>>(
    `/admin/sales/${id}`
  );
  return response.data.data.sale;
}

export interface DeleteSaleResult {
  deletedId: string;
  vehicleId: string;
  revertedVehicleStatus: 'AVAILABLE' | null;
}

export async function deleteAdminSale(id: string): Promise<DeleteSaleResult> {
  const response = await apiClient.delete<ApiSuccessResponse<DeleteSaleResult>>(
    `/admin/sales/${id}`
  );
  return response.data.data;
}
