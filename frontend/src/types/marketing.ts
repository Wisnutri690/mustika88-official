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
  isNextRoulette?: boolean;
  roulettePosition?: number | null;
  createdAt: string;
  updatedAt: string;
  performance: MarketingPerformanceSummary;
}

export interface CreateMarketingPayload {
  name: string;
  phone?: string | null;
  photoUrl?: string | null;
  photo?: File | null;
  bio?: string | null;
  status: MarketingStatus;
  isActive: boolean;
  sortOrder: number;
}

export type UpdateMarketingPayload = Partial<CreateMarketingPayload>;
