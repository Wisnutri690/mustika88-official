import { apiClient } from './api';
import type { ApiSuccessResponse } from '../types/api';
import type {
  UpdateWebsiteSettingPayload,
  WebsiteSettingItem,
} from '../types/settings';

export async function getAdminSettings(): Promise<WebsiteSettingItem> {
  const response = await apiClient.get<ApiSuccessResponse<{ settings: WebsiteSettingItem }>>(
    '/admin/settings'
  );
  return response.data.data.settings;
}

export async function updateAdminSettings(
  payload: UpdateWebsiteSettingPayload
): Promise<WebsiteSettingItem> {
  const response = await apiClient.put<ApiSuccessResponse<{ settings: WebsiteSettingItem }>>(
    '/admin/settings',
    payload
  );
  return response.data.data.settings;
}
