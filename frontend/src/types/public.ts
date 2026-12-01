import type { PaginationMeta } from './api';
import type { VehicleMediaItem } from './media';
import type { VehicleCondition } from './vehicle';

export type PublicVehicleStatus = 'AVAILABLE' | 'BOOKING' | 'SOLD';
export type PublicCatalogStatusFilter = 'AVAILABLE' | 'BOOKING';
export type PublicVehicleSortOption = 'newest' | 'price_asc' | 'price_desc';

export interface PublicVehicleItem {
  id: string;
  name: string;
  slug: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  condition: VehicleCondition;
  catalogPrice: string;
  status: PublicVehicleStatus;
  isFeatured: boolean;
  isArchived: boolean;
  transmission: string | null;
  fuelType: string | null;
  mileage: number | null;
  color: string | null;
  engineCapacity: string | null;
  description: string | null;
  specifications: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  media?: VehicleMediaItem[];
  primaryImageUrl?: string | null;
}

export interface PublicVehicleQuery {
  search?: string;
  category?: string;
  condition?: VehicleCondition;
  status?: PublicCatalogStatusFilter;
  featured?: boolean;
  sort?: PublicVehicleSortOption;
  page?: number;
  limit?: number;
}

export interface PublicVehicleListResponse {
  items: PublicVehicleItem[];
  pagination: PaginationMeta;
}

export interface PublicMarketingItem {
  id: string;
  name: string;
  photoUrl: string | null;
  bio: string | null;
  status: 'ACTIVE' | string;
  sortOrder: number;
}

export type PublicAssignmentType = 'AUTO_ROUND_ROBIN' | 'MANUAL_SELECTION';
export type PublicLeadSource =
  | 'WEBSITE_CATALOG'
  | 'WEBSITE_DETAIL'
  | 'FLOATING_WA';

export interface CreatePublicWhatsappLeadPayload {
  customerPhone?: string;
  vehicleId?: string | null;
  assignmentType: PublicAssignmentType;
  marketingId?: string | null;
  leadSource: PublicLeadSource;
}

export interface PublicMarketingSummary {
  id: string;
  name: string;
  photoUrl: string | null;
  bio: string | null;
}

export interface PublicWhatsappLeadResponse {
  id: string;
  leadCode: string;
  assignmentType: string;
  leadSource: string;
  notificationStatus: string;
  vehicleId: string | null;
  vehicleNameSnapshot: string | null;
  vehicleCatalogPrice: string | null;
  assignedMarketing: PublicMarketingSummary | null;
  whatsappRedirectUrl: string;
  officialWhatsappNumber: string;
  createdAt: string;
}

export interface CreatePublicWhatsappLeadResult {
  lead: PublicWhatsappLeadResponse;
  isIdempotentReplay: boolean;
}

export interface WhatsappLeadTriggerOptions {
  vehicleId?: string;
  vehicleName?: string;
  vehicleCatalogPrice?: string;
  vehicleStatus?: PublicVehicleStatus;
  vehicleImageUrl?: string | null;
  preselectedMarketingId?: string;
  preselectedMarketingName?: string;
  leadSource?: PublicLeadSource;
}
