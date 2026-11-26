export interface HealthStatusResponse {
  success: boolean;
  data: {
    service: string;
    status: 'ok' | 'degraded';
    database: 'connected' | 'disconnected';
    timestamp: string;
  };
}
