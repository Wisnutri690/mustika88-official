import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  MessageCircle,
  Pencil,
  Phone,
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
  reorderMarketings,
  updateMarketing,
  updateMarketingStatus,
} from '../../services/marketing.service';
import type { MarketingItem, MarketingStatus } from '../../types/marketing';
import { buildWhatsappUrl } from '../../utils/whatsapp';

export function MarketingManagementPage() {
  const [marketings, setMarketings] = useState<MarketingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);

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
  const requestIdRef = useRef(0);

  const fetchMarketings = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setErrorMessage(null);
    setErrorCode(undefined);

    try {
      const items = await listAdminMarketings({ page: 1, limit: 50 });
      if (reqId !== requestIdRef.current) {
        return;
      }
      setMarketings(items);
    } catch (err) {
      if (reqId !== requestIdRef.current) {
        return;
      }
      const parsed = extractApiError(err, 'Gagal memuat data tim marketing.');
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchMarketings();
    return () => {
      requestIdRef.current += 1;
    };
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

  const rouletteQueue = useMemo(
    () =>
      marketings
        .filter((m) => m.roulettePosition !== null && m.roulettePosition !== undefined)
        .sort((a, b) => (a.roulettePosition ?? 999) - (b.roulettePosition ?? 999)),
    [marketings],
  );

  const nextRouletteMarketing = useMemo(
    () => rouletteQueue.find((m) => m.isNextRoulette) ?? rouletteQueue[0] ?? null,
    [rouletteQueue],
  );

  const suggestedSortOrder = useMemo(() => {
    if (marketings.length === 0) {
      return 1;
    }
    const maxOrder = Math.max(...marketings.map((m) => m.sortOrder));
    return Math.min(10000, Math.max(1, maxOrder + 1));
  }, [marketings]);

  const handleMoveOrder = async (
    index: number,
    direction: 'up' | 'down',
  ) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (
      reordering ||
      targetIndex < 0 ||
      targetIndex >= marketings.length
    ) {
      return;
    }

    const nextList = [...marketings];
    const current = nextList[index];
    const neighbor = nextList[targetIndex];
    nextList[index] = neighbor;
    nextList[targetIndex] = current;

    const hasUniqueSortOrders =
      new Set(marketings.map((m) => m.sortOrder)).size === marketings.length;

    const updates = hasUniqueSortOrders
      ? [
          { id: current.id, sortOrder: neighbor.sortOrder },
          { id: neighbor.id, sortOrder: current.sortOrder },
        ]
      : nextList.map((item, idx) => ({
          id: item.id,
          sortOrder: idx + 1,
        }));

    setReordering(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await reorderMarketings(updates);
      setSuccessMessage(`Urutan tampil "${current.name}" berhasil diperbarui.`);
      await fetchMarketings();
    } catch (err) {
      const parsed = extractApiError(
        err,
        'Gagal mengubah urutan tampil marketing.',
      );
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setReordering(false);
    }
  };

  const columns: DataTableColumn<MarketingItem>[] = [
    {
      key: 'sortOrder',
      header: 'Urutan',
      align: 'center',
      widthClass: 'w-[128px]',
      render: (row, index) => (
        <div className="inline-flex items-center gap-2 whitespace-nowrap">
          <span className="inline-flex min-w-[2.5rem] items-center justify-center rounded-sm border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 font-mono text-xs font-bold tabular-nums text-[#1E3A8A]">
            #{row.sortOrder}
          </span>
          <div className="flex flex-col gap-0.5">
            <button
              type="button"
              aria-label={`Naikkan urutan ${row.name}`}
              title="Naikkan urutan"
              disabled={reordering || index === 0}
              onClick={() => void handleMoveOrder(index, 'up')}
              className="flex h-5 w-6 items-center justify-center rounded-sm border border-slate-300 bg-white text-[#334155] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowUp className="h-3 w-3" />
            </button>
            <button
              type="button"
              aria-label={`Turunkan urutan ${row.name}`}
              title="Turunkan urutan"
              disabled={reordering || index === marketings.length - 1}
              onClick={() => void handleMoveOrder(index, 'down')}
              className="flex h-5 w-6 items-center justify-center rounded-sm border border-slate-300 bg-white text-[#334155] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowDown className="h-3 w-3" />
            </button>
          </div>
        </div>
      ),
    },
    {
      key: 'profile',
      header: 'Foto & Nama',
      widthClass: 'min-w-[240px]',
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
            <div className="truncate font-bold text-[#0F172A]">{row.name}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'roulette',
      header: 'Antrean',
      align: 'center',
      render: (row) => {
        if (row.roulettePosition === null || row.roulettePosition === undefined) {
          return <span className="font-mono text-xs text-slate-400">—</span>;
        }
        return (
          <span
            className={`inline-flex items-center justify-center rounded-sm px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
              row.isNextRoulette
                ? 'bg-[#EA580C] text-white'
                : 'border border-slate-200 bg-slate-100 text-[#1E3A8A]'
            }`}
          >
            #{row.roulettePosition}
          </span>
        );
      },
    },
    {
      key: 'phone',
      header: 'Nomor WA',
      render: (row) => (
        <span className="whitespace-nowrap font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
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
          <div className="flex items-center gap-2 whitespace-nowrap">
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
        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#0F172A] sm:text-3xl">
          Tim Marketing
        </h1>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => void fetchMarketings()}
            disabled={loading}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-sm border border-[#1E3A8A] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>

          <button
            type="button"
            onClick={() =>
              setFormState({ isOpen: true, mode: 'create', marketing: null })
            }
            className="inline-flex min-h-[38px] items-center gap-2 rounded-sm bg-[#EA580C] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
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

      {!loading && !(errorMessage && marketings.length === 0) && (
        <section className="rounded-md border border-[#E2E8F0] bg-white p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3.5">
              {nextRouletteMarketing ? (
                <>
                  {nextRouletteMarketing.photoUrl ? (
                    <img
                      src={nextRouletteMarketing.photoUrl}
                      alt={nextRouletteMarketing.name}
                      className="h-12 w-12 shrink-0 rounded-sm border border-orange-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-orange-200 bg-orange-50 text-[#EA580C]">
                      <User className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                      <Shuffle className="h-3.5 w-3.5 text-[#EA580C]" />
                      <span>Estimasi Giliran Roulette (Pilih Acak)</span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-[#0F172A]">
                        {nextRouletteMarketing.name}
                      </span>
                      <span className="rounded-sm bg-[#EA580C] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                        Giliran Berikutnya #1
                      </span>
                      <StatusBadge status={nextRouletteMarketing.status} sharp />
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2.5 text-sm text-slate-500">
                  <Shuffle className="h-4 w-4 text-slate-400" />
                  <span>
                    Belum ada marketing berstatus <strong>ACTIVE</strong> dalam antrean roulette.
                  </span>
                </div>
              )}
            </div>

            {rouletteQueue.length > 0 && (
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                {rouletteQueue.map((item, idx) => (
                  <div key={item.id} className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`inline-flex min-w-0 items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-semibold ${
                        item.isNextRoulette
                          ? 'border-orange-300 bg-orange-50 text-[#EA580C]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                      }`}
                    >
                      <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums">
                        #{item.roulettePosition}
                      </span>
                      <span className="max-w-[120px] truncate">{item.name}</span>
                    </span>
                    {idx < rouletteQueue.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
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
          renderMobileCard={(row, index) => {
            const isUpdating = statusUpdatingId === row.id;
            const waUrl = buildWhatsappUrl(row.phone);

            return (
              <div>
                <div className="flex items-start gap-3">
                  {row.photoUrl ? (
                    <img
                      src={row.photoUrl}
                      alt={row.name}
                      className="h-11 w-11 shrink-0 rounded-sm border border-[#E2E8F0] object-cover"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] text-[#1E3A8A]">
                      <User className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-1.5">
                      <div className="min-w-0 text-sm font-bold leading-snug text-[#0F172A]">
                        {row.name}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1">
                        <StatusBadge status={row.status} sharp />
                        {!row.isActive && (
                          <StatusBadge status="OFFLINE" label="Nonaktif" sharp />
                        )}
                      </div>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded-sm border border-[#CBD5E1] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#1E3A8A]">
                        #{row.sortOrder}
                      </span>
                      {row.roulettePosition !== null &&
                        row.roulettePosition !== undefined && (
                          <span
                            className={`inline-flex items-center rounded-sm px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                              row.isNextRoulette
                                ? 'bg-[#EA580C] text-white'
                                : 'border border-slate-200 bg-slate-100 text-[#1E3A8A]'
                            }`}
                          >
                            Antrean #{row.roulettePosition}
                          </span>
                        )}
                    </div>

                    <div className="mt-1.5 flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums text-[#334155]">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{row.phone || '-'}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Naikkan urutan ${row.name}`}
                      title="Naikkan urutan"
                      disabled={reordering || index === 0}
                      onClick={() => void handleMoveOrder(index, 'up')}
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm border border-slate-300 bg-white text-[#334155] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Turunkan urutan ${row.name}`}
                      title="Turunkan urutan"
                      disabled={reordering || index === marketings.length - 1}
                      onClick={() => void handleMoveOrder(index, 'down')}
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm border border-slate-300 bg-white text-[#334155] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>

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
                    className="min-h-[36px] flex-1 max-w-[160px] rounded-sm border border-slate-300 bg-white px-2.5 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#1E3A8A] disabled:opacity-50"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="OFFLINE">OFFLINE</option>
                    <option value="ON_LEAVE">ON_LEAVE</option>
                  </select>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-2.5">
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

                  <button
                    type="button"
                    onClick={() =>
                      setFormState({ isOpen: true, mode: 'edit', marketing: row })
                    }
                    className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-sm border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setToggleError(null);
                      setToggleActiveTarget(row);
                    }}
                    className={`inline-flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-sm border px-3 py-1.5 text-xs font-semibold ${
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
                    aria-label={`Hapus ${row.name}`}
                    className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1 rounded-sm border border-rose-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            );
          }}
        />
      )}

      <MarketingFormModal
        isOpen={formState.isOpen}
        mode={formState.mode}
        initialMarketing={formState.marketing}
        suggestedSortOrder={suggestedSortOrder}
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
