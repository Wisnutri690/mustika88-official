import { apiClient } from './api';
import type { ApiSuccessResponse } from '../types/api';
import type {
  AdminNotificationsListResponse,
  AdminNotificationsQuery,
  LeadNotificationItem,
} from '../types/notification';

export async function listAdminNotifications(
  query: AdminNotificationsQuery = {}
): Promise<AdminNotificationsListResponse> {
  const params: Record<string, string | number> = {};
  if (query.startDate) params.startDate = query.startDate;
  if (query.endDate) params.endDate = query.endDate;
  if (query.marketingId) params.marketingId = query.marketingId;
  if (query.vehicleId) params.vehicleId = query.vehicleId;
  if (query.isRead !== undefined) params.isRead = query.isRead ? 'true' : 'false';
  if (query.notificationStatus) params.notificationStatus = query.notificationStatus;
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;

  const response = await apiClient.get<ApiSuccessResponse<AdminNotificationsListResponse>>(
    '/admin/notifications',
    { params }
  );
  return response.data.data;
}

export async function markNotificationAsRead(
  id: string
): Promise<LeadNotificationItem> {
  const response = await apiClient.patch<
    ApiSuccessResponse<{ notification: LeadNotificationItem }>
  >(`/admin/notifications/${id}/read`);
  return response.data.data.notification;
}
