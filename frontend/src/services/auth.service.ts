import {
  apiClient,
  clearInMemoryCsrfToken,
  refreshCsrfToken,
  setInMemoryCsrfToken,
} from './api';
import type { ApiSuccessResponse } from '../types/api';
import type {
  AdminProfile,
  ChangePasswordPayload,
  LoginPayload,
  LoginResponseData,
} from '../types/auth';

export async function fetchCsrfToken(): Promise<string | null> {
  return refreshCsrfToken();
}

export async function loginAdmin(payload: LoginPayload): Promise<LoginResponseData> {
  const response = await apiClient.post<ApiSuccessResponse<LoginResponseData>>(
    '/auth/login',
    payload
  );
  const data = response.data.data;
  setInMemoryCsrfToken(data.csrfToken);
  return data;
}

export async function getMe(): Promise<AdminProfile> {
  const response = await apiClient.get<
    ApiSuccessResponse<{ admin: AdminProfile; csrfToken?: string }>
  >('/auth/me');
  if (response.data.data.csrfToken) {
    setInMemoryCsrfToken(response.data.data.csrfToken);
  }
  return response.data.data.admin;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await apiClient.post<ApiSuccessResponse<{ message: string }>>('/auth/logout');
  } finally {
    clearInMemoryCsrfToken();
  }
}

export async function changeAdminPassword(
  payload: ChangePasswordPayload
): Promise<{ message: string }> {
  const response = await apiClient.put<ApiSuccessResponse<{ message: string }>>(
    '/auth/change-password',
    payload
  );
  return response.data.data;
}
