export type MarketingStatus = 'ACTIVE' | 'OFFLINE' | 'ON_LEAVE';

export interface MarketingPerformanceSummary {
  totalLeads: number;
  unitsSold: number;
  totalActualRevenue: string;
}

export interface MarketingItem {
  id: string;
  name: string;
  phone: string | null;
  photoUrl: string | null;
  bio: string | null;
  status: MarketingStatus;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  performance: MarketingPerformanceSummary;
}
