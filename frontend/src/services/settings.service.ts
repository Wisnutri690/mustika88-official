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

export async function uploadAdminLogo(file: File): Promise<WebsiteSettingItem> {
  const formData = new FormData();
  formData.append('logo', file);
  const response = await apiClient.post<
    ApiSuccessResponse<{ settings: WebsiteSettingItem; logoUrl: string }>
  >('/admin/settings/logo', formData, { timeout: 30000 });
  return response.data.data.settings;
}
