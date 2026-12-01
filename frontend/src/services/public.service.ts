import { apiClient } from './api';
import type { ApiSuccessResponse } from '../types/api';
import type {
  CreatePublicWhatsappLeadPayload,
  CreatePublicWhatsappLeadResult,
  PublicMarketingItem,
  PublicVehicleItem,
  PublicVehicleListResponse,
  PublicVehicleQuery,
} from '../types/public';
import type { WebsiteSettingItem } from '../types/settings';

export async function getPublicSettings(): Promise<WebsiteSettingItem> {
  const response = await apiClient.get<
    ApiSuccessResponse<{ settings: WebsiteSettingItem }>
  >('/public/settings');
  return response.data.data.settings;
}

export async function listPublicVehicles(
  query: PublicVehicleQuery = {}
): Promise<PublicVehicleListResponse> {
  const params: Record<string, string | number> = {};
  if (query.search) params.search = query.search;
  if (query.category) params.category = query.category;
  if (query.condition) params.condition = query.condition;
  if (query.status) params.status = query.status;
  if (query.featured !== undefined) {
    params.featured = query.featured ? 'true' : 'false';
  }
  if (query.sort) params.sort = query.sort;
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;

  const response = await apiClient.get<
    ApiSuccessResponse<PublicVehicleListResponse>
  >('/public/vehicles', { params });
  return response.data.data;
}

export async function getPublicVehicleByIdOrSlug(
  idOrSlug: string
): Promise<PublicVehicleItem> {
  const response = await apiClient.get<
    ApiSuccessResponse<{ vehicle: PublicVehicleItem }>
  >(`/public/vehicles/${encodeURIComponent(idOrSlug)}`);
  return response.data.data.vehicle;
}

export async function listPublicMarketings(): Promise<PublicMarketingItem[]> {
  const response = await apiClient.get<
    ApiSuccessResponse<{ items: PublicMarketingItem[] }>
  >('/public/marketings');
  return response.data.data.items;
}

export async function createPublicWhatsappLead(
  payload: CreatePublicWhatsappLeadPayload,
  idempotencyKey: string
): Promise<CreatePublicWhatsappLeadResult> {
  const response = await apiClient.post<
    ApiSuccessResponse<CreatePublicWhatsappLeadResult>
  >('/public/leads/whatsapp', payload, {
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
  });
  return response.data.data;
}

export const DEFAULT_SHOWROOM_WA_MESSAGE =
  'Halo Mustika 88, kami mengunjungi situs resmi Mustika 88 dan ingin mendiskusikan pengadaan kendaraan komersial serta ketersediaan armada angkutan.';

export function normalizeWhatsappDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function buildShowroomAdminWhatsappUrl(
  officialWhatsappNumber: string | null | undefined,
  message: string = DEFAULT_SHOWROOM_WA_MESSAGE
): string | null {
  const waDigits = normalizeWhatsappDigits(officialWhatsappNumber ?? '');
  if (!waDigits) {
    return null;
  }
  return `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`;
}

export function buildFallbackWhatsappUrl(
  officialWhatsappNumber: string,
  vehicleName?: string | null,
  marketingName?: string | null
): string {
  const waDigits = normalizeWhatsappDigits(officialWhatsappNumber);
  if (!waDigits) {
    return '#';
  }

  let message =
    'Halo Mustika 88, kami ingin mendiskusikan pengadaan armada angkutan dan ketersediaan kendaraan komersial di Mustika 88.';
  if (vehicleName && marketingName) {
    message = `Halo Mustika 88, kami meninjau unit ${vehicleName} untuk pengadaan armada dan ingin terhubung dengan konsultan ${marketingName}. Mohon konfirmasi status ketersediaannya.`;
  } else if (vehicleName) {
    message = `Halo Mustika 88, kami meninjau unit ${vehicleName} untuk pengadaan armada. Mohon konfirmasi status ketersediaan dan jadwal inspeksinya.`;
  } else if (marketingName) {
    message = `Halo Mustika 88, kami ingin mendiskusikan spesifikasi armada angkutan bersama konsultan ${marketingName}.`;
  }

  return `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`;
}

export function extractSafeVideoEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }

    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const watchId = parsed.searchParams.get('v');
      if (watchId && /^[\w-]{6,20}$/.test(watchId)) {
        return `https://www.youtube.com/embed/${watchId}`;
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === 'embed' || parts[0] === 'shorts') &&
        /^[\w-]{6,20}$/.test(parts[1])
      ) {
        return `https://www.youtube.com/embed/${parts[1]}`;
      }
    }

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^[\w-]{6,20}$/.test(id)) {
        return `https://www.youtube.com/embed/${id}`;
      }
    }

    if (host === 'vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }

    return null;
  } catch {
    return null;
  }
}
