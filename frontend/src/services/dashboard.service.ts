import { apiClient } from './api';
import type { ApiSuccessResponse } from '../types/api';
import type { DashboardOverviewData } from '../types/dashboard';

export async function getDashboardOverview(): Promise<DashboardOverviewData> {
  const response = await apiClient.get<ApiSuccessResponse<DashboardOverviewData>>(
    '/admin/dashboard/overview'
  );
  return response.data.data;
}

export async function getUnreadNotificationCount(): Promise<number> {
  const response = await apiClient.get<ApiSuccessResponse<{ unreadCount: number }>>(
    '/admin/notifications/unread-count'
  );
  return response.data.data.unreadCount;
}
