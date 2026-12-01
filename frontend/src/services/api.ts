import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorResponse, ApiSuccessResponse } from '../types/api';

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (!configured) {
    return '/api';
  }
  const normalized = configured.replace(/\/+$/, '');
  if (!normalized || normalized === '/api') {
    return '/api';
  }
  if (
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(normalized) &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return '/api';
  }
  // Di production (Vercel frontend dengan rewrite /api/(.*) -> mustika88-backend.vercel.app/api/$1),
  // paksa gunakan path same-site '/api' agar cookie HttpOnly & CSRF tidak diblokir browser cross-domain.
  if (
    import.meta.env.PROD &&
    typeof window !== 'undefined' &&
    /^https?:\/\/mustika88-backend\.vercel\.app(\/api)?$/i.test(normalized) &&
    window.location.hostname.toLowerCase() !== 'mustika88-backend.vercel.app'
  ) {
    return '/api';
  }
  return normalized;
}

const API_BASE_URL = resolveApiBaseUrl();
const CSRF_COOKIE_NAME = 'mustika88_csrf';
const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _csrfRetried?: boolean;
}

export interface ExtractedApiError {
  code: string;
  message: string;
  status?: number;
  details?: unknown;
  fieldErrors?: Record<string, string[]>;
}

let inMemoryCsrfToken: string | null = null;
let csrfRefreshPromise: Promise<string | null> | null = null;
let unauthorizedHandler: (() => void) | null = null;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function setInMemoryCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token && token.trim().length > 0 ? token.trim() : null;
}

export function getInMemoryCsrfToken(): string | null {
  return inMemoryCsrfToken;
}

export function clearInMemoryCsrfToken(): void {
  inMemoryCsrfToken = null;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined' || !document.cookie) {
    return null;
  }

  const pairs = document.cookie.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) {
      continue;
    }
    const key = pair.slice(0, idx).trim();
    if (key === CSRF_COOKIE_NAME) {
      const rawValue = pair.slice(idx + 1).trim();
      try {
        const decoded = decodeURIComponent(rawValue);
        return decoded.length > 0 ? decoded : null;
      } catch {
        return rawValue.length > 0 ? rawValue : null;
      }
    }
  }
  return null;
}

export async function refreshCsrfToken(): Promise<string | null> {
  if (csrfRefreshPromise) {
    return csrfRefreshPromise;
  }

  csrfRefreshPromise = axios
    .get<ApiSuccessResponse<{ csrfToken: string }>>(`${API_BASE_URL}/auth/csrf-token`, {
      withCredentials: true,
      timeout: 10000,
    })
    .then((response) => {
      const token = response.data?.data?.csrfToken ?? null;
      setInMemoryCsrfToken(token);
      return token;
    })
    .finally(() => {
      csrfRefreshPromise = null;
    });

  return csrfRefreshPromise;
}

async function resolveCsrfTokenForMutation(): Promise<string | null> {
  if (inMemoryCsrfToken) {
    return inMemoryCsrfToken;
  }

  const cookieToken = readCsrfCookie();
  if (cookieToken) {
    inMemoryCsrfToken = cookieToken;
    return cookieToken;
  }

  return refreshCsrfToken();
}

function normalizeHeaders(config: InternalAxiosRequestConfig): AxiosHeaders {
  if (config.headers instanceof AxiosHeaders) {
    return config.headers;
  }
  const normalized = new AxiosHeaders(config.headers);
  config.headers = normalized;
  return normalized;
}

function isAuthEndpointWithoutRedirect(url: string | undefined): boolean {
  if (!url) {
    return false;
  }
  return url.includes('/auth/login') || url.includes('/auth/me');
}

apiClient.interceptors.request.use(async (config) => {
  const headers = normalizeHeaders(config);

  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    headers.delete('Content-Type');
  }

  const method = config.method?.toUpperCase() ?? 'GET';
  const requestUrl = config.url ?? '';
  const requiresCsrf =
    MUTATION_METHODS.has(method) &&
    !requestUrl.includes('/auth/login') &&
    !requestUrl.includes('/public/');

  if (requiresCsrf) {
    const token = await resolveCsrfTokenForMutation();
    if (token) {
      headers.set('X-CSRF-Token', token);
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }

    const originalConfig = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const payload = error.response?.data as Partial<ApiErrorResponse> | undefined;
    const errorCode = payload?.error?.code;

    if (
      status === 403 &&
      errorCode === 'CSRF_INVALID' &&
      originalConfig &&
      !originalConfig._csrfRetried &&
      !originalConfig.url?.includes('/auth/login')
    ) {
      originalConfig._csrfRetried = true;
      try {
        const freshToken = await refreshCsrfToken();
        if (freshToken) {
          const headers = normalizeHeaders(originalConfig);
          headers.set('X-CSRF-Token', freshToken);
          return apiClient(originalConfig);
        }
      } catch {
      }
    }

    if (status === 401 && !isAuthEndpointWithoutRedirect(originalConfig?.url)) {
      clearInMemoryCsrfToken();
      unauthorizedHandler?.();
    }

    return Promise.reject(error);
  }
);

function parseFieldErrors(details: unknown): Record<string, string[]> | undefined {
  if (!details || typeof details !== 'object') {
    return undefined;
  }
  const maybeFieldErrors = (details as { fieldErrors?: unknown }).fieldErrors;
  if (!maybeFieldErrors || typeof maybeFieldErrors !== 'object') {
    return undefined;
  }
  const result: Record<string, string[]> = {};
  for (const [key, val] of Object.entries(maybeFieldErrors)) {
    if (Array.isArray(val) && val.length > 0) {
      result[key] = val.filter((item): item is string => typeof item === 'string');
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

export function extractApiError(
  error: unknown,
  fallbackMessage = 'Terjadi kesalahan saat memproses permintaan.'
): ExtractedApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as Partial<ApiErrorResponse> | undefined;

    if (data && data.success === false && data.error) {
      return {
        code: data.error.code || 'API_ERROR',
        message: data.error.message || fallbackMessage,
        status,
        details: data.error.details,
        fieldErrors: parseFieldErrors(data.error.details),
      };
    }

    if (error.code === 'ECONNABORTED') {
      return {
        code: 'REQUEST_TIMEOUT',
        message: 'Permintaan ke server melebihi batas waktu. Silakan coba lagi.',
        status,
      };
    }

    if (!error.response) {
      return {
        code: 'NETWORK_ERROR',
        message: 'Tidak dapat terhubung ke server backend. Periksa koneksi atau status server.',
      };
    }

    return {
      code: `HTTP_${status ?? 'ERROR'}`,
      message: error.message || fallbackMessage,
      status,
    };
  }

  if (error instanceof Error) {
    return {
      code: 'CLIENT_ERROR',
      message: error.message || fallbackMessage,
    };
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: fallbackMessage,
  };
}
