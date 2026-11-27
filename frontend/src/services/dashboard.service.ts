import { apiClient } from './api';
import type { ApiSuccessResponse, PaginationMeta } from '../types/api';
import type { DashboardOverviewData } from '../types/dashboard';

interface NotificationCountSummaryResponse {
  items: unknown[];
  unreadCount: number;
  pagination: PaginationMeta;
}

export async function getDashboardOverview(): Promise<DashboardOverviewData> {
  const response = await apiClient.get<ApiSuccessResponse<DashboardOverviewData>>(
    '/admin/dashboard/overview'
  );
  return response.data.data;
}

export async function getUnreadNotificationCount(): Promise<number> {
  const response = await apiClient.get<ApiSuccessResponse<NotificationCountSummaryResponse>>(
    '/admin/notifications',
    {
      params: { limit: 1 },
    }
  );
  return response.data.data.unreadCount;
}
