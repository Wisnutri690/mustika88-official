import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  Shuffle,
  Trash2,
  User,
  UserCheck,
  UserX,
} from 'lucide-react';
import { MarketingFormModal } from '../../components/admin/marketing/MarketingFormModal';
import {
  ConfirmDialog,
  DataTable,
  ErrorAlert,
  StatusBadge,
  type DataTableColumn,
} from '../../components/ui';
import { extractApiError } from '../../services/api';
import {
  deleteMarketing,
  listAdminMarketings,
  updateMarketing,
  updateMarketingStatus,
} from '../../services/marketing.service';
import type { MarketingItem, MarketingStatus } from '../../types/marketing';

export function MarketingManagementPage() {
  const [marketings, setMarketings] = useState<MarketingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);

  const [formState, setFormState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    marketing: MarketingItem | null;
  }>({ isOpen: false, mode: 'create', marketing: null });

  const [toggleActiveTarget, setToggleActiveTarget] =
    useState<MarketingItem | null>(null);
  const [togglingActive, setTogglingActive] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<MarketingItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchMarketings = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    setErrorCode(undefined);

    try {
      const items = await listAdminMarketings();
      setMarketings(items);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal memuat data tim marketing.');
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMarketings();
  }, [fetchMarketings]);

  const handleQuickStatusChange = async (
    marketing: MarketingItem,
    nextStatus: MarketingStatus,
  ) => {
    if (marketing.status === nextStatus) {
      return;
    }
    setStatusUpdatingId(marketing.id);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updated = await updateMarketingStatus(marketing.id, nextStatus);
      setSuccessMessage(`Status "${updated.name}" diubah ke ${updated.status}.`);
      void fetchMarketings();
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal memperbarui status marketing.');
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleConfirmToggleActive = async () => {
    if (!toggleActiveTarget) {
      return;
    }
    const nextIsActive = !toggleActiveTarget.isActive;
    setTogglingActive(true);
    setToggleError(null);
    setSuccessMessage(null);

    try {
      const updated = await updateMarketing(toggleActiveTarget.id, {
        isActive: nextIsActive,
      });
      setToggleActiveTarget(null);
      setSuccessMessage(
        nextIsActive
          ? `Akun marketing "${updated.name}" diaktifkan kembali.`
          : `Akun marketing "${updated.name}" dinonaktifkan dari distribusi aktif.`,
      );
      void fetchMarketings();
    } catch (err) {
      setToggleError(
        extractApiError(err, 'Gagal mengubah status keaktifan marketing.')
          .message,
      );
    } finally {
      setTogglingActive(false);
    }
  };

  const handleFormSuccess = (
    saved: MarketingItem,
    mode: 'create' | 'edit',
  ) => {
    setFormState({ isOpen: false, mode: 'create', marketing: null });
    setSuccessMessage(
      mode === 'create'
        ? `Marketing "${saved.name}" berhasil ditambahkan.`
        : `Profil "${saved.name}" berhasil diperbarui.`,
    );
    void fetchMarketings();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    setSuccessMessage(null);

    try {
      const result = await deleteMarketing(deleteTarget.id);
      setDeleteTarget(null);
      setSuccessMessage(`Marketing "${result.name}" berhasil dihapus permanen.`);
      void fetchMarketings();
    } catch (err) {
      setDeleteError(
        extractApiError(err, 'Gagal menghapus data marketing.').message,
      );
    } finally {
      setDeleting(false);
    }
  };

  const columns: DataTableColumn<MarketingItem>[] = [
    {
      key: 'profile',
      header: 'Foto & Nama',
      widthClass: 'min-w-[280px]',
      render: (row) => (
        <div className="flex items-center gap-3.5">
          {row.photoUrl ? (
            <img
              src={row.photoUrl}
              alt={row.name}
              className="h-10 w-10 shrink-0 rounded-sm border border-[#E2E8F0] object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] text-[#1E3A8A]">
              <User className="h-4 w-4" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate font-bold text-[#0F172A]">{row.name}</span>
              {row.isNextRoulette && (
                <span className="inline-flex items-center gap-1 rounded-sm bg-[#EA580C] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                  <Shuffle className="h-3 w-3" />
                  Giliran Berikutnya (#1)
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-slate-500">
              <span>Urutan #{row.sortOrder}</span>
              {row.roulettePosition !== null && row.roulettePosition !== undefined ? (
                <span
                  className={`rounded-sm px-1.5 py-0.5 text-[10px] font-semibold ${
                    row.isNextRoulette
                      ? 'bg-orange-50 text-[#EA580C] border border-orange-200'
                      : 'bg-blue-50 text-[#1E3A8A] border border-blue-200'
                  }`}
                >
                  Antrean Roulette #{row.roulettePosition}
                </span>
              ) : (
                <span className="text-[10px] text-slate-400">Tidak di antrean</span>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Nomor WA',
      render: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
          {row.phone || '-'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status Aktif',
      render: (row) => {
        const isUpdating = statusUpdatingId === row.id;
        return (
          <div className="flex items-center gap-2">
            <StatusBadge status={row.status} sharp />
            {!row.isActive && (
              <StatusBadge status="OFFLINE" label="Nonaktif" sharp />
            )}
            <select
              aria-label={`Ubah status ${row.name}`}
              value={row.status}
              disabled={isUpdating || !row.isActive}
              onChange={(e) =>
                void handleQuickStatusChange(
                  row,
                  e.target.value as MarketingStatus,
                )
              }
              className="rounded-sm border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-[#0F172A] outline-none focus:border-[#1E3A8A] disabled:opacity-50"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="OFFLINE">OFFLINE</option>
              <option value="ON_LEAVE">ON_LEAVE</option>
            </select>
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() =>
              setFormState({ isOpen: true, mode: 'edit', marketing: row })
            }
            className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>

          <button
            type="button"
            onClick={() => {
              setToggleError(null);
              setToggleActiveTarget(row);
            }}
            className={`inline-flex items-center gap-1 rounded-sm border px-2.5 py-1.5 text-xs font-semibold ${
              row.isActive
                ? 'border-amber-300 bg-white text-amber-700 hover:bg-amber-50'
                : 'border-emerald-300 bg-white text-[#15803D] hover:bg-emerald-50'
            }`}
          >
            {row.isActive ? (
              <>
                <UserX className="h-3.5 w-3.5" />
                <span>Nonaktifkan</span>
              </>
            ) : (
              <>
                <UserCheck className="h-3.5 w-3.5" />
                <span>Aktifkan</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#0F172A]">
          Tim Marketing
        </h1>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void fetchMarketings()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-sm border border-[#1E3A8A] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>

          <button
            type="button"
            onClick={() =>
              setFormState({ isOpen: true, mode: 'create', marketing: null })
            }
            className="inline-flex items-center gap-2 rounded-sm bg-[#EA580C] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
          >
            <Plus className="h-4 w-4" />
            Tambah Marketing
          </button>
        </div>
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
          onRetry={() => void fetchMarketings()}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      {!(errorMessage && marketings.length === 0 && !loading) && (
        <DataTable
          columns={columns}
          data={marketings}
          keyExtractor={(row) => row.id}
          loading={loading}
          loadingMessage="Memuat daftar tim marketing..."
          emptyTitle="Belum ada tim marketing"
          emptyAction={
            <button
              type="button"
              onClick={() =>
                setFormState({ isOpen: true, mode: 'create', marketing: null })
              }
              className="inline-flex items-center gap-2 rounded-sm bg-[#EA580C] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
            >
              <Plus className="h-4 w-4" />
              Tambah Marketing
            </button>
          }
        />
      )}

      <MarketingFormModal
        isOpen={formState.isOpen}
        mode={formState.mode}
        initialMarketing={formState.marketing}
        onClose={() =>
          setFormState({ isOpen: false, mode: 'create', marketing: null })
        }
        onSuccess={handleFormSuccess}
      />

      <ConfirmDialog
        isOpen={toggleActiveTarget !== null}
        onClose={() => setToggleActiveTarget(null)}
        onConfirm={handleConfirmToggleActive}
        title={
          toggleActiveTarget?.isActive
            ? 'Nonaktifkan Marketing'
            : 'Aktifkan Marketing'
        }
        variant={toggleActiveTarget?.isActive ? 'danger' : 'primary'}
        loading={togglingActive}
        errorMessage={toggleError}
        confirmLabel={
          toggleActiveTarget?.isActive ? 'Nonaktifkan' : 'Aktifkan'
        }
        description={
          toggleActiveTarget ? (
            <p>
              {toggleActiveTarget.isActive
                ? `Marketing "${toggleActiveTarget.name}" akan dinonaktifkan dari pilihan publik dan antrean Round Robin tanpa menghapus riwayat penjualan yang sudah ada.`
                : `Marketing "${toggleActiveTarget.name}" akan diaktifkan kembali pada daftar tim marketing.`}
            </p>
          ) : null
        }
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Marketing Permanen"
        variant="danger"
        loading={deleting}
        errorMessage={deleteError}
        confirmLabel="Hapus Permanen"
        description={
          deleteTarget ? (
            <p>
              Anda akan menghapus permanen marketing{' '}
              <span className="font-bold text-[#0F172A]">
                {deleteTarget.name}
              </span>
              . Data penjualan dan log lead yang sudah tercatat akan tetap aman
              menggunakan snapshot nama marketing sebelumnya.
            </p>
          ) : null
        }
      />
    </div>
  );
}
