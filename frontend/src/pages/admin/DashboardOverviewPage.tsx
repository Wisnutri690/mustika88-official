import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  User,
} from 'lucide-react';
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
import { buildWhatsappUrl } from '../../utils/whatsapp';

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
            className="inline-flex min-h-[38px] items-center gap-2 rounded-sm border border-[#1E3A8A] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Memuat...' : 'Muat Ulang'}
          </button>

          <Link
            to="/admin/vehicles/new"
            className="inline-flex min-h-[38px] items-center gap-2 rounded-sm bg-[#EA580C] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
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

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-md border border-[#E2E8F0] bg-white p-3.5 sm:p-5 lg:p-6">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[11px]">
            Unit Tersedia
          </div>
          <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[#1E3A8A] sm:mt-2 sm:text-4xl">
            {kpis.availableStock}
          </div>
        </div>

        <div className="rounded-md border border-[#E2E8F0] bg-white p-3.5 sm:p-5 lg:p-6">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[11px]">
            Unit Terjual
          </div>
          <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[#0F172A] sm:mt-2 sm:text-4xl">
            {kpis.vehiclesSoldThisMonth}
          </div>
        </div>

        <div className="rounded-md border border-[#E2E8F0] bg-white p-3.5 sm:p-5 lg:p-6">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[11px]">
            Lead Masuk
          </div>
          <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[#15803D] sm:mt-2 sm:text-4xl">
            {kpis.incomingWhatsappLeads}
          </div>
        </div>

        <div className="rounded-md border border-[#E2E8F0] bg-white p-3.5 sm:p-5 lg:p-6">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[11px]">
            Marketing Aktif
          </div>
          <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[#EA580C] sm:mt-2 sm:text-4xl">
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
            renderMobileCard={(row) => {
              const waUrl = buildWhatsappUrl(row.customerPhone);
              return (
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2">
                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 ${
                          row.isRead ? 'bg-slate-300' : 'bg-[#EA580C]'
                        }`}
                        title={row.isRead ? 'Sudah dibaca' : 'Belum dibaca'}
                      />
                      <span className="break-all font-mono text-[11px] font-bold tabular-nums text-[#0F172A] sm:text-xs">
                        {row.leadCode}
                      </span>
                    </div>
                    <div className="shrink-0">
                      <StatusBadge status={row.isRead ? 'READ' : 'UNREAD'} sharp />
                    </div>
                  </div>

                  <div className="mt-2">
                    <div className="text-sm font-semibold leading-snug text-[#0F172A]">
                      {row.vehicleNameSnapshot || 'Konsultasi Umum'}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                      {formatDateTimeWib(row.createdAt)}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5">
                    <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[#334155]">
                      <User className="h-3.5 w-3.5 shrink-0 text-[#1E3A8A]" />
                      <span className="break-words">
                        {row.marketingNameSnapshot || '-'}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-sm bg-[#15803D] px-2.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#166534]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WA</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate('/admin/notifications');
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1E3A8A] transition-colors hover:border-[#1E3A8A]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Detail</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            }}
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
            renderMobileCard={(row) => {
              const isPublicVisible = row.status !== 'DRAFT' && !row.isArchived;
              return (
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 text-sm font-bold leading-snug text-[#0F172A]">
                      {row.name}
                    </div>
                    <div className="shrink-0">
                      <StatusBadge status={row.status} sharp />
                    </div>
                  </div>

                  <div className="mt-1 font-mono text-xs tabular-nums text-slate-500">
                    {row.category} • {row.year}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5">
                    <span className="font-mono text-sm font-bold tabular-nums text-[#EA580C]">
                      {formatRupiah(row.catalogPrice)}
                    </span>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {isPublicVisible ? (
                        <Link
                          to={`/vehicles/${row.slug || row.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Lihat</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate('/admin/vehicles');
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Lihat</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={row.isArchived}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/admin/vehicles/${row.id}/edit`);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-sm border border-[#1E3A8A] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1E3A8A] transition-colors hover:bg-[#1E3A8A] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            }}
          />
        </section>
      </div>
    </div>
  );
}
