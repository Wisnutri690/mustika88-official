import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Car,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  Video,
} from 'lucide-react';
import { extractApiError } from '../../../services/api';
import { getAdminVehicleById } from '../../../services/vehicle.service';
import type { VehicleDetailItem, VehicleItem } from '../../../types/vehicle';
import { formatDateTimeWib } from '../../../utils/formatDate';
import { formatRupiah } from '../../../utils/formatRupiah';
import { ErrorAlert, LoadingState, Modal, StatusBadge } from '../../ui';

export interface VehicleDetailModalProps {
  vehicleId: string | null;
  onClose: () => void;
  onEdit: (vehicle: VehicleItem) => void;
  onMarkSold: (vehicle: VehicleItem) => void;
}

export function VehicleDetailModal({
  vehicleId,
  onClose,
  onEdit,
  onMarkSold,
}: VehicleDetailModalProps) {
  const [detail, setDetail] = useState<VehicleDetailItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  const loadDetail = useCallback(async (id: string) => {
    setLoading(true);
    setErrorMessage(null);
    setErrorCode(undefined);
    try {
      const data = await getAdminVehicleById(id);
      setDetail(data);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal memuat detail unit.');
      setErrorMessage(parsed.message);
      setErrorCode(parsed.code);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!vehicleId) {
      setDetail(null);
      return;
    }
    void loadDetail(vehicleId);
  }, [vehicleId, loadDetail]);

  const images = detail?.media?.filter((m) => m.type === 'IMAGE') ?? [];
  const videos = detail?.media?.filter((m) => m.type === 'VIDEO') ?? [];
  const canMarkSold =
    detail !== null &&
    !detail.isArchived &&
    (detail.status === 'AVAILABLE' || detail.status === 'BOOKING');
  const specEntries =
    detail?.specifications && typeof detail.specifications === 'object'
      ? Object.entries(detail.specifications)
      : [];

  return (
    <Modal
      isOpen={vehicleId !== null}
      onClose={onClose}
      maxWidth="2xl"
      title={detail?.name ?? 'Detail Unit'}
      footer={
        <>
          {detail && (
            <Link
              to={`/admin/media?vehicleId=${detail.id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
            >
              <ImageIcon className="h-4 w-4" />
              Foto &amp; Video
            </Link>
          )}
          {detail && !detail.isArchived && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(detail);
              }}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#1E3A8A] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white"
            >
              <Pencil className="h-4 w-4" />
              Edit
            </button>
          )}
          {canMarkSold && detail && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onMarkSold(detail);
              }}
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#EA580C] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
            >
              <BadgeCheck className="h-4 w-4" />
              Tandai Terjual
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm bg-[#1E3A8A] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1D4ED8]"
          >
            Tutup
          </button>
        </>
      }
    >
      {loading && <LoadingState message="Memuat detail unit..." />}

      {!loading && errorMessage && vehicleId && (
        <ErrorAlert
          message={errorMessage}
          code={errorCode}
          onRetry={() => void loadDetail(vehicleId)}
        />
      )}

      {!loading && detail && (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 rounded-md border border-[#E2E8F0] border-l-4 border-l-[#EA580C] bg-[#F8FAFC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detail.status} size="md" sharp />
              <StatusBadge status={detail.condition} size="md" sharp />
              {detail.isFeatured && (
                <span className="rounded-sm bg-[#EA580C] px-2 py-1 font-mono text-[11px] font-bold uppercase text-white">
                  Unggulan
                </span>
              )}
              {detail.isArchived && <StatusBadge status="ARCHIVED" size="md" sharp />}
              <span className="rounded-sm border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#334155]">
                {detail.category}
              </span>
            </div>

            <div className="sm:text-right">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Harga Katalog
              </div>
              <div className="font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {formatRupiah(detail.catalogPrice)}
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-[#E2E8F0] bg-[#E2E8F0] text-sm sm:grid-cols-2 md:grid-cols-3">
            <div className="bg-white p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Merek &amp; Model
              </dt>
              <dd className="mt-1 font-bold text-[#0F172A]">
                {detail.brand} {detail.model}
              </dd>
            </div>
            <div className="bg-white p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Tahun
              </dt>
              <dd className="mt-1 font-mono font-bold tabular-nums text-[#0F172A]">
                {detail.year}
              </dd>
            </div>
            <div className="bg-white p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Transaksi Penjualan
              </dt>
              <dd className="mt-1 font-mono font-bold tabular-nums text-[#0F172A]">
                {detail.salesCount} transaksi
              </dd>
            </div>
            <div className="bg-white p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Transmisi
              </dt>
              <dd className="mt-1 font-medium text-[#334155]">
                {detail.transmission || '-'}
              </dd>
            </div>
            <div className="bg-white p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Bahan Bakar
              </dt>
              <dd className="mt-1 font-medium text-[#334155]">
                {detail.fuelType || '-'}
              </dd>
            </div>
            <div className="bg-white p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Kilometer
              </dt>
              <dd className="mt-1 font-mono font-medium tabular-nums text-[#334155]">
                {detail.mileage !== null && detail.mileage !== undefined
                  ? `${detail.mileage.toLocaleString('id-ID')} km`
                  : '-'}
              </dd>
            </div>
            <div className="bg-white p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Warna
              </dt>
              <dd className="mt-1 font-medium text-[#334155]">
                {detail.color || '-'}
              </dd>
            </div>
            <div className="bg-white p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Kapasitas Mesin
              </dt>
              <dd className="mt-1 font-mono font-medium text-[#334155]">
                {detail.engineCapacity || '-'}
              </dd>
            </div>
            <div className="bg-white p-4 sm:col-span-2 md:col-span-1">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Diperbarui
              </dt>
              <dd className="mt-1 font-mono text-xs tabular-nums text-slate-600">
                {formatDateTimeWib(detail.updatedAt)}
              </dd>
            </div>
          </dl>

          {detail.description && (
            <div className="rounded-md border border-[#E2E8F0] bg-white p-4">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                Deskripsi
              </div>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#334155]">
                {detail.description}
              </p>
            </div>
          )}

          {specEntries.length > 0 && (
            <div className="rounded-md border border-[#E2E8F0] bg-white p-4">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                Spesifikasi Tambahan
              </div>
              <div className="mt-2 divide-y divide-[#E2E8F0] rounded-sm border border-[#E2E8F0]">
                {specEntries.map(([k, v]) => (
                  <div
                    key={k}
                    className="flex flex-col gap-1 px-3 py-2 text-xs odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="font-medium text-slate-600">{k}</span>
                    <span className="font-mono font-semibold text-[#0F172A]">
                      {typeof v === 'string' ? v : JSON.stringify(v)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-md border border-[#E2E8F0] bg-white p-4">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
              <Car className="h-4 w-4" />
              Foto &amp; Video ({images.length} Foto, {videos.length} Video)
            </div>

            {images.length === 0 && videos.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                Belum ada foto atau video untuk unit ini.
              </p>
            ) : (
              <div className="mt-3 space-y-4">
                {images.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {images.map((img) => (
                      <div
                        key={img.id}
                        className={`relative overflow-hidden rounded-sm border bg-slate-100 ${
                          img.isPrimary ? 'border-[#EA580C] ring-1 ring-[#EA580C]' : 'border-[#E2E8F0]'
                        }`}
                      >
                        <img
                          src={img.url}
                          alt={detail.name}
                          className="h-28 w-full object-cover"
                        />
                        {img.isPrimary && (
                          <span className="absolute left-1.5 top-1.5 rounded-sm bg-[#EA580C] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                            UTAMA
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {videos.length > 0 && (
                  <div className="space-y-1.5">
                    {videos.map((vid) => (
                      <a
                        key={vid.id}
                        href={vid.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#334155] hover:border-[#1E3A8A]"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Video className="h-3.5 w-3.5 shrink-0 text-[#1E3A8A]" />
                          <span className="truncate font-mono">{vid.url}</span>
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
