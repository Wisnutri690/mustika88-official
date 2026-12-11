import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
  Trash2,
} from 'lucide-react';
import { MarkAsSoldModal } from '../../components/admin/vehicles/MarkAsSoldModal';
import { VehicleDetailModal } from '../../components/admin/vehicles/VehicleDetailModal';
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
  VehicleItem,
  VehicleStatus,
} from '../../types/vehicle';
import { formatRupiah } from '../../utils/formatRupiah';

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 15,
  total: 0,
  totalPages: 1,
};

export function VehiclesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const flashSuccess =
    (location.state as { flashSuccess?: string } | null)?.flashSuccess ?? null;

  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);
  const [successMessage, setSuccessMessage] = useState<string | null>(flashSuccess);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | ''>('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [page, setPage] = useState(1);

  const [detailVehicleId, setDetailVehicleId] = useState<string | null>(null);
  const [markSoldVehicle, setMarkSoldVehicle] = useState<VehicleItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VehicleItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) {
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const fetchVehicles = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setErrorMessage(null);
    setErrorCode(undefined);

    try {
      const result = await listAdminVehicles({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        includeArchived,
        sort: 'newest',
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
      const parsed = extractApiError(err, 'Gagal memuat daftar unit.');
      setErrorMessage(parsed.message);
      setErrorCode(parsed.code);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [debouncedSearch, statusFilter, includeArchived, page]);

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
    setDebouncedSearch('');
    setStatusFilter('');
    setIncludeArchived(false);
    setPage(1);
  };

  const handleQuickStatusChange = async (
    vehicle: VehicleItem,
    nextStatus: EditableVehicleStatus,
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
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSuccessMessage(`Status "${updated.name}" diperbarui menjadi ${updated.status}.`);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal memperbarui status unit.');
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleSoldSuccess = (result: MarkVehicleSoldResult) => {
    setMarkSoldVehicle(null);
    setSuccessMessage(
      `Penjualan "${result.sale.vehicleNameSnapshot}" dicatat (${formatRupiah(
        result.sale.actualSellingPrice,
      )}).`,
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
          ? `Unit "${targetName}" diarsipkan karena memiliki riwayat penjualan.`
          : `Unit "${targetName}" berhasil dihapus.`,
      );
      void fetchVehicles();
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal menghapus unit.');
      setDeleteError(parsed.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns: DataTableColumn<VehicleItem>[] = [
    {
      key: 'unit',
      header: 'Unit',
      widthClass: 'min-w-[300px]',
      render: (row) => (
        <div className="flex items-center gap-3.5">
          {row.primaryImageUrl ? (
            <img
              src={row.primaryImageUrl}
              alt={row.name}
              className="h-12 w-16 shrink-0 rounded-sm border border-[#E2E8F0] object-cover"
            />
          ) : (
            <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] text-slate-400">
              <Car className="h-5 w-5" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-bold text-[#0F172A]">
                {row.name}
              </span>
              {row.isFeatured && (
                <span className="shrink-0 rounded-sm bg-[#EA580C] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                  Unggulan
                </span>
              )}
              {row.isArchived && <StatusBadge status="ARCHIVED" sharp />}
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              {row.brand} {row.model}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'categoryYear',
      header: 'Kategori / Tahun',
      render: (row) => (
        <div className="text-xs whitespace-nowrap">
          <div className="font-semibold text-[#0F172A]">{row.category}</div>
          <div className="mt-0.5 font-mono tabular-nums text-slate-500">
            {row.year} • {row.condition === 'NEW' ? 'Baru' : 'Bekas'}
          </div>
        </div>
      ),
    },
    {
      key: 'catalogPrice',
      header: 'Harga Katalog',
      align: 'right',
      render: (row) => (
        <span className="font-mono font-bold tabular-nums text-[#0F172A] whitespace-nowrap">
          {formatRupiah(row.catalogPrice)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const isEditableStatus = !row.isArchived && row.status !== 'SOLD';
        const isUpdating = statusUpdatingId === row.id;

        if (!isEditableStatus) {
          return (
            <div className="whitespace-nowrap">
              <StatusBadge status={row.status} size="md" sharp />
            </div>
          );
        }

        return (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <StatusBadge status={row.status} sharp />
            <select
              aria-label={`Ubah status ${row.name}`}
              value={row.status}
              disabled={isUpdating}
              onChange={(e) =>
                void handleQuickStatusChange(
                  row,
                  e.target.value as EditableVehicleStatus,
                )
              }
              className="rounded-sm border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-[#0F172A] outline-none focus:border-[#1E3A8A] disabled:opacity-50"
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
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => {
        const canMarkSold =
          !row.isArchived &&
          (row.status === 'AVAILABLE' || row.status === 'BOOKING');

        return (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
            <button
              type="button"
              onClick={() => setDetailVehicleId(row.id)}
              title="Lihat Detail"
              className="rounded-sm border border-slate-300 bg-white p-1.5 text-slate-600 hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
            >
              <Eye className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={row.isArchived}
              onClick={() => navigate(`/admin/vehicles/${row.id}/edit`)}
              title={row.isArchived ? 'Unit diarsipkan' : 'Edit Unit'}
              className="rounded-sm border border-slate-300 bg-white p-1.5 text-slate-600 hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Pencil className="h-4 w-4" />
            </button>

            <Link
              to={`/admin/media?vehicleId=${row.id}`}
              title="Foto & Video"
              className="rounded-sm border border-slate-300 bg-white p-1.5 text-slate-600 hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
            >
              <ImageIcon className="h-4 w-4" />
            </Link>

            <button
              type="button"
              disabled={!canMarkSold}
              onClick={() => setMarkSoldVehicle(row)}
              className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-bold ${
                canMarkSold
                  ? 'bg-[#EA580C] text-white hover:bg-[#C2410C]'
                  : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400'
              }`}
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              <span>Terjual</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setDeleteTarget(row);
              }}
              title="Hapus Unit"
              className="rounded-sm border border-rose-300 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        );
      },
    },
  ];

  const hasActiveFilter =
    Boolean(searchInput.trim()) || Boolean(statusFilter) || includeArchived;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#0F172A] sm:text-3xl">
          Daftar Unit
        </h1>

        <Link
          to="/admin/media"
          className="inline-flex min-h-[38px] items-center justify-center gap-2 self-start rounded-sm border border-[#1E3A8A] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white sm:self-auto"
        >
          <ImageIcon className="h-4 w-4" />
          Kelola Foto &amp; Video
        </Link>
      </div>

      {successMessage && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-emerald-300 border-l-4 border-l-[#15803D] bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
          <div className="flex items-center gap-2.5">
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
          onRetry={() => void fetchVehicles()}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      <div className="flex flex-col gap-3 rounded-md border border-[#E2E8F0] bg-white p-4 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama, merek, atau model unit..."
            className="min-h-[38px] w-full rounded-sm border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <select
            aria-label="Filter Status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as VehicleStatus | '');
              setPage(1);
            }}
            className="min-h-[38px] min-w-0 flex-1 rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A] sm:w-44 sm:flex-none"
          >
            <option value="">Semua Status</option>
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="BOOKING">BOOKING</option>
            <option value="DRAFT">DRAFT</option>
            <option value="SOLD">SOLD</option>
          </select>

          <label className="flex min-h-[38px] cursor-pointer items-center gap-2 whitespace-nowrap px-1 text-xs font-medium text-[#334155]">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => {
                setIncludeArchived(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded-sm border-slate-300 text-[#1E3A8A]"
            />
            <span>Arsip</span>
          </label>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}

          <Link
            to="/admin/vehicles/new"
            className="inline-flex min-h-[38px] w-full shrink-0 items-center justify-center gap-1.5 rounded-sm bg-[#EA580C] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C] sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Tambah Unit
          </Link>
        </div>
      </div>

      {!(errorMessage && vehicles.length === 0 && !loading) && (
        <DataTable
          columns={columns}
          data={vehicles}
          keyExtractor={(row) => row.id}
          loading={loading}
          loadingMessage="Memuat daftar unit..."
          emptyTitle="Tidak ada unit ditemukan"
          emptyAction={
            <Link
              to="/admin/vehicles/new"
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#EA580C] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
            >
              <Plus className="h-4 w-4" />
              Tambah Unit
            </Link>
          }
          renderMobileCard={(row) => {
            const isEditableStatus = !row.isArchived && row.status !== 'SOLD';
            const isUpdating = statusUpdatingId === row.id;
            const canMarkSold =
              !row.isArchived &&
              (row.status === 'AVAILABLE' || row.status === 'BOOKING');

            return (
              <div>
                <div className="flex items-start gap-3">
                  {row.primaryImageUrl ? (
                    <img
                      src={row.primaryImageUrl}
                      alt={row.name}
                      className="h-14 w-20 shrink-0 rounded-sm border border-[#E2E8F0] object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] text-slate-400">
                      <Car className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 text-sm font-bold leading-snug text-[#0F172A]">
                        {row.name}
                      </div>
                      <div className="shrink-0">
                        <StatusBadge status={row.status} sharp />
                      </div>
                    </div>

                    <div className="mt-0.5 text-xs text-slate-600">
                      {row.brand} {row.model}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                      {row.category} • {row.year} •{' '}
                      {row.condition === 'NEW' ? 'Baru' : 'Bekas'}
                    </div>

                    {(row.isFeatured || row.isArchived) && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {row.isFeatured && (
                          <span className="rounded-sm bg-[#EA580C] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                            Unggulan
                          </span>
                        )}
                        {row.isArchived && <StatusBadge status="ARCHIVED" sharp />}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5">
                  <span className="font-mono text-sm font-bold tabular-nums text-[#EA580C]">
                    {formatRupiah(row.catalogPrice)}
                  </span>

                  {isEditableStatus && (
                    <select
                      aria-label={`Ubah status ${row.name}`}
                      value={row.status}
                      disabled={isUpdating}
                      onChange={(e) =>
                        void handleQuickStatusChange(
                          row,
                          e.target.value as EditableVehicleStatus,
                        )
                      }
                      className="min-h-[36px] rounded-sm border border-slate-300 bg-white px-2.5 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#1E3A8A] disabled:opacity-50"
                    >
                      <option value="DRAFT">DRAFT</option>
                      <option value="AVAILABLE">AVAILABLE</option>
                      <option value="BOOKING">BOOKING</option>
                    </select>
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-2.5">
                  <button
                    type="button"
                    onClick={() => setDetailVehicleId(row.id)}
                    className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Detail</span>
                  </button>

                  <button
                    type="button"
                    disabled={row.isArchived}
                    onClick={() => navigate(`/admin/vehicles/${row.id}/edit`)}
                    className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <Link
                    to={`/admin/media?vehicleId=${row.id}`}
                    className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>Media</span>
                  </Link>

                  <button
                    type="button"
                    disabled={!canMarkSold}
                    onClick={() => setMarkSoldVehicle(row)}
                    className={`inline-flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-bold ${
                      canMarkSold
                        ? 'bg-[#EA580C] text-white hover:bg-[#C2410C]'
                        : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400'
                    }`}
                  >
                    <BadgeCheck className="h-3.5 w-3.5" />
                    <span>Terjual</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setDeleteTarget(row);
                    }}
                    aria-label={`Hapus ${row.name}`}
                    className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm border border-rose-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          }}
        />
      )}

      {!loading && vehicles.length > 0 && (
        <Pagination
          pagination={pagination}
          onPageChange={setPage}
          itemLabel="unit"
        />
      )}

      <VehicleDetailModal
        vehicleId={detailVehicleId}
        onClose={() => setDetailVehicleId(null)}
        onEdit={(vehicle) => navigate(`/admin/vehicles/${vehicle.id}/edit`)}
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
        title="Hapus Unit Kendaraan"
        variant="danger"
        loading={deleteLoading}
        errorMessage={deleteError}
        confirmLabel="Hapus Unit"
        description={
          deleteTarget ? (
            <p>
              Anda akan menghapus unit{' '}
              <span className="font-bold text-[#0F172A]">
                {deleteTarget.name}
              </span>
              . Jika unit sudah memiliki transaksi penjualan, status akan
              diarsipkan secara otomatis.
            </p>
          ) : null
        }
      />
    </div>
  );
}
