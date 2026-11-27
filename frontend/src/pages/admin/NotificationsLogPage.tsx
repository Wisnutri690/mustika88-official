import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import {
  DataTable,
  ErrorAlert,
  Pagination,
  StatusBadge,
  type DataTableColumn,
} from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { extractApiError } from '../../services/api';
import { listAdminMarketings } from '../../services/marketing.service';
import {
  listAdminNotifications,
  markNotificationAsRead,
} from '../../services/notification.service';
import { listAdminVehicles } from '../../services/vehicle.service';
import type { PaginationMeta } from '../../types/api';
import type { MarketingItem } from '../../types/marketing';
import type {
  LeadNotificationItem,
  NotificationStatus,
} from '../../types/notification';
import type { VehicleItem } from '../../types/vehicle';
import { formatDateTimeWib } from '../../utils/formatDate';

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
};

export function NotificationsLogPage() {
  const { refreshUnreadCount } = useAuth();
  const [items, setItems] = useState<LeadNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  // Reference options
  const [marketings, setMarketings] = useState<MarketingItem[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [marketingId, setMarketingId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [isReadFilter, setIsReadFilter] = useState<'' | 'true' | 'false'>('');
  const [notificationStatus, setNotificationStatus] = useState<
    NotificationStatus | ''
  >('');
  const [page, setPage] = useState(1);
  const requestIdRef = useRef(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      listAdminMarketings(),
      listAdminVehicles({ includeArchived: true, limit: 100, sort: 'newest' }),
    ])
      .then(([mList, vRes]) => {
        if (!active) {
          return;
        }
        setMarketings(mList);
        setVehicles(vRes.items);
      })
      .catch(() => {
        // Opsi filter opsional tidak mengganggu daftar log utama
      });

    return () => {
      active = false;
    };
  }, []);

  const fetchNotifications = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (startDate && endDate && startDate > endDate) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage(
        'Tanggal mulai (startDate) tidak boleh lebih besar dari tanggal akhir (endDate).'
      );
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setErrorCode(undefined);

    try {
      const result = await listAdminNotifications({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        marketingId: marketingId || undefined,
        vehicleId: vehicleId || undefined,
        isRead:
          isReadFilter === ''
            ? undefined
            : isReadFilter === 'true',
        notificationStatus: notificationStatus || undefined,
        page,
        limit: DEFAULT_PAGINATION.limit,
      });

      if (requestId !== requestIdRef.current) {
        return;
      }

      setItems(result.items);
      setUnreadCount(result.unreadCount);
      setPagination(result.pagination);
      void refreshUnreadCount();
    } catch (err) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      const parsed = extractApiError(
        err,
        'Gagal memuat log notifikasi lead WhatsApp.'
      );
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [
    startDate,
    endDate,
    marketingId,
    vehicleId,
    isReadFilter,
    notificationStatus,
    page,
    refreshUnreadCount,
  ]);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
    };
  }, []);

  const handleMarkAsRead = async (item: LeadNotificationItem) => {
    if (item.isRead) {
      return;
    }
    setMarkingId(item.id);
    setErrorMessage(null);

    try {
      const updated = await markNotificationAsRead(item.id);
      setItems((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      await refreshUnreadCount();
    } catch (err) {
      const parsed = extractApiError(
        err,
        'Gagal menandai notifikasi sebagai telah dibaca.'
      );
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setMarkingId(null);
    }
  };

  const handleResetFilters = () => {
    setStartDate('');
    setEndDate('');
    setMarketingId('');
    setVehicleId('');
    setIsReadFilter('');
    setNotificationStatus('');
    setPage(1);
  };

  const columns: DataTableColumn<LeadNotificationItem>[] = [
    {
      key: 'leadCode',
      header: 'Lead Code',
      render: (row) => (
        <div className="flex items-center gap-2">
          {!row.isRead && (
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-amber-500"
              title="Belum dibaca"
            />
          )}
          <div>
            <div className="font-mono text-xs font-bold text-slate-900">
              {row.leadCode}
            </div>
            <div className="text-[11px] text-slate-400">
              {row.isRead ? 'Terbaca' : 'Baru'}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'customerPhone',
      header: 'Nomor WA Customer',
      render: (row) => {
        const value = row.customerPhone?.trim();
        if (!value || value === '-' || value === 'Tidak dicantumkan') {
          return (
            <span className="text-xs italic text-slate-400">
              Tidak dicantumkan (-)
            </span>
          );
        }
        return (
          <span className="font-mono text-xs font-semibold text-slate-800">
            {value}
          </span>
        );
      },
    },
    {
      key: 'vehicleContext',
      header: 'Konteks Kendaraan',
      render: (row) => (
        <span className="text-xs font-medium text-slate-800">
          {row.vehicleNameSnapshot || 'Konsultasi Umum Showroom'}
        </span>
      ),
    },
    {
      key: 'marketing',
      header: 'Assigned Marketing',
      render: (row) => (
        <span className="text-xs font-semibold text-slate-900">
          {row.marketingNameSnapshot || '-'}
        </span>
      ),
    },
    {
      key: 'assignment',
      header: 'Assignment & Sumber',
      render: (row) => (
        <div className="space-y-1">
          <StatusBadge status={row.assignmentType} />
          <div className="font-mono text-[10px] text-slate-500">
            {row.leadSource}
          </div>
        </div>
      ),
    },
    {
      key: 'notificationStatus',
      header: 'Status Hermes',
      align: 'center',
      render: (row) => <StatusBadge status={row.notificationStatus} />,
    },
    {
      key: 'timestamps',
      header: 'Status Baca & Waktu (WIB)',
      render: (row) => (
        <div className="space-y-1">
          <StatusBadge status={row.isRead ? 'READ' : 'UNREAD'} />
          <div className="text-[11px] text-slate-500 whitespace-nowrap">
            Masuk: {formatDateTimeWib(row.createdAt)}
          </div>
          {row.readAt && (
            <div className="text-[10px] text-slate-400 whitespace-nowrap">
              Dibaca: {formatDateTimeWib(row.readAt)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => {
        if (row.isRead) {
          return (
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-500">
              <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
              Sudah Dibaca
            </span>
          );
        }

        const isMarking = markingId === row.id;
        return (
          <button
            type="button"
            disabled={isMarking}
            onClick={() => void handleMarkAsRead(row)}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {isMarking ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            Tandai Dibaca
          </button>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Customer Notification Log
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                unreadCount > 0
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-slate-100 text-slate-700 border border-slate-200'
              }`}
            >
              <Bell className="h-3.5 w-3.5" />
              {unreadCount} Belum Dibaca
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Monitoring metadata lead WhatsApp resmi perusahaan (`LD-YYYYMMDD-XXXX`) dan
            distribusi Round Robin / Manual.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchNotifications()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Muat Ulang Log
        </button>
      </div>

      {/* Privacy Notice (PRD Section 8) */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700 shadow-sm">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" />
        <div>
          <span className="font-semibold text-slate-900">
            Metadata Only (PRD Section 8):
          </span>{' '}
          Sistem Mustika 88 hanya menyimpan metadata routing dan status pengiriman
          notifikasi ke Hermes. Isi percakapan WhatsApp customer tetap dikelola penuh
          di Hermes Shared Inbox.
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-12 items-end gap-3">
          <div className="col-span-2">
            <label
              htmlFor="notif-start-date"
              className="mb-1 block text-[11px] font-semibold uppercase text-slate-600"
            >
              Dari Tanggal (WIB)
            </label>
            <input
              id="notif-start-date"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="col-span-2">
            <label
              htmlFor="notif-end-date"
              className="mb-1 block text-[11px] font-semibold uppercase text-slate-600"
            >
              Sampai Tanggal (WIB)
            </label>
            <input
              id="notif-end-date"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="col-span-2">
            <label
              htmlFor="notif-marketing-filter"
              className="mb-1 block text-[11px] font-semibold uppercase text-slate-600"
            >
              Marketing
            </label>
            <select
              id="notif-marketing-filter"
              value={marketingId}
              onChange={(e) => {
                setMarketingId(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            >
              <option value="">Semua Marketing</option>
              {marketings.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-2">
            <label
              htmlFor="notif-vehicle-filter"
              className="mb-1 block text-[11px] font-semibold uppercase text-slate-600"
            >
              Kendaraan
            </label>
            <select
              id="notif-vehicle-filter"
              value={vehicleId}
              onChange={(e) => {
                setVehicleId(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            >
              <option value="">Semua Unit</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.year})
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-2">
            <label
              htmlFor="notif-read-filter"
              className="mb-1 block text-[11px] font-semibold uppercase text-slate-600"
            >
              Status Baca
            </label>
            <select
              id="notif-read-filter"
              value={isReadFilter}
              onChange={(e) => {
                setIsReadFilter(e.target.value as '' | 'true' | 'false');
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            >
              <option value="">Semua</option>
              <option value="false">Belum Dibaca</option>
              <option value="true">Sudah Dibaca</option>
            </select>
          </div>

          <div className="col-span-2 flex items-end gap-2">
            <div className="flex-1">
              <label
                htmlFor="notif-status-filter"
                className="mb-1 block text-[11px] font-semibold uppercase text-slate-600"
              >
                Status Hermes
              </label>
              <select
                id="notif-status-filter"
                value={notificationStatus}
                onChange={(e) => {
                  setNotificationStatus(
                    e.target.value as NotificationStatus | ''
                  );
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
              >
                <option value="">Semua</option>
                <option value="PENDING">PENDING</option>
                <option value="SENT">SENT</option>
                <option value="DELIVERED">DELIVERED</option>
                <option value="FAILED">FAILED</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              title="Reset Filter"
              className="inline-flex h-[34px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-2.5 text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {errorMessage && (
        <ErrorAlert
          message={errorMessage}
          code={errorCode}
          onRetry={() => void fetchNotifications()}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      {!(errorMessage && items.length === 0 && !loading) && (
        <DataTable
          columns={columns}
          data={items}
          keyExtractor={(row) => row.id}
          loading={loading}
          loadingMessage="Memuat metadata notifikasi lead WhatsApp..."
          emptyTitle="Belum ada notifikasi lead"
          emptyDescription="Metadata aktivitas lead WhatsApp akan muncul di sini setelah calon pembeli menghubungi nomor resmi showroom."
        />
      )}

      {!loading && items.length > 0 && (
        <Pagination
          pagination={pagination}
          onPageChange={setPage}
          itemLabel="notifikasi lead"
        />
      )}
    </div>
  );
}
