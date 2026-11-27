import type { PaginationMeta } from './api';

export type NotificationStatus = 'PENDING' | 'SENT' | 'DELIVERED' | 'FAILED';
export type AssignmentType = 'AUTO_ROUND_ROBIN' | 'MANUAL_SELECTION';
export type LeadSource =
  | 'WEBSITE_CATALOG'
  | 'WEBSITE_DETAIL'
  | 'FLOATING_WA'
  | 'HERMES_INBOUND';

export interface LeadNotificationItem {
  id: string;
  leadCode: string;
  idempotencyKey: string;
  customerPhone: string;
  vehicleId: string | null;
  vehicleNameSnapshot: string | null;
  marketingId: string | null;
  marketingNameSnapshot: string | null;
  assignmentType: AssignmentType;
  leadSource: LeadSource;
  notificationStatus: NotificationStatus;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminNotificationsQuery {
  startDate?: string;
  endDate?: string;
  marketingId?: string;
  vehicleId?: string;
  isRead?: boolean;
  notificationStatus?: NotificationStatus;
  page?: number;
  limit?: number;
}

export interface AdminNotificationsListResponse {
  items: LeadNotificationItem[];
  unreadCount: number;
  pagination: PaginationMeta;
}
