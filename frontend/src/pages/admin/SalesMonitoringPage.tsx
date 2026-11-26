import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Banknote,
  CalendarRange,
  CheckCircle2,
  Eye,
  RefreshCw,
  RotateCcw,
  Tag,
  TrendingDown,
} from 'lucide-react';
import { SaleDetailModal } from '../../components/admin/sales/SaleDetailModal';
import {
  DataTable,
  ErrorAlert,
  Pagination,
  StatusBadge,
  type DataTableColumn,
} from '../../components/ui';
import { extractApiError } from '../../services/api';
import { listAdminMarketings } from '../../services/marketing.service';
import { listAdminSales } from '../../services/sales.service';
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

  // Reference options for filters
  const [marketings, setMarketings] = useState<MarketingItem[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);

  // Filter states (WIB YYYY-MM-DD + UUIDs)
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [marketingId, setMarketingId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [vehicleKeyword, setVehicleKeyword] = useState('');
  const [page, setPage] = useState(1);

  const [detailSaleId, setDetailSaleId] = useState<string | null>(null);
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
        // Opsi filter opsional tidak menggagalkan tampilan sales utama
      });

    return () => {
      active = false;
    };
  }, []);

  const fetchSales = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (startDate && endDate && startDate > endDate) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Tanggal mulai (startDate) tidak boleh lebih besar dari tanggal akhir (endDate).');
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
      const parsed = extractApiError(err, 'Gagal memuat data riwayat penjualan.');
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
    setVehicleKeyword('');
    setPage(1);
  };

  const filteredVehicleOptions = vehicleKeyword.trim()
    ? vehicles.filter((v) => {
        const kw = vehicleKeyword.trim().toLowerCase();
        return (
          v.name.toLowerCase().includes(kw) ||
          v.brand.toLowerCase().includes(kw) ||
          v.model.toLowerCase().includes(kw)
        );
      })
    : vehicles;

  const columns: DataTableColumn<SalesRecordItem>[] = [
    {
      key: 'vehicle',
      header: 'Unit Kendaraan (Snapshot)',
      widthClass: 'min-w-[230px]',
      render: (row) => (
        <div>
          <div className="font-semibold text-slate-900">
            {row.vehicleNameSnapshot}
          </div>
          <div className="text-xs text-slate-500">
            {row.vehicleBrandSnapshot} {row.vehicleModelSnapshot} (
            {row.vehicleYearSnapshot})
          </div>
        </div>
      ),
    },
    {
      key: 'marketing',
      header: 'Marketing Closing',
      render: (row) => (
        <span className="font-medium text-slate-800">
          {row.marketingNameSnapshot}
        </span>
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
        <span className="font-semibold text-amber-800 whitespace-nowrap">
          {formatRupiah(row.negotiationDiff)}
        </span>
      ),
    },
    {
      key: 'buyer',
      header: 'Pembeli / Metode',
      render: (row) => (
        <div className="text-xs">
          <div className="font-medium text-slate-800">
            {row.buyerName || '-'}
          </div>
          <div className="text-slate-500">{row.paymentMethod || '-'}</div>
        </div>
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
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDetailSaleId(row.id);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <Eye className="h-3.5 w-3.5" />
          Detail
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Sales Monitoring — Dual Price Tracking
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau riwayat closing transaksi kendaraan beserta perbandingan Catalog
            Price dan Actual Selling Price berbasis zona waktu WIB.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchSales()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Muat Ulang Data
        </button>
      </div>

      {/* 4 Kartu Agregasi Dual Price (Strict Desktop 4 Cols) */}
      <div className="grid grid-cols-4 gap-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Unit Terjual (COMPLETED)
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {summary.totalUnitsSold}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Sesuai rentang &amp; filter aktif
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
            {formatRupiah(summary.totalActualRevenue)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Akumulasi harga jual aktual
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Catalog Price
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <Tag className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-slate-800">
            {formatRupiah(summary.totalCatalogPrice)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Akumulasi snapshot harga katalog
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Selisih Negosiasi
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-brand-accent">
              <TrendingDown className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-amber-800">
            {formatRupiah(summary.totalNegotiationDiff)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Catalog Price − Actual Selling Price
          </p>
        </div>
      </div>

      {/* Filter Bar WIB */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-12 items-end gap-3">
          <div className="col-span-2">
            <label
              htmlFor="sales-start-date"
              className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase text-slate-600"
            >
              <CalendarRange className="h-3.5 w-3.5" />
              Dari Tanggal (WIB)
            </label>
            <input
              id="sales-start-date"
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
              htmlFor="sales-end-date"
              className="mb-1 block text-[11px] font-semibold uppercase text-slate-600"
            >
              Sampai Tanggal (WIB)
            </label>
            <input
              id="sales-end-date"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="col-span-3">
            <label
              htmlFor="sales-marketing-filter"
              className="mb-1 block text-[11px] font-semibold uppercase text-slate-600"
            >
              Filter Marketing
            </label>
            <select
              id="sales-marketing-filter"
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
                  {m.name} ({m.status})
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-2">
            <label
              htmlFor="sales-vehicle-search"
              className="mb-1 block text-[11px] font-semibold uppercase text-slate-600"
            >
              Cari Unit di Daftar
            </label>
            <input
              id="sales-vehicle-search"
              type="text"
              value={vehicleKeyword}
              onChange={(e) => setVehicleKeyword(e.target.value)}
              placeholder="Saring pilihan unit..."
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="col-span-3 flex items-end gap-2">
            <div className="flex-1">
              <label
                htmlFor="sales-vehicle-filter"
                className="mb-1 block text-[11px] font-semibold uppercase text-slate-600"
              >
                Filter Kendaraan
              </label>
              <select
                id="sales-vehicle-filter"
                value={vehicleId}
                onChange={(e) => {
                  setVehicleId(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
              >
                <option value="">Semua Kendaraan</option>
                {filteredVehicleOptions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.year}) [{v.status}]
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              title="Reset Filter"
              className="inline-flex h-[34px] shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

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
          loadingMessage="Memuat riwayat penjualan Dual Price..."
          onRowClick={(row) => setDetailSaleId(row.id)}
          emptyTitle="Belum ada data transaksi penjualan"
          emptyDescription="Tidak ada record SalesRecord COMPLETED yang sesuai dengan filter atau rentang tanggal WIB ini."
        />
      )}

      {!loading && items.length > 0 && (
        <Pagination
          pagination={pagination}
          onPageChange={setPage}
          itemLabel="transaksi penjualan"
        />
      )}

      <SaleDetailModal
        saleId={detailSaleId}
        onClose={() => setDetailSaleId(null)}
      />
    </div>
  );
}
