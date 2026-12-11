import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  Eye,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  RotateCcw,
  User,
} from 'lucide-react';
import {
  DataTable,
  ErrorAlert,
  Modal,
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
import type { PaginationMeta } from '../../types/api';
import type { MarketingItem } from '../../types/marketing';
import type { LeadNotificationItem } from '../../types/notification';
import { formatDateTimeWib } from '../../utils/formatDate';
import { buildWhatsappUrl } from '../../utils/whatsapp';

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
};

function formatCustomerContact(phone: string | null | undefined): string {
  const trimmed = phone?.trim();
  if (!trimmed || trimmed === '-' || trimmed === 'Tidak dicantumkan') {
    return 'Tidak dicantumkan (-)';
  }
  return trimmed;
}

export function NotificationsLogPage() {
  const { syncUnreadCount } = useAuth();
  const [items, setItems] = useState<LeadNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [detailLead, setDetailLead] = useState<LeadNotificationItem | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  const [marketings, setMarketings] = useState<MarketingItem[]>([]);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [marketingId, setMarketingId] = useState('');
  const [isReadFilter, setIsReadFilter] = useState<'' | 'true' | 'false'>('');
  const [page, setPage] = useState(1);
  const requestIdRef = useRef(0);

  useEffect(() => {
    let active = true;
    listAdminMarketings({ minimal: true, limit: 100 })
      .then((mList) => {
        if (active) {
          setMarketings(mList);
        }
      })
      .catch(() => {
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchNotifications = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (startDate && endDate && startDate > endDate) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Tanggal mulai tidak boleh lebih besar dari tanggal akhir.');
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
        isRead: isReadFilter === '' ? undefined : isReadFilter === 'true',
        page,
        limit: DEFAULT_PAGINATION.limit,
      });

      if (requestId !== requestIdRef.current) {
        return;
      }

      setItems(result.items);
      setUnreadCount(result.unreadCount);
      setPagination(result.pagination);
      syncUnreadCount(result.unreadCount);
    } catch (err) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      const parsed = extractApiError(err, 'Gagal memuat daftar lead masuk.');
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [startDate, endDate, marketingId, isReadFilter, page, syncUnreadCount]);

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
        prev.map((row) => (row.id === updated.id ? updated : row)),
      );
      setDetailLead((prev) =>
        prev && prev.id === updated.id ? updated : prev,
      );
      setUnreadCount((prev) => {
        const next = Math.max(0, prev - 1);
        syncUnreadCount(next);
        return next;
      });
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal menandai lead sebagai dibaca.');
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
    setIsReadFilter('');
    setPage(1);
  };

  const columns: DataTableColumn<LeadNotificationItem>[] = [
    {
      key: 'createdAt',
      header: 'Waktu',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
          {formatDateTimeWib(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'leadCode',
      header: 'Kode Ref',
      render: (row) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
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
        <span className="block max-w-[240px] truncate text-xs font-semibold text-[#0F172A]">
          {row.vehicleNameSnapshot || 'Konsultasi Umum'}
        </span>
      ),
    },
    {
      key: 'marketing',
      header: 'Marketing',
      render: (row) => (
        <span className="whitespace-nowrap text-xs font-medium text-[#334155]">
          {row.marketingNameSnapshot || '-'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="whitespace-nowrap">
          <StatusBadge status={row.isRead ? 'READ' : 'UNREAD'} sharp />
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => {
        const isMarking = markingId === row.id;
        return (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
            <button
              type="button"
              onClick={() => setDetailLead(row)}
              className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
            >
              <Eye className="h-3.5 w-3.5" />
              Detail
            </button>

            {row.isRead ? (
              <span className="inline-flex items-center gap-1 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-medium text-slate-500">
                <CheckCheck className="h-3.5 w-3.5 text-[#15803D]" />
                Dibaca
              </span>
            ) : (
              <button
                type="button"
                disabled={isMarking}
                onClick={() => void handleMarkAsRead(row)}
                className="inline-flex items-center gap-1 rounded-sm bg-[#1E3A8A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {isMarking ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                Dibaca
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const hasFilter =
    Boolean(startDate) || Boolean(endDate) || Boolean(marketingId) || Boolean(isReadFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#0F172A] sm:text-3xl">
            Notifikasi Lead
          </h1>
          <span
            className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${
              unreadCount > 0
                ? 'bg-[#EA580C] text-white'
                : 'border border-[#E2E8F0] bg-white text-slate-600'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            {unreadCount} Baru
          </span>
        </div>

        <button
          type="button"
          onClick={() => void fetchNotifications()}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-2 self-start rounded-sm border border-[#1E3A8A] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-md border border-[#E2E8F0] bg-white p-4 sm:grid-cols-2 lg:flex lg:items-end">
        <div className="w-full lg:w-40">
          <label
            htmlFor="notif-start-date"
            className="mb-1 block text-xs font-semibold text-[#334155]"
          >
            Dari Tanggal
          </label>
          <input
            id="notif-start-date"
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="min-h-[38px] w-full rounded-sm border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <div className="w-full lg:w-40">
          <label
            htmlFor="notif-end-date"
            className="mb-1 block text-xs font-semibold text-[#334155]"
          >
            Sampai Tanggal
          </label>
          <input
            id="notif-end-date"
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="min-h-[38px] w-full rounded-sm border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <div className="min-w-0 lg:flex-1">
          <label
            htmlFor="notif-marketing-filter"
            className="mb-1 block text-xs font-semibold text-[#334155]"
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
            className="min-h-[38px] w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
          >
            <option value="">Semua Marketing</option>
            {marketings.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full lg:w-44">
          <label
            htmlFor="notif-read-filter"
            className="mb-1 block text-xs font-semibold text-[#334155]"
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
            className="min-h-[38px] w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
          >
            <option value="">Semua</option>
            <option value="false">Belum Dibaca</option>
            <option value="true">Sudah Dibaca</option>
          </select>
        </div>

        {hasFilter && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-sm border border-slate-300 bg-white px-3 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A] sm:col-span-2 lg:w-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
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
          loadingMessage="Memuat daftar lead masuk..."
          emptyTitle="Belum ada lead masuk"
          renderMobileCard={(row) => {
            const isMarking = markingId === row.id;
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

                <div className="mt-2 text-sm font-semibold leading-snug text-[#0F172A]">
                  {row.vehicleNameSnapshot || 'Konsultasi Umum'}
                </div>

                <div className="mt-2 space-y-1 text-xs text-[#334155]">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <User className="h-3.5 w-3.5 shrink-0 text-[#1E3A8A]" />
                    <span className="break-words">
                      {row.marketingNameSnapshot || '-'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      {formatDateTimeWib(row.createdAt)}
                    </span>
                  </div>
                  {waUrl && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="font-mono text-[11px] tabular-nums text-slate-600">
                        {formatCustomerContact(row.customerPhone)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-2.5">
                  <button
                    type="button"
                    onClick={() => setDetailLead(row)}
                    className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-sm border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Detail</span>
                  </button>

                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-sm bg-[#15803D] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#166534]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WA</span>
                    </a>
                  )}

                  {row.isRead ? (
                    <span className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-medium text-slate-500">
                      <CheckCheck className="h-3.5 w-3.5 text-[#15803D]" />
                      <span>Dibaca</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isMarking}
                      onClick={() => void handleMarkAsRead(row)}
                      className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-sm bg-[#1E3A8A] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
                    >
                      {isMarking ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      <span>Tandai Dibaca</span>
                    </button>
                  )}
                </div>
              </div>
            );
          }}
        />
      )}

      {!loading && items.length > 0 && (
        <Pagination
          pagination={pagination}
          onPageChange={setPage}
          itemLabel="lead"
        />
      )}

      <Modal
        isOpen={detailLead !== null}
        onClose={() => setDetailLead(null)}
        maxWidth="lg"
        title={detailLead ? `Detail Lead ${detailLead.leadCode}` : 'Detail Lead'}
        footer={
          <>
            {detailLead && !detailLead.isRead && (
              <button
                type="button"
                disabled={markingId === detailLead.id}
                onClick={() => void handleMarkAsRead(detailLead)}
                className="inline-flex items-center gap-1.5 rounded-sm bg-[#EA580C] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C] disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                Tandai Sudah Dibaca
              </button>
            )}
            <button
              type="button"
              onClick={() => setDetailLead(null)}
              className="rounded-sm bg-[#1E3A8A] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1D4ED8]"
            >
              Tutup
            </button>
          </>
        }
      >
        {detailLead && (
          <dl className="divide-y divide-[#E2E8F0] rounded-sm border border-[#E2E8F0] text-xs">
            <div className="flex flex-col gap-1 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Kode Referensi</dt>
              <dd className="font-mono font-bold tabular-nums text-[#0F172A]">
                {detailLead.leadCode}
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Waktu Masuk</dt>
              <dd className="font-mono tabular-nums text-[#0F172A]">
                {formatDateTimeWib(detailLead.createdAt)}
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Unit</dt>
              <dd className="font-semibold text-[#0F172A]">
                {detailLead.vehicleNameSnapshot || 'Konsultasi Umum'}
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Marketing Ditugaskan</dt>
              <dd className="font-semibold text-[#0F172A]">
                {detailLead.marketingNameSnapshot || '-'}
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Kontak Customer</dt>
              <dd className="font-mono text-[#334155]">
                {formatCustomerContact(detailLead.customerPhone)}
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Metode &amp; Sumber</dt>
              <dd className="font-mono text-[#334155]">
                {detailLead.assignmentType} • {detailLead.leadSource}
              </dd>
            </div>
            <div className="flex flex-col gap-1.5 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Status</dt>
              <dd className="flex flex-wrap items-center gap-2">
                <StatusBadge status={detailLead.isRead ? 'READ' : 'UNREAD'} sharp />
                <StatusBadge status={detailLead.notificationStatus} sharp />
              </dd>
            </div>
          </dl>
        )}
      </Modal>
    </div>
  );
}
