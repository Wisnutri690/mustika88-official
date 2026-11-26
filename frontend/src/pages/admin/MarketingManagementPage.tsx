import { useCallback, useEffect, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import { MarketingFormModal } from '../../components/admin/marketing/MarketingFormModal';
import {
  DataTable,
  ErrorAlert,
  StatusBadge,
  type DataTableColumn,
} from '../../components/ui';
import { extractApiError } from '../../services/api';
import {
  listAdminMarketings,
  updateMarketingStatus,
} from '../../services/marketing.service';
import type {
  MarketingItem,
  MarketingStatus,
} from '../../types/marketing';
import { formatRupiah } from '../../utils/formatRupiah';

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
    nextStatus: MarketingStatus
  ) => {
    if (marketing.status === nextStatus) {
      return;
    }
    setStatusUpdatingId(marketing.id);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updated = await updateMarketingStatus(marketing.id, nextStatus);
      setMarketings((prev) =>
        prev.map((m) =>
          m.id === updated.id
            ? { ...updated, performance: m.performance }
            : m
        )
      );
      setSuccessMessage(
        `Status kehadiran "${updated.name}" diubah ke ${updated.status}.`
      );
    } catch (err) {
      const parsed = extractApiError(
        err,
        'Gagal memperbarui status kehadiran marketing.'
      );
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleFormSuccess = (
    saved: MarketingItem,
    mode: 'create' | 'edit'
  ) => {
    setFormState({ isOpen: false, mode: 'create', marketing: null });
    setSuccessMessage(
      mode === 'create'
        ? `Marketing "${saved.name}" berhasil ditambahkan ke daftar Round Robin.`
        : `Profil marketing "${saved.name}" berhasil diperbarui.`
    );
    void fetchMarketings();
  };

  const totalMembers = marketings.length;
  const eligibleRoundRobinCount = marketings.filter(
    (m) => m.isActive && m.status === 'ACTIVE'
  ).length;
  const totalLeadsTeam = marketings.reduce(
    (sum, m) => sum + m.performance.totalLeads,
    0
  );
  const totalActualRevenueTeam = marketings
    .reduce((sum, m) => {
      const val = /^\d+$/.test(m.performance.totalActualRevenue)
        ? BigInt(m.performance.totalActualRevenue)
        : BigInt(0);
      return sum + val;
    }, BigInt(0))
    .toString();

  const columns: DataTableColumn<MarketingItem>[] = [
    {
      key: 'sortOrder',
      header: 'Urutan RR',
      align: 'center',
      render: (row) => (
        <span className="inline-flex h-7 min-w-[32px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2 font-mono text-xs font-bold text-slate-800">
          #{row.sortOrder}
        </span>
      ),
    },
    {
      key: 'profile',
      header: 'Profil Marketing',
      widthClass: 'min-w-[260px]',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.photoUrl ? (
            <img
              src={row.photoUrl}
              alt={row.name}
              className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-500">
              <User className="h-4 w-4" />
            </div>
          )}

          <div className="min-w-0">
            <div className="truncate font-semibold text-slate-900">
              {row.name}
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              Telp internal:{' '}
              <span className="font-mono text-slate-700">
                {row.phone || '-'}
              </span>
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status Kehadiran',
      render: (row) => {
        const isUpdating = statusUpdatingId === row.id;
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
                  e.target.value as MarketingStatus
                )
              }
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-amber-600 disabled:opacity-50"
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
      key: 'eligibility',
      header: 'Keaktifan & Round Robin',
      render: (row) => {
        const eligible = row.isActive && row.status === 'ACTIVE';
        return (
          <div className="space-y-1">
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                row.isActive
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              {row.isActive ? 'Akun Aktif' : 'Nonaktif'}
            </span>
            <div
              className={`text-[11px] font-medium ${
                eligible ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {eligible ? 'Masuk antrean Round Robin' : 'Dilewati Round Robin'}
            </div>
          </div>
        );
      },
    },
    {
      key: 'leads',
      header: 'Total Leads',
      align: 'center',
      render: (row) => (
        <span className="font-semibold text-slate-800">
          {row.performance.totalLeads}
        </span>
      ),
    },
    {
      key: 'unitsSold',
      header: 'Unit Closing',
      align: 'center',
      render: (row) => (
        <span className="font-bold text-slate-900">
          {row.performance.unitsSold}
        </span>
      ),
    },
    {
      key: 'revenue',
      header: 'Omzet Aktual',
      align: 'right',
      render: (row) => (
        <span className="font-bold text-slate-900 whitespace-nowrap">
          {formatRupiah(row.performance.totalActualRevenue)}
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
          onClick={() =>
            setFormState({ isOpen: true, mode: 'edit', marketing: row })
          }
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Marketing Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola tim sales/marketing showroom, urutan Round Robin (`sortOrder`), status
            kehadiran, dan pantau performa leads serta omzet closing.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void fetchMarketings()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() =>
              setFormState({ isOpen: true, mode: 'create', marketing: null })
            }
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Tambah Marketing
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Tim Marketing */}
      <div className="grid grid-cols-4 gap-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Anggota Tim
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Users className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {totalMembers}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Tanpa akun login terpisah (MVP)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Eligible Round Robin
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <UserCheck className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-emerald-700">
            {eligibleRoundRobinCount}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Status ACTIVE &amp; isActive = true
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Leads Terdistribusi
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <MessageSquare className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {totalLeadsTeam}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Akumulasi seluruh lead masuk
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Akumulasi Omzet Tim
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-brand-accent">
              <Banknote className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {formatRupiah(totalActualRevenueTeam)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Berdasarkan SalesRecord COMPLETED
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700 shadow-sm">
        <ShieldCheck className="h-4 w-4 shrink-0 text-brand-accent" />
        <span>
          <span className="font-semibold text-slate-900">Aturan Privasi &amp; WA Resmi:</span>{' '}
          Nomor telepon marketing hanya tampil untuk Admin. Seluruh kontak publik melalui
          Official Website tetap dialirkan ke 1 nomor WhatsApp resmi showroom.
        </span>
      </div>

      {successMessage && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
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
          loadingMessage="Memuat daftar dan metrik performa marketing..."
          emptyTitle="Belum ada tim marketing"
          emptyDescription="Tambahkan anggota tim marketing pertama untuk mengaktifkan distribusi lead Round Robin dan pemilihan closing penjualan."
          emptyAction={
            <button
              type="button"
              onClick={() =>
                setFormState({ isOpen: true, mode: 'create', marketing: null })
              }
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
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
    </div>
  );
}
