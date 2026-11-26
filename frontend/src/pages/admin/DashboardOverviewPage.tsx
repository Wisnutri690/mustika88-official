import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Banknote,
  Calendar,
  Car,
  CheckCircle2,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';
import { MonthlyAnalyticsChart } from '../../components/admin/MonthlyAnalyticsChart';
import {
  DataTable,
  EmptyState,
  ErrorAlert,
  LoadingState,
  StatusBadge,
  type DataTableColumn,
} from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { extractApiError } from '../../services/api';
import { getDashboardOverview } from '../../services/dashboard.service';
import type { DashboardOverviewData, RecentSaleItem } from '../../types/dashboard';
import { formatDateTimeWib } from '../../utils/formatDate';
import { formatRupiah } from '../../utils/formatRupiah';

const RECENT_SALES_COLUMNS: DataTableColumn<RecentSaleItem>[] = [
  {
    key: 'vehicle',
    header: 'Kendaraan (Snapshot)',
    render: (row) => (
      <div>
        <div className="font-semibold text-slate-900">{row.vehicleNameSnapshot}</div>
        <div className="text-xs text-slate-500">
          {row.vehicleBrandSnapshot} {row.vehicleModelSnapshot} ({row.vehicleYearSnapshot})
        </div>
      </div>
    ),
  },
  {
    key: 'marketing',
    header: 'Marketing',
    render: (row) => (
      <span className="font-medium text-slate-800">{row.marketingNameSnapshot}</span>
    ),
  },
  {
    key: 'catalogPrice',
    header: 'Catalog Price',
    align: 'right',
    render: (row) => (
      <span className="font-medium text-slate-600 whitespace-nowrap">
        {formatRupiah(row.catalogPriceSnapshot)}
      </span>
    ),
  },
  {
    key: 'actualSellingPrice',
    header: 'Actual Selling Price',
    align: 'right',
    render: (row) => (
      <span className="font-bold text-slate-900 whitespace-nowrap">
        {formatRupiah(row.actualSellingPrice)}
      </span>
    ),
  },
  {
    key: 'negotiationDiff',
    header: 'Selisih Negosiasi',
    align: 'right',
    render: (row) => (
      <span className="font-medium text-amber-800 whitespace-nowrap">
        {formatRupiah(row.negotiationDiff)}
      </span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    align: 'center',
    render: (row) => <StatusBadge status={row.status} />,
  },
  {
    key: 'createdAt',
    header: 'Waktu Closing (WIB)',
    align: 'right',
    render: (row) => (
      <span className="text-xs text-slate-500 whitespace-nowrap">
        {formatDateTimeWib(row.createdAt)}
      </span>
    ),
  },
];

export function DashboardOverviewPage() {
  const { refreshUnreadCount } = useAuth();
  const [overview, setOverview] = useState<DashboardOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  const loadDashboard = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);
      setErrorCode(undefined);

      try {
        const data = await getDashboardOverview();
        setOverview(data);
        if (isManualRefresh) {
          void refreshUnreadCount();
        }
      } catch (err) {
        const parsed = extractApiError(
          err,
          'Gagal memuat ringkasan Dashboard Overview dari server.'
        );
        setErrorMessage(parsed.message);
        setErrorCode(parsed.code);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [refreshUnreadCount]
  );

  useEffect(() => {
    void loadDashboard(false);
  }, [loadDashboard]);

  if (loading && !overview) {
    return (
      <div className="space-y-6">
        <LoadingState message="Memuat Dashboard Overview showroom..." />
      </div>
    );
  }

  if (errorMessage && !overview) {
    return (
      <ErrorAlert
        title="Gagal Memuat Dashboard"
        message={errorMessage}
        code={errorCode}
        onRetry={() => void loadDashboard(false)}
      />
    );
  }

  if (!overview) {
    return null;
  }

  const { kpis, monthlyAnalytics, marketingLeaderboard, recentSales } = overview;

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Dashboard Overview
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
              <Calendar className="h-3.5 w-3.5 text-brand-accent" />
              Periode WIB: {kpis.currentMonthWib}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan performa inventaris, transaksi closing Dual Price, dan lead WhatsApp showroom.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/vehicles"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Kelola Kendaraan
          </Link>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Memperbarui...' : 'Muat Ulang Data'}
          </button>
        </div>
      </div>

      {errorMessage && (
        <ErrorAlert
          message={errorMessage}
          code={errorCode}
          onRetry={() => void loadDashboard(true)}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      {/* 4 KPI Cards Sejajar Horizontal (Strict Desktop-Only Grid) */}
      <div className="grid grid-cols-4 gap-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Available Stock
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Car className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {kpis.availableStock}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Unit berstatus AVAILABLE &amp; tidak diarsipkan
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Vehicles Sold This Month
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-brand-accent">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {kpis.vehiclesSoldThisMonth}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Omzet bulan ini:{' '}
            <span className="font-semibold text-slate-700">
              {formatRupiah(kpis.monthlyActualRevenue)}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Actual Revenue
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-900">
              <Banknote className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {formatRupiah(kpis.totalActualRevenue)}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Akumulasi aktual transaksi COMPLETED
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Incoming WhatsApp Leads
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <MessageSquare className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {kpis.incomingWhatsappLeads}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Lead masuk periode {kpis.currentMonthWib} (WIB)
          </p>
        </div>
      </div>

      {/* Analitik 6 Bulan + Marketing Leaderboard */}
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-7">
          <MonthlyAnalyticsChart data={monthlyAnalytics} />
        </div>

        <div className="col-span-5 flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-brand-accent" />
              <h3 className="text-base font-bold text-slate-900">
                Marketing Leaderboard
              </h3>
            </div>
            <Link
              to="/admin/marketing"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-accent hover:text-brand-accentHover"
            >
              Kelola Tim
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Peringkat tim marketing berdasarkan unit closing &amp; omzet aktual COMPLETED
          </p>

          <div className="mt-4 flex-1">
            {marketingLeaderboard.length === 0 ? (
              <EmptyState
                title="Belum ada performa closing"
                description="Leaderboard akan terisi otomatis setelah ada transaksi penjualan berstatus COMPLETED."
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      <th className="px-3 py-2.5">#</th>
                      <th className="px-3 py-2.5">Marketing</th>
                      <th className="px-3 py-2.5 text-center">Unit</th>
                      <th className="px-3 py-2.5 text-right">Omzet Aktual</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {marketingLeaderboard.map((item, idx) => (
                      <tr
                        key={`${item.marketingId ?? item.marketingName}-${idx}`}
                        className="hover:bg-slate-50"
                      >
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                              idx === 0
                                ? 'bg-amber-100 text-amber-900'
                                : idx === 1
                                  ? 'bg-slate-200 text-slate-800'
                                  : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {idx + 1}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-slate-900">
                          {item.marketingName}
                        </td>
                        <td className="px-3 py-2.5 text-center font-semibold text-slate-700">
                          {item.unitsSold}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-slate-900 whitespace-nowrap">
                          {formatRupiah(item.totalActualRevenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Completed Sales Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Transaksi Penjualan Terbaru (Dual Price Tracking)
            </h3>
            <p className="text-xs text-slate-500">
              Menampilkan maksimal 5 transaksi COMPLETED terbaru dengan snapshot harga katalog vs aktual.
            </p>
          </div>
          <Link
            to="/admin/sales"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:text-brand-accentHover"
          >
            Lihat Semua Riwayat Penjualan
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <DataTable
          columns={RECENT_SALES_COLUMNS}
          data={recentSales}
          keyExtractor={(row) => row.id}
          emptyTitle="Belum ada transaksi penjualan"
          emptyDescription="Transaksi akan muncul di sini setelah unit kendaraan di-closing melalui proses Mark as Sold."
        />
      </div>
    </div>
  );
}
