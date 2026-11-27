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
import { listAdminMarketings } from '../../services/marketing.service';
import { listAdminNotifications } from '../../services/notification.service';
import { listAdminVehicles } from '../../services/vehicle.service';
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
      <StatusBadge status={row.isRead ? 'READ' : 'UNREAD'} sharp />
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
    render: (row) => <StatusBadge status={row.status} sharp />,
  },
];

export function DashboardOverviewPage() {
  const { refreshUnreadCount } = useAuth();
  const navigate = useNavigate();

  const [overview, setOverview] = useState<DashboardOverviewData | null>(null);
  const [activeMarketingCount, setActiveMarketingCount] = useState(0);
  const [recentLeads, setRecentLeads] = useState<LeadNotificationItem[]>([]);
  const [recentVehicles, setRecentVehicles] = useState<VehicleItem[]>([]);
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

      const [overviewRes, marketingsRes, leadsRes, vehiclesRes] =
        await Promise.allSettled([
          getDashboardOverview(),
          listAdminMarketings(),
          listAdminNotifications({ page: 1, limit: 5 }),
          listAdminVehicles({ page: 1, limit: 5, sort: 'newest' }),
        ]);

      if (reqId !== requestIdRef.current) {
        return;
      }

      if (overviewRes.status === 'fulfilled') {
        setOverview(overviewRes.value);
        if (isManualRefresh) {
          void refreshUnreadCount();
        }
      } else {
        const parsed = extractApiError(
          overviewRes.reason,
          'Gagal memuat ringkasan dashboard dari server.',
        );
        setErrorMessage(parsed.message);
        setErrorCode(parsed.code);
      }

      if (marketingsRes.status === 'fulfilled') {
        setActiveMarketingCount(
          marketingsRes.value.filter((m) => m.isActive && m.status === 'ACTIVE')
            .length,
        );
      }

      if (leadsRes.status === 'fulfilled') {
        setRecentLeads(leadsRes.value.items);
      }

      if (vehiclesRes.status === 'fulfilled') {
        setRecentVehicles(vehiclesRes.value.items);
      }

      setLoading(false);
      setRefreshing(false);
    },
    [refreshUnreadCount],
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

  return (
    <div className="space-y-8">
      {/* Header Toolbar */}
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#0F172A]">
          Dashboard Showroom
        </h1>

        <div className="flex items-center gap-3">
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

      {/* 4 KPI Ringkas dalam 1 Baris Rapi */}
      <div className="grid grid-cols-4 divide-x divide-[#E2E8F0] rounded-md border border-[#E2E8F0] bg-white">
        <div className="p-6">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Unit Tersedia
          </div>
          <div className="mt-2 font-display text-4xl font-extrabold tabular-nums text-[#1E3A8A]">
            {kpis.availableStock}
          </div>
        </div>

        <div className="p-6">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Unit Terjual
          </div>
          <div className="mt-2 font-display text-4xl font-extrabold tabular-nums text-[#0F172A]">
            {kpis.vehiclesSoldThisMonth}
          </div>
        </div>

        <div className="p-6">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Lead Masuk
          </div>
          <div className="mt-2 font-display text-4xl font-extrabold tabular-nums text-[#15803D]">
            {kpis.incomingWhatsappLeads}
          </div>
        </div>

        <div className="p-6">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Marketing Aktif
          </div>
          <div className="mt-2 font-display text-4xl font-extrabold tabular-nums text-[#EA580C]">
            {activeMarketingCount}
          </div>
        </div>
      </div>

      {/* Ringkasan Tabel Terbaru: Lead Masuk & Unit Terbaru */}
      <div className="grid grid-cols-12 gap-6">
        <section className="col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold uppercase tracking-tight text-[#0F172A]">
              Lead Terbaru
            </h2>
            <Link
              to="/admin/notifications"
              className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:text-[#EA580C]"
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

        <section className="col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold uppercase tracking-tight text-[#0F172A]">
              Unit Terbaru
            </h2>
            <Link
              to="/admin/vehicles"
              className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:text-[#EA580C]"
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
