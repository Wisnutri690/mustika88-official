import { apiClient } from './api';
import type { HealthStatusResponse } from '../types/health';

export async function getHealthStatus(): Promise<HealthStatusResponse> {
  const response = await apiClient.get<HealthStatusResponse>('/health');
  return response.data;
}
