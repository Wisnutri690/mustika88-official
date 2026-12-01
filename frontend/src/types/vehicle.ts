import type { PaginationMeta } from './api';
import type { RecentSaleItem } from './dashboard';
import type { VehicleMediaItem } from './media';

export type VehicleCondition = 'NEW' | 'USED';
export type VehicleStatus = 'DRAFT' | 'AVAILABLE' | 'BOOKING' | 'SOLD';
export type EditableVehicleStatus = 'DRAFT' | 'AVAILABLE' | 'BOOKING';
export type VehicleSortOption = 'newest' | 'oldest' | 'price_asc' | 'price_desc';

export interface VehicleItem {
  id: string;
  name: string;
  slug: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  condition: VehicleCondition;
  catalogPrice: string;
  status: VehicleStatus;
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
  mediaCount?: number;
}

export interface VehicleDetailItem extends VehicleItem {
  salesCount: number;
}

export interface AdminVehicleListQuery {
  search?: string;
  category?: string;
  condition?: VehicleCondition;
  status?: VehicleStatus;
  includeArchived?: boolean;
  isFeatured?: boolean;
  sort?: VehicleSortOption;
  page?: number;
  limit?: number;
}

export interface AdminVehicleListResponse {
  items: VehicleItem[];
  pagination: PaginationMeta;
}

export interface CreateVehiclePayload {
  name: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  condition: VehicleCondition;
  catalogPrice: string;
  status: EditableVehicleStatus;
  isFeatured: boolean;
  transmission?: string | null;
  fuelType?: string | null;
  mileage?: number | null;
  color?: string | null;
  engineCapacity?: string | null;
  description?: string | null;
  specifications?: Record<string, unknown> | null;
}

export type UpdateVehiclePayload = Partial<Omit<CreateVehiclePayload, 'status'>>;

export interface DeleteVehicleResult {
  action: 'ARCHIVED' | 'DELETED';
  vehicleId: string;
  enqueuedCleanupCount: number;
}

export interface MarkVehicleSoldPayload {
  actualSellingPrice: string;
  marketingId: string;
  buyerName?: string | null;
  paymentMethod?: string | null;
  notes?: string | null;
}

export interface MarkVehicleSoldResult {
  sale: RecentSaleItem;
  vehicle: VehicleItem;
}
