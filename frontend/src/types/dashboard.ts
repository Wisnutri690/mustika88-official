import type { LeadNotificationItem } from './notification';
import type { VehicleItem } from './vehicle';

export interface RecentSaleItem {
  id: string;
  vehicleId: string | null;
  marketingId: string | null;
  closedByAdminId: string | null;
  vehicleNameSnapshot: string;
  vehicleBrandSnapshot: string;
  vehicleModelSnapshot: string;
  vehicleYearSnapshot: number;
  marketingNameSnapshot: string;
  catalogPriceSnapshot: string;
  actualSellingPrice: string;
  negotiationDiff: string;
  status: 'COMPLETED';
  buyerName: string | null;
  paymentMethod: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardKpis {
  availableStock: number;
  vehiclesSoldThisMonth: number;
  totalActualRevenue: string;
  monthlyActualRevenue: string;
  incomingWhatsappLeads: number;
  activeMarketingCount?: number;
  currentMonthWib: string;
}

export interface MonthlyAnalyticsPoint {
  month: string;
  label: string;
  leadVolume: number;
  completedSales: number;
}

export interface MarketingLeaderboardItem {
  marketingId: string | null;
  marketingName: string;
  unitsSold: number;
  totalActualRevenue: string;
}

export interface DashboardOverviewData {
  kpis: DashboardKpis;
  unreadNotificationCount?: number;
  monthlyAnalytics: MonthlyAnalyticsPoint[];
  marketingLeaderboard: MarketingLeaderboardItem[];
  recentSales: RecentSaleItem[];
  recentLeads?: LeadNotificationItem[];
  recentVehicles?: VehicleItem[];
}
