import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Plus, RefreshCw } from 'lucide-react';
import {
  DataTable,
  ErrorAlert,
  LoadingState,
  StatusBadge,
  type DataTableColumn,
} from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { extractApiError } from '../../services/api';
import { getDashboardOverview } from '../../services/dashboard.service';
import type { DashboardOverviewData } from '../../types/dashboard';
import type { LeadNotificationItem } from '../../types/notification';
import type { VehicleItem } from '../../types/vehicle';
import { formatDateTimeWib } from '../../utils/formatDate';
import { formatRupiah } from '../../utils/formatRupiah';

const RECENT_LEADS_COLUMNS: DataTableColumn<LeadNotificationItem>[] = [
  {
    key: 'leadCode',
    header: 'Kode Ref',
    render: (row) => (
      <div className="flex items-center gap-2">
        {!row.isRead && (
          <span
            className="h-2 w-2 shrink-0 bg-[#EA580C]"
            title="Belum dibaca"
          />
        )}
        <span className="font-mono text-xs font-bold tabular-nums text-[#0F172A]">
          {row.leadCode}
        </span>
      </div>
    ),
  },
  {
    key: 'vehicle',
    header: 'Unit',
    render: (row) => (
      <span className="block max-w-[170px] truncate text-xs font-medium text-[#334155]">
        {row.vehicleNameSnapshot || 'Konsultasi Umum'}
      </span>
    ),
  },
  {
    key: 'marketing',
    header: 'Marketing',
    render: (row) => (
      <span className="text-xs font-semibold text-[#0F172A]">
        {row.marketingNameSnapshot || '-'}
      </span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    align: 'right',
    render: (row) => (
      <div className="whitespace-nowrap">
        <StatusBadge status={row.isRead ? 'READ' : 'UNREAD'} sharp />
      </div>
    ),
  },
  {
    key: 'time',
    header: 'Waktu',
    align: 'right',
    render: (row) => (
      <span className="font-mono text-[11px] tabular-nums text-slate-500 whitespace-nowrap">
        {formatDateTimeWib(row.createdAt)}
      </span>
    ),
  },
];

const RECENT_VEHICLES_COLUMNS: DataTableColumn<VehicleItem>[] = [
  {
    key: 'name',
    header: 'Unit',
    render: (row) => (
      <div className="min-w-0">
        <div className="max-w-[200px] truncate text-xs font-bold text-[#0F172A]">
          {row.name}
        </div>
        <div className="font-mono text-[11px] tabular-nums text-slate-500">
          {row.category} • {row.year}
        </div>
      </div>
    ),
  },
  {
    key: 'price',
    header: 'Harga Katalog',
    align: 'right',
    render: (row) => (
      <span className="font-mono text-xs font-bold tabular-nums text-[#0F172A] whitespace-nowrap">
        {formatRupiah(row.catalogPrice)}
      </span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    align: 'right',
    render: (row) => (
      <div className="whitespace-nowrap">
        <StatusBadge status={row.status} sharp />
      </div>
    ),
  },
];

export function DashboardOverviewPage() {
  const { syncUnreadCount } = useAuth();
  const navigate = useNavigate();

  const [overview, setOverview] = useState<DashboardOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  const requestIdRef = useRef(0);

  const loadDashboard = useCallback(
    async (isManualRefresh = false) => {
      const reqId = ++requestIdRef.current;
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);
      setErrorCode(undefined);

      try {
        const data = await getDashboardOverview();
        if (reqId !== requestIdRef.current) {
          return;
        }
        setOverview(data);
        if (typeof data.unreadNotificationCount === 'number') {
          syncUnreadCount(data.unreadNotificationCount);
        }
      } catch (err) {
        if (reqId !== requestIdRef.current) {
          return;
        }
        const parsed = extractApiError(
          err,
          'Gagal memuat ringkasan dashboard dari server.',
        );
        setErrorMessage(parsed.message);
        setErrorCode(parsed.code);
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [syncUnreadCount],
  );

  useEffect(() => {
    void loadDashboard(false);
    return () => {
      requestIdRef.current += 1;
    };
  }, [loadDashboard]);

  if (loading && !overview) {
    return <LoadingState message="Memuat ringkasan dashboard..." />;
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

  const { kpis } = overview;
  const activeMarketingCount = kpis.activeMarketingCount ?? 0;
  const recentLeads = overview.recentLeads ?? [];
  const recentVehicles = overview.recentVehicles ?? [];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#0F172A] sm:text-3xl">
          Dashboard Showroom
        </h1>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-sm border border-[#1E3A8A] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Memuat...' : 'Muat Ulang'}
          </button>

          <Link
            to="/admin/vehicles/new"
            className="inline-flex items-center gap-2 rounded-sm bg-[#EA580C] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
          >
            <Plus className="h-4 w-4" />
            Tambah Unit
          </Link>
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-[#E2E8F0] bg-white p-5 sm:p-6">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Unit Tersedia
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#1E3A8A] sm:text-4xl">
            {kpis.availableStock}
          </div>
        </div>

        <div className="rounded-md border border-[#E2E8F0] bg-white p-5 sm:p-6">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Unit Terjual
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#0F172A] sm:text-4xl">
            {kpis.vehiclesSoldThisMonth}
          </div>
        </div>

        <div className="rounded-md border border-[#E2E8F0] bg-white p-5 sm:p-6">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Lead Masuk
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#15803D] sm:text-4xl">
            {kpis.incomingWhatsappLeads}
          </div>
        </div>

        <div className="rounded-md border border-[#E2E8F0] bg-white p-5 sm:p-6">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Marketing Aktif
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#EA580C] sm:text-4xl">
            {activeMarketingCount}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#0F172A] sm:text-xl">
              Lead Terbaru
            </h2>
            <Link
              to="/admin/notifications"
              className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:text-[#EA580C]"
            >
              Semua Lead
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <DataTable
            columns={RECENT_LEADS_COLUMNS}
            data={recentLeads}
            keyExtractor={(row) => row.id}
            onRowClick={() => navigate('/admin/notifications')}
            emptyTitle="Belum ada lead masuk"
          />
        </section>

        <section className="min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#0F172A] sm:text-xl">
              Unit Terbaru
            </h2>
            <Link
              to="/admin/vehicles"
              className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:text-[#EA580C]"
            >
              Semua Unit
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <DataTable
            columns={RECENT_VEHICLES_COLUMNS}
            data={recentVehicles}
            keyExtractor={(row) => row.id}
            onRowClick={(row) => navigate(`/admin/vehicles/${row.id}/edit`)}
            emptyTitle="Belum ada unit kendaraan"
          />
        </section>
      </div>
    </div>
  );
}
