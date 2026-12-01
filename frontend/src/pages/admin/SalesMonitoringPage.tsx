import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eye, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { SaleDetailModal } from '../../components/admin/sales/SaleDetailModal';
import {
  ConfirmDialog,
  DataTable,
  ErrorAlert,
  Pagination,
  type DataTableColumn,
} from '../../components/ui';
import { extractApiError } from '../../services/api';
import { listAdminMarketings } from '../../services/marketing.service';
import { deleteAdminSale, listAdminSales } from '../../services/sales.service';
import { listAdminVehicles } from '../../services/vehicle.service';
import type { PaginationMeta } from '../../types/api';
import type { MarketingItem } from '../../types/marketing';
import type { SalesRecordItem, SalesSummary } from '../../types/sales';
import type { VehicleItem } from '../../types/vehicle';
import { formatDateTimeWib } from '../../utils/formatDate';
import { formatRupiah } from '../../utils/formatRupiah';

const DEFAULT_SUMMARY: SalesSummary = {
  totalUnitsSold: 0,
  totalActualRevenue: '0',
  totalCatalogPrice: '0',
  totalNegotiationDiff: '0',
};

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
};

export function SalesMonitoringPage() {
  const [items, setItems] = useState<SalesRecordItem[]>([]);
  const [summary, setSummary] = useState<SalesSummary>(DEFAULT_SUMMARY);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  const [marketings, setMarketings] = useState<MarketingItem[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [marketingId, setMarketingId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [page, setPage] = useState(1);

  const [detailSaleId, setDetailSaleId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SalesRecordItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      listAdminMarketings({ minimal: true, limit: 100 }),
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
      });

    return () => {
      active = false;
    };
  }, []);

  const fetchSales = useCallback(async () => {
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
      const result = await listAdminSales({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        marketingId: marketingId || undefined,
        vehicleId: vehicleId || undefined,
        status: 'COMPLETED',
        page,
        limit: DEFAULT_PAGINATION.limit,
      });
      if (requestId !== requestIdRef.current) {
        return;
      }
      setItems(result.items);
      setSummary(result.summary);
      setPagination(result.pagination);
    } catch (err) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      const parsed = extractApiError(err, 'Gagal memuat riwayat penjualan.');
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [startDate, endDate, marketingId, vehicleId, page]);

  useEffect(() => {
    void fetchSales();
  }, [fetchSales]);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
    };
  }, []);

  const handleResetFilters = () => {
    setStartDate('');
    setEndDate('');
    setMarketingId('');
    setVehicleId('');
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    setSuccessMessage(null);

    try {
      const targetName = deleteTarget.vehicleNameSnapshot;
      const deletedId = deleteTarget.id;
      const result = await deleteAdminSale(deletedId);
      setDeleteTarget(null);
      if (detailSaleId === deletedId) {
        setDetailSaleId(null);
      }
      setSuccessMessage(
        result.revertedVehicleStatus === 'AVAILABLE'
          ? `Riwayat penjualan "${targetName}" dihapus permanen dan status unit dikembalikan ke AVAILABLE.`
          : `Riwayat penjualan "${targetName}" berhasil dihapus permanen.`,
      );
      if (items.length === 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      } else {
        void fetchSales();
      }
    } catch (err) {
      setDeleteError(
        extractApiError(err, 'Gagal menghapus riwayat penjualan.').message,
      );
    } finally {
      setDeleting(false);
    }
  };

  const columns: DataTableColumn<SalesRecordItem>[] = [
    {
      key: 'vehicle',
      header: 'Unit',
      widthClass: 'min-w-[230px]',
      render: (row) => (
        <div>
          <div className="font-bold text-[#0F172A]">
            {row.vehicleNameSnapshot}
          </div>
          <div className="font-mono text-xs tabular-nums text-slate-500">
            {row.vehicleBrandSnapshot} • {row.vehicleYearSnapshot}
          </div>
        </div>
      ),
    },
    {
      key: 'marketing',
      header: 'Marketing',
      render: (row) => (
        <span className="whitespace-nowrap font-medium text-[#334155]">
          {row.marketingNameSnapshot}
        </span>
      ),
    },
    {
      key: 'catalogPrice',
      header: 'Harga Katalog',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs font-medium tabular-nums text-slate-600 whitespace-nowrap">
          {formatRupiah(row.catalogPriceSnapshot)}
        </span>
      ),
    },
    {
      key: 'actualSellingPrice',
      header: 'Harga Terjual',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs font-bold tabular-nums text-[#0F172A] whitespace-nowrap">
          {formatRupiah(row.actualSellingPrice)}
        </span>
      ),
    },
    {
      key: 'negotiationDiff',
      header: 'Selisih',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-[#EA580C] whitespace-nowrap">
          {formatRupiah(row.negotiationDiff)}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Waktu',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
          {formatDateTimeWib(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDetailSaleId(row.id);
            }}
            className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
          >
            <Eye className="h-3.5 w-3.5" />
            Detail
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteError(null);
              setDeleteTarget(row);
            }}
            className="inline-flex items-center gap-1 rounded-sm border border-rose-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Hapus</span>
          </button>
        </div>
      ),
    },
  ];

  const hasFilter =
    Boolean(startDate) || Boolean(endDate) || Boolean(marketingId) || Boolean(vehicleId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#0F172A] sm:text-3xl">
          Riwayat Penjualan
        </h1>

        <button
          type="button"
          onClick={() => void fetchSales()}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-sm border border-[#1E3A8A] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-[#E2E8F0] bg-white p-5">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Unit Terjual
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#1E3A8A]">
            {summary.totalUnitsSold}
          </div>
        </div>

        <div className="rounded-md border border-[#E2E8F0] bg-white p-5">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Penjualan Aktual
          </div>
          <div className="mt-2 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
            {formatRupiah(summary.totalActualRevenue)}
          </div>
        </div>

        <div className="rounded-md border border-[#E2E8F0] bg-white p-5">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Harga Katalog
          </div>
          <div className="mt-2 font-mono text-xl font-bold tabular-nums text-slate-700">
            {formatRupiah(summary.totalCatalogPrice)}
          </div>
        </div>

        <div className="rounded-md border border-[#E2E8F0] bg-white p-5">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Selisih Negosiasi
          </div>
          <div className="mt-2 font-mono text-xl font-bold tabular-nums text-[#EA580C]">
            {formatRupiah(summary.totalNegotiationDiff)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-md border border-[#E2E8F0] bg-white p-4 sm:grid-cols-2 lg:flex lg:items-end">
        <div className="w-full lg:w-40">
          <label
            htmlFor="sales-start-date"
            className="mb-1 block text-xs font-semibold text-[#334155]"
          >
            Dari Tanggal
          </label>
          <input
            id="sales-start-date"
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-sm border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <div className="w-full lg:w-40">
          <label
            htmlFor="sales-end-date"
            className="mb-1 block text-xs font-semibold text-[#334155]"
          >
            Sampai Tanggal
          </label>
          <input
            id="sales-end-date"
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-sm border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <div className="min-w-0 lg:flex-1">
          <label
            htmlFor="sales-marketing-filter"
            className="mb-1 block text-xs font-semibold text-[#334155]"
          >
            Marketing
          </label>
          <select
            id="sales-marketing-filter"
            value={marketingId}
            onChange={(e) => {
              setMarketingId(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
          >
            <option value="">Semua Marketing</option>
            {marketings.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0 lg:flex-1">
          <label
            htmlFor="sales-vehicle-filter"
            className="mb-1 block text-xs font-semibold text-[#334155]"
          >
            Unit
          </label>
          <select
            id="sales-vehicle-filter"
            value={vehicleId}
            onChange={(e) => {
              setVehicleId(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
          >
            <option value="">Semua Unit</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.year})
              </option>
            ))}
          </select>
        </div>

        {hasFilter && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex h-[34px] w-full items-center justify-center gap-1 rounded-sm border border-slate-300 bg-white px-3 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A] sm:col-span-2 lg:w-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>

      {successMessage && (
        <div className="flex items-center justify-between rounded-sm border border-emerald-300 border-l-4 border-l-[#15803D] bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-xs font-bold text-[#15803D] hover:underline"
          >
            Tutup
          </button>
        </div>
      )}

      {errorMessage && (
        <ErrorAlert
          message={errorMessage}
          code={errorCode}
          onRetry={() => void fetchSales()}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      {!(errorMessage && items.length === 0 && !loading) && (
        <DataTable
          columns={columns}
          data={items}
          keyExtractor={(row) => row.id}
          loading={loading}
          loadingMessage="Memuat riwayat penjualan..."
          onRowClick={(row) => setDetailSaleId(row.id)}
          emptyTitle="Belum ada data penjualan"
        />
      )}

      {!loading && items.length > 0 && (
        <Pagination
          pagination={pagination}
          onPageChange={setPage}
          itemLabel="transaksi"
        />
      )}

      <SaleDetailModal
        saleId={detailSaleId}
        onClose={() => setDetailSaleId(null)}
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Riwayat Penjualan"
        variant="danger"
        loading={deleting}
        errorMessage={deleteError}
        confirmLabel="Hapus Permanen"
        description={
          deleteTarget ? (
            <p>
              Anda akan menghapus permanen riwayat penjualan unit{' '}
              <span className="font-bold text-[#0F172A]">
                {deleteTarget.vehicleNameSnapshot}
              </span>
              . Jika unit terkait masih ada dan berstatus SOLD, status unit akan
              otomatis dikembalikan ke AVAILABLE.
            </p>
          ) : null
        }
      />
    </div>
  );
}
