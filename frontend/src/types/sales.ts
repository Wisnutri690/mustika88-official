import type { PaginationMeta } from './api';
import type { RecentSaleItem } from './dashboard';

export type SalesRecordItem = RecentSaleItem;

export interface SalesSummary {
  totalUnitsSold: number;
  totalActualRevenue: string;
  totalCatalogPrice: string;
  totalNegotiationDiff: string;
}

export interface AdminSalesListQuery {
  startDate?: string;
  endDate?: string;
  marketingId?: string;
  vehicleId?: string;
  status?: 'COMPLETED';
  page?: number;
  limit?: number;
}

export interface AdminSalesListResponse {
  items: SalesRecordItem[];
  summary: SalesSummary;
  pagination: PaginationMeta;
}
