import { prisma } from '../config/prisma';
import { formatDecimalToString } from '../utils/decimal';
import { getWibCurrentMonthWindow, getWibLastNMonths } from '../utils/dateWib';
import { serializeSalesRecord, type SerializedSalesRecord } from './sales.service';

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

export interface DashboardOverviewResult {
  kpis: {
    availableStock: number;
    vehiclesSoldThisMonth: number;
    totalActualRevenue: string;
    monthlyActualRevenue: string;
    incomingWhatsappLeads: number;
    currentMonthWib: string;
  };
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
}

export async function getDashboardOverview(
  referenceDate: Date = new Date()
): Promise<DashboardOverviewResult> {
  const currentMonth = getWibCurrentMonthWindow(referenceDate);
  const sixMonths = getWibLastNMonths(6, referenceDate);
  const sixMonthStartUtc = sixMonths[0].startUtc;
  const sixMonthEndExclusiveUtc = sixMonths[sixMonths.length - 1].endExclusiveUtc;

  const [
    availableStock,
    monthlySalesAgg,
    totalSalesRevenueAgg,
    incomingWhatsappLeads,
    monthlyLeadRows,
    monthlySalesRows,
    leaderboardRows,
    recentSalesRecords,
  ] = await Promise.all([
    prisma.vehicle.count({
      where: {
        status: 'AVAILABLE',
        isArchived: false,
      },
    }),
    prisma.salesRecord.aggregate({
      where: {
        status: 'COMPLETED',
        createdAt: {
          gte: currentMonth.startUtc,
          lt: currentMonth.endExclusiveUtc,
        },
      },
      _count: { id: true },
      _sum: { actualSellingPrice: true },
    }),
    prisma.salesRecord.aggregate({
      where: {
        status: 'COMPLETED',
      },
      _sum: { actualSellingPrice: true },
    }),
    prisma.leadNotification.count({
      where: {
        createdAt: {
          gte: currentMonth.startUtc,
          lt: currentMonth.endExclusiveUtc,
        },
      },
    }),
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
  ]);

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

  return {
    kpis: {
      availableStock,
      vehiclesSoldThisMonth: monthlySalesAgg._count.id,
      totalActualRevenue: totalSalesRevenueAgg._sum.actualSellingPrice
        ? formatDecimalToString(totalSalesRevenueAgg._sum.actualSellingPrice)
        : '0',
      monthlyActualRevenue: monthlySalesAgg._sum.actualSellingPrice
        ? formatDecimalToString(monthlySalesAgg._sum.actualSellingPrice)
        : '0',
      incomingWhatsappLeads,
      currentMonthWib: currentMonth.monthKey,
    },
    monthlyAnalytics,
    marketingLeaderboard,
    recentSales: recentSalesRecords.map(serializeSalesRecord),
  };
}
