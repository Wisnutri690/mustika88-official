import { prisma } from '../config/prisma';
import { formatDecimalToString } from '../utils/decimal';
import { getWibCurrentMonthWindow, getWibLastNMonths } from '../utils/dateWib';
import { serializeSalesRecord, type SerializedSalesRecord } from './sales.service';

interface KpiSummaryRow {
  availableStock: bigint;
  activeMarketingCount: bigint;
  unreadLeadCount: bigint;
  incomingWhatsappLeads: bigint;
  vehiclesSoldThisMonth: bigint;
  monthlyActualRevenue: { toString(): string } | string | bigint;
  totalActualRevenue: { toString(): string } | string | bigint;
}

interface MonthlyBucketRow {
  monthKey: string;
  totalCount: bigint;
}

interface LeaderboardRow {
  marketingId: string | null;
  marketingName: string;
  unitsSold: bigint;
  totalActualRevenue: { toString(): string } | string | bigint;
}

export interface DashboardRecentLeadItem {
  id: string;
  leadCode: string;
  customerPhone: string;
  vehicleId: string | null;
  vehicleNameSnapshot: string | null;
  marketingId: string | null;
  marketingNameSnapshot: string | null;
  assignmentType: string;
  leadSource: string;
  notificationStatus: string;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DashboardRecentVehicleItem {
  id: string;
  name: string;
  slug: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  condition: string;
  catalogPrice: string;
  status: string;
  isFeatured: boolean;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DashboardOverviewResult {
  kpis: {
    availableStock: number;
    vehiclesSoldThisMonth: number;
    totalActualRevenue: string;
    monthlyActualRevenue: string;
    incomingWhatsappLeads: number;
    activeMarketingCount: number;
    currentMonthWib: string;
  };
  unreadNotificationCount: number;
  monthlyAnalytics: Array<{
    month: string;
    label: string;
    leadVolume: number;
    completedSales: number;
  }>;
  marketingLeaderboard: Array<{
    marketingId: string | null;
    marketingName: string;
    unitsSold: number;
    totalActualRevenue: string;
  }>;
  recentSales: SerializedSalesRecord[];
  recentLeads: DashboardRecentLeadItem[];
  recentVehicles: DashboardRecentVehicleItem[];
}

export async function getDashboardOverview(
  referenceDate: Date = new Date()
): Promise<DashboardOverviewResult> {
  const currentMonth = getWibCurrentMonthWindow(referenceDate);
  const sixMonths = getWibLastNMonths(6, referenceDate);
  const sixMonthStartUtc = sixMonths[0].startUtc;
  const sixMonthEndExclusiveUtc = sixMonths[sixMonths.length - 1].endExclusiveUtc;

  const [
    kpiRows,
    monthlyLeadRows,
    monthlySalesRows,
    leaderboardRows,
    recentSalesRecords,
    recentLeads,
    recentVehicleRows,
  ] = await Promise.all([
    prisma.$queryRaw<KpiSummaryRow[]>`
      SELECT
        (SELECT COUNT(*)::bigint FROM "Vehicle" WHERE "status" = 'AVAILABLE' AND "isArchived" = false) AS "availableStock",
        (SELECT COUNT(*)::bigint FROM "Marketing" WHERE "isActive" = true AND "status" = 'ACTIVE') AS "activeMarketingCount",
        (SELECT COUNT(*)::bigint FROM "LeadNotification" WHERE "isRead" = false) AS "unreadLeadCount",
        (SELECT COUNT(*)::bigint FROM "LeadNotification" WHERE "createdAt" >= ${currentMonth.startUtc} AND "createdAt" < ${currentMonth.endExclusiveUtc}) AS "incomingWhatsappLeads",
        (SELECT COUNT(*)::bigint FROM "SalesRecord" WHERE "status" = 'COMPLETED' AND "createdAt" >= ${currentMonth.startUtc} AND "createdAt" < ${currentMonth.endExclusiveUtc}) AS "vehiclesSoldThisMonth",
        (SELECT COALESCE(SUM("actualSellingPrice"), 0)::DECIMAL(15,0) FROM "SalesRecord" WHERE "status" = 'COMPLETED' AND "createdAt" >= ${currentMonth.startUtc} AND "createdAt" < ${currentMonth.endExclusiveUtc}) AS "monthlyActualRevenue",
        (SELECT COALESCE(SUM("actualSellingPrice"), 0)::DECIMAL(15,0) FROM "SalesRecord" WHERE "status" = 'COMPLETED') AS "totalActualRevenue"
    `,
    prisma.$queryRaw<MonthlyBucketRow[]>`
      SELECT
        to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS "monthKey",
        COUNT(*)::bigint AS "totalCount"
      FROM "LeadNotification"
      WHERE "createdAt" >= ${sixMonthStartUtc}
        AND "createdAt" < ${sixMonthEndExclusiveUtc}
      GROUP BY 1
    `,
    prisma.$queryRaw<MonthlyBucketRow[]>`
      SELECT
        to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS "monthKey",
        COUNT(*)::bigint AS "totalCount"
      FROM "SalesRecord"
      WHERE "status" = 'COMPLETED'
        AND "createdAt" >= ${sixMonthStartUtc}
        AND "createdAt" < ${sixMonthEndExclusiveUtc}
      GROUP BY 1
    `,
    prisma.$queryRaw<LeaderboardRow[]>`
      SELECT
        s."marketingId" AS "marketingId",
        COALESCE(m."name", MAX(s."marketingNameSnapshot")) AS "marketingName",
        COUNT(s."id")::bigint AS "unitsSold",
        COALESCE(SUM(s."actualSellingPrice"), 0)::DECIMAL(15,0) AS "totalActualRevenue"
      FROM "SalesRecord" s
      LEFT JOIN "Marketing" m ON m."id" = s."marketingId"
      WHERE s."status" = 'COMPLETED'
      GROUP BY s."marketingId", m."name", COALESCE(s."marketingId", s."marketingNameSnapshot")
      ORDER BY COUNT(s."id") DESC, COALESCE(SUM(s."actualSellingPrice"), 0) DESC, COALESCE(m."name", MAX(s."marketingNameSnapshot")) ASC
    `,
    prisma.salesRecord.findMany({
      where: { status: 'COMPLETED' },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 5,
    }),
    prisma.leadNotification.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 5,
      select: {
        id: true,
        leadCode: true,
        customerPhone: true,
        vehicleId: true,
        vehicleNameSnapshot: true,
        marketingId: true,
        marketingNameSnapshot: true,
        assignmentType: true,
        leadSource: true,
        notificationStatus: true,
        isRead: true,
        readAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.vehicle.findMany({
      where: { isArchived: false },
      orderBy: [{ createdAt: 'desc' }],
      take: 5,
      select: {
        id: true,
        name: true,
        slug: true,
        brand: true,
        model: true,
        year: true,
        category: true,
        condition: true,
        catalogPrice: true,
        status: true,
        isFeatured: true,
        isArchived: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
  ]);

  const kpi = kpiRows[0];

  const leadMap = new Map<string, number>();
  for (const row of monthlyLeadRows) {
    leadMap.set(row.monthKey, Number(row.totalCount));
  }

  const salesMap = new Map<string, number>();
  for (const row of monthlySalesRows) {
    salesMap.set(row.monthKey, Number(row.totalCount));
  }

  const monthlyAnalytics = sixMonths.map((window) => ({
    month: window.monthKey,
    label: window.label,
    leadVolume: leadMap.get(window.monthKey) ?? 0,
    completedSales: salesMap.get(window.monthKey) ?? 0,
  }));

  const marketingLeaderboard = leaderboardRows.map((row) => ({
    marketingId: row.marketingId,
    marketingName: row.marketingName,
    unitsSold: Number(row.unitsSold),
    totalActualRevenue: formatDecimalToString(row.totalActualRevenue),
  }));

  const recentVehicles: DashboardRecentVehicleItem[] = recentVehicleRows.map((v) => ({
    ...v,
    catalogPrice: formatDecimalToString(v.catalogPrice),
  }));

  return {
    kpis: {
      availableStock: kpi ? Number(kpi.availableStock) : 0,
      vehiclesSoldThisMonth: kpi ? Number(kpi.vehiclesSoldThisMonth) : 0,
      totalActualRevenue: kpi ? formatDecimalToString(kpi.totalActualRevenue) : '0',
      monthlyActualRevenue: kpi ? formatDecimalToString(kpi.monthlyActualRevenue) : '0',
      incomingWhatsappLeads: kpi ? Number(kpi.incomingWhatsappLeads) : 0,
      activeMarketingCount: kpi ? Number(kpi.activeMarketingCount) : 0,
      currentMonthWib: currentMonth.monthKey,
    },
    unreadNotificationCount: kpi ? Number(kpi.unreadLeadCount) : 0,
    monthlyAnalytics,
    marketingLeaderboard,
    recentSales: recentSalesRecords.map(serializeSalesRecord),
    recentLeads,
    recentVehicles,
  };
}
