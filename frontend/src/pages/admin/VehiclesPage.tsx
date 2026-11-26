import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Car,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { MarkAsSoldModal } from '../../components/admin/vehicles/MarkAsSoldModal';
import { VehicleDetailModal } from '../../components/admin/vehicles/VehicleDetailModal';
import { VehicleFormModal } from '../../components/admin/vehicles/VehicleFormModal';
import {
  ConfirmDialog,
  DataTable,
  ErrorAlert,
  Pagination,
  StatusBadge,
  type DataTableColumn,
} from '../../components/ui';
import { extractApiError } from '../../services/api';
import {
  deleteOrArchiveVehicle,
  listAdminVehicles,
  updateVehicleStatus,
} from '../../services/vehicle.service';
import type { PaginationMeta } from '../../types/api';
import type {
  EditableVehicleStatus,
  MarkVehicleSoldResult,
  VehicleCondition,
  VehicleItem,
  VehicleSortOption,
  VehicleStatus,
} from '../../types/vehicle';
import { formatDateTimeWib } from '../../utils/formatDate';
import { formatRupiah } from '../../utils/formatRupiah';

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 15,
  total: 0,
  totalPages: 1,
};

export function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters & Pagination
  const [searchInput, setSearchInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [debouncedCategory, setDebouncedCategory] = useState('');
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | ''>('');
  const [conditionFilter, setConditionFilter] = useState<VehicleCondition | ''>('');
  const [sortOption, setSortOption] = useState<VehicleSortOption>('newest');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [page, setPage] = useState(1);

  // Modals & Action States
  const [formState, setFormState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    vehicle: VehicleItem | null;
  }>({ isOpen: false, mode: 'create', vehicle: null });
  const [detailVehicleId, setDetailVehicleId] = useState<string | null>(null);
  const [markSoldVehicle, setMarkSoldVehicle] = useState<VehicleItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VehicleItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setDebouncedCategory(categoryInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, categoryInput]);

  const fetchVehicles = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setErrorMessage(null);
    setErrorCode(undefined);

    try {
      const result = await listAdminVehicles({
        search: debouncedSearch || undefined,
        category: debouncedCategory || undefined,
        status: statusFilter || undefined,
        condition: conditionFilter || undefined,
        includeArchived,
        isFeatured: featuredOnly ? true : undefined,
        sort: sortOption,
        page,
        limit: DEFAULT_PAGINATION.limit,
      });
      if (requestId !== requestIdRef.current) {
        return;
      }
      setVehicles(result.items);
      setPagination(result.pagination);
    } catch (err) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      const parsed = extractApiError(err, 'Gagal memuat daftar kendaraan.');
      setErrorMessage(parsed.message);
      setErrorCode(parsed.code);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [
    debouncedSearch,
    debouncedCategory,
    statusFilter,
    conditionFilter,
    includeArchived,
    featuredOnly,
    sortOption,
    page,
  ]);

  useEffect(() => {
    void fetchVehicles();
  }, [fetchVehicles]);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
    };
  }, []);

  const handleResetFilters = () => {
    setSearchInput('');
    setCategoryInput('');
    setDebouncedSearch('');
    setDebouncedCategory('');
    setStatusFilter('');
    setConditionFilter('');
    setSortOption('newest');
    setIncludeArchived(false);
    setFeaturedOnly(false);
    setPage(1);
  };

  const handleQuickStatusChange = async (
    vehicle: VehicleItem,
    nextStatus: EditableVehicleStatus
  ) => {
    if (vehicle.status === nextStatus) {
      return;
    }
    setStatusUpdatingId(vehicle.id);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updated = await updateVehicleStatus(vehicle.id, nextStatus);
      setVehicles((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSuccessMessage(
        `Status kendaraan "${updated.name}" diperbarui menjadi ${updated.status}.`
      );
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal memperbarui status kendaraan.');
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleFormSuccess = (saved: VehicleItem, mode: 'create' | 'edit') => {
    setFormState({ isOpen: false, mode: 'create', vehicle: null });
    setSuccessMessage(
      mode === 'create'
        ? `Kendaraan "${saved.name}" berhasil ditambahkan.`
        : `Data kendaraan "${saved.name}" berhasil diperbarui.`
    );
    void fetchVehicles();
  };

  const handleSoldSuccess = (result: MarkVehicleSoldResult) => {
    setMarkSoldVehicle(null);
    setSuccessMessage(
      `Closing penjualan "${result.sale.vehicleNameSnapshot}" berhasil dicatat dengan harga aktual ${formatRupiah(
        result.sale.actualSellingPrice
      )} (Selisih negosiasi: ${formatRupiah(result.sale.negotiationDiff)}).`
    );
    void fetchVehicles();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    setDeleteLoading(true);
    setDeleteError(null);

    try {
      const result = await deleteOrArchiveVehicle(deleteTarget.id);
      const targetName = deleteTarget.name;
      setDeleteTarget(null);
      setSuccessMessage(
        result.action === 'ARCHIVED'
          ? `Unit "${targetName}" diarsipkan (soft archive) karena telah memiliki histori penjualan.`
          : `Unit "${targetName}" dihapus permanen (${result.enqueuedCleanupCount} file media diantrekan ke StorageCleanupJob).`
      );
      void fetchVehicles();
    } catch (err) {
      const parsed = extractApiError(
        err,
        'Gagal menghapus atau mengarsipkan kendaraan.'
      );
      setDeleteError(parsed.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns: DataTableColumn<VehicleItem>[] = [
    {
      key: 'unit',
      header: 'Unit Kendaraan',
      widthClass: 'min-w-[290px]',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.primaryImageUrl ? (
            <img
              src={row.primaryImageUrl}
              alt={row.name}
              className="h-12 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-400">
              <Car className="h-5 w-5" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-semibold text-slate-900">
                {row.name}
              </span>
              {row.isFeatured && (
                <Star
                  className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
                  aria-label="Featured"
                />
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
              <span>
                {row.brand} {row.model} ({row.year})
              </span>
              {row.isArchived && <StatusBadge status="ARCHIVED" />}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Kategori & Kondisi',
      render: (row) => (
        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-800">{row.category}</div>
          <StatusBadge status={row.condition} />
        </div>
      ),
    },
    {
      key: 'catalogPrice',
      header: 'Catalog Price',
      align: 'right',
      render: (row) => (
        <span className="font-bold text-slate-900 whitespace-nowrap">
          {formatRupiah(row.catalogPrice)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status Unit',
      render: (row) => {
        const isEditableStatus = !row.isArchived && row.status !== 'SOLD';
        const isUpdating = statusUpdatingId === row.id;

        if (!isEditableStatus) {
          return <StatusBadge status={row.status} size="md" />;
        }

        return (
          <div className="flex items-center gap-2">
            <StatusBadge status={row.status} />
            <select
              aria-label={`Ubah status ${row.name}`}
              value={row.status}
              disabled={isUpdating}
              onChange={(e) =>
                void handleQuickStatusChange(
                  row,
                  e.target.value as EditableVehicleStatus
                )
              }
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-amber-600 disabled:opacity-50"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="BOOKING">BOOKING</option>
            </select>
          </div>
        );
      },
    },
    {
      key: 'updatedAt',
      header: 'Diperbarui (WIB)',
      align: 'right',
      render: (row) => (
        <span className="text-xs text-slate-500 whitespace-nowrap">
          {formatDateTimeWib(row.updatedAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => {
        const canMarkSold =
          !row.isArchived &&
          (row.status === 'AVAILABLE' || row.status === 'BOOKING');

        return (
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setDetailVehicleId(row.id)}
              title="Detail Unit"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <Eye className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={row.isArchived}
              onClick={() =>
                setFormState({ isOpen: true, mode: 'edit', vehicle: row })
              }
              title={
                row.isArchived
                  ? 'Unit diarsipkan tidak dapat diedit'
                  : 'Edit Data Unit'
              }
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Pencil className="h-4 w-4" />
            </button>

            <Link
              to={`/admin/media?vehicleId=${row.id}`}
              title="Kelola Foto & Video"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <ImageIcon className="h-4 w-4" />
            </Link>

            <button
              type="button"
              disabled={!canMarkSold}
              onClick={() => setMarkSoldVehicle(row)}
              title={
                canMarkSold
                  ? 'Closing Penjualan (Mark as Sold)'
                  : 'Hanya unit AVAILABLE atau BOOKING yang dapat di-closing'
              }
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                canMarkSold
                  ? 'bg-brand-accent text-white hover:bg-brand-accentHover'
                  : 'border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              <span>Mark Sold</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setDeleteTarget(row);
              }}
              title="Hapus atau Arsipkan Unit"
              className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Vehicle Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola katalog stok kendaraan showroom, status ketersediaan, serta proses
            closing penjualan (Dual Price Tracking).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/media"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ImageIcon className="h-4 w-4" />
            Kelola Media
          </Link>
          <button
            type="button"
            onClick={() =>
              setFormState({ isOpen: true, mode: 'create', vehicle: null })
            }
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Tambah Kendaraan
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Tutup
          </button>
        </div>
      )}

      {errorMessage && (
        <ErrorAlert
          message={errorMessage}
          code={errorCode}
          onRetry={() => void fetchVehicles()}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      {/* Filter & Search Bar (Desktop Multi-Column) */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-12 gap-3">
          <div className="col-span-4 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama, brand, model, atau kategori..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="col-span-2">
            <input
              type="text"
              value={categoryInput}
              onChange={(e) => setCategoryInput(e.target.value)}
              placeholder="Filter kategori (teks)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="col-span-2">
            <select
              aria-label="Filter Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as VehicleStatus | '');
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            >
              <option value="">Semua Status</option>
              <option value="DRAFT">DRAFT</option>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="BOOKING">BOOKING</option>
              <option value="SOLD">SOLD</option>
            </select>
          </div>

          <div className="col-span-2">
            <select
              aria-label="Filter Kondisi"
              value={conditionFilter}
              onChange={(e) => {
                setConditionFilter(e.target.value as VehicleCondition | '');
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            >
              <option value="">Semua Kondisi</option>
              <option value="USED">USED (Bekas)</option>
              <option value="NEW">NEW (Baru)</option>
            </select>
          </div>

          <div className="col-span-2">
            <select
              aria-label="Urutkan"
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value as VehicleSortOption);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            >
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="flex items-center gap-5 text-xs text-slate-700">
            <label className="flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={featuredOnly}
                onChange={(e) => {
                  setFeaturedOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-brand-accent focus:ring-amber-600"
              />
              <span>Hanya Featured Unit</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => {
                  setIncludeArchived(e.target.checked);
                  setPage(1);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-brand-accent focus:ring-amber-600"
              />
              <span>Tampilkan Unit Diarsipkan</span>
            </label>
          </div>

          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filter
          </button>
        </div>
      </div>

      {/* Desktop DataTable */}
      {!(errorMessage && vehicles.length === 0 && !loading) && (
        <DataTable
          columns={columns}
          data={vehicles}
          keyExtractor={(row) => row.id}
          loading={loading}
          loadingMessage="Memuat data kendaraan..."
          emptyTitle="Tidak ada kendaraan ditemukan"
          emptyDescription="Belum ada data kendaraan yang sesuai dengan filter atau silakan tambahkan unit baru."
          emptyAction={
            <button
              type="button"
              onClick={() =>
                setFormState({ isOpen: true, mode: 'create', vehicle: null })
              }
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Tambah Kendaraan
            </button>
          }
        />
      )}

      {!loading && vehicles.length > 0 && (
        <Pagination
          pagination={pagination}
          onPageChange={setPage}
          itemLabel="kendaraan"
        />
      )}

      {/* Modals */}
      <VehicleFormModal
        isOpen={formState.isOpen}
        mode={formState.mode}
        initialVehicle={formState.vehicle}
        onClose={() =>
          setFormState({ isOpen: false, mode: 'create', vehicle: null })
        }
        onSuccess={handleFormSuccess}
      />

      <VehicleDetailModal
        vehicleId={detailVehicleId}
        onClose={() => setDetailVehicleId(null)}
        onEdit={(vehicle) =>
          setFormState({ isOpen: true, mode: 'edit', vehicle })
        }
        onMarkSold={(vehicle) => setMarkSoldVehicle(vehicle)}
      />

      <MarkAsSoldModal
        vehicle={markSoldVehicle}
        onClose={() => setMarkSoldVehicle(null)}
        onSoldSuccess={handleSoldSuccess}
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus atau Arsipkan Kendaraan"
        variant="danger"
        loading={deleteLoading}
        errorMessage={deleteError}
        confirmLabel="Lanjutkan"
        description={
          deleteTarget ? (
            <div className="space-y-2">
              <p>
                Anda akan menghapus unit{' '}
                <span className="font-semibold text-slate-900">
                  {deleteTarget.name}
                </span>
                .
              </p>
              <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-800">
                  Aturan Keamanan Data:
                </span>{' '}
                Apabila unit ini sudah memiliki riwayat penjualan (
                <span className="font-mono">SalesRecord</span>), sistem akan
                melakukan <span className="font-semibold">Soft Archive</span> (
                <span className="font-mono">isArchived = true</span>) agar histori
                penjualan tetap utuh. Jika belum pernah terjual, unit akan di-
                <span className="font-semibold">Hard Delete</span> permanen dan
                file medianya diantrekan ke{' '}
                <span className="font-mono">StorageCleanupJob</span>.
              </p>
            </div>
          ) : null
        }
      />
    </div>
  );
}
