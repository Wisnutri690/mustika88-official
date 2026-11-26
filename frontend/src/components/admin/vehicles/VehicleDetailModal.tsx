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
import { ErrorAlert, LoadingState, Modal, StatusBadge } from '../../ui';
import { extractApiError } from '../../../services/api';
import { getAdminVehicleById } from '../../../services/vehicle.service';
import type { VehicleDetailItem, VehicleItem } from '../../../types/vehicle';
import { formatDateTimeWib } from '../../../utils/formatDate';
import { formatRupiah } from '../../../utils/formatRupiah';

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
      const parsed = extractApiError(err, 'Gagal memuat detail kendaraan.');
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
      title={detail?.name ?? 'Detail Kendaraan'}
      subtitle={detail ? `Slug: ${detail.slug} • ID: ${detail.id}` : undefined}
      footer={
        <>
          {detail && (
            <Link
              to={`/admin/media?vehicleId=${detail.id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ImageIcon className="h-4 w-4" />
              Kelola Media Unit
            </Link>
          )}
          {detail && !detail.isArchived && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(detail);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Pencil className="h-4 w-4" />
              Edit Kendaraan
            </button>
          )}
          {canMarkSold && detail && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onMarkSold(detail);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-white hover:bg-brand-accentHover"
            >
              <BadgeCheck className="h-4 w-4" />
              Mark as Sold
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Tutup
          </button>
        </>
      }
    >
      {loading && <LoadingState message="Memuat detail unit dan media..." />}

      {!loading && errorMessage && vehicleId && (
        <ErrorAlert
          message={errorMessage}
          code={errorCode}
          onRetry={() => void loadDetail(vehicleId)}
        />
      )}

      {!loading && detail && (
        <div className="space-y-6">
          {/* Top Highlight Row */}
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-5 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detail.status} size="md" />
              <StatusBadge status={detail.condition} size="md" />
              {detail.isFeatured && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                  Featured
                </span>
              )}
              {detail.isArchived && <StatusBadge status="ARCHIVED" size="md" />}
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                Kategori: {detail.category}
              </span>
            </div>

            <div className="text-right">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Catalog Price (Database)
              </div>
              <div className="text-xl font-bold text-slate-900">
                {formatRupiah(detail.catalogPrice)}
              </div>
            </div>
          </div>

          {/* Core Specs Grid */}
          <div className="grid grid-cols-3 gap-4 rounded-xl border border-slate-200 bg-white p-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">Brand &amp; Model</div>
              <div className="mt-0.5 font-semibold text-slate-900">
                {detail.brand} {detail.model}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Tahun Pembuatan</div>
              <div className="mt-0.5 font-semibold text-slate-900">
                {detail.year}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Histori Penjualan</div>
              <div className="mt-0.5 font-semibold text-slate-900">
                {detail.salesCount} transaksi
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Transmisi</div>
              <div className="mt-0.5 font-medium text-slate-800">
                {detail.transmission || '-'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Bahan Bakar</div>
              <div className="mt-0.5 font-medium text-slate-800">
                {detail.fuelType || '-'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Kilometer</div>
              <div className="mt-0.5 font-medium text-slate-800">
                {detail.mileage !== null && detail.mileage !== undefined
                  ? `${detail.mileage.toLocaleString('id-ID')} km`
                  : '-'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Warna</div>
              <div className="mt-0.5 font-medium text-slate-800">
                {detail.color || '-'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Kapasitas Mesin</div>
              <div className="mt-0.5 font-medium text-slate-800">
                {detail.engineCapacity || '-'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Terakhir Diperbarui</div>
              <div className="mt-0.5 text-xs font-medium text-slate-700">
                {formatDateTimeWib(detail.updatedAt)}
              </div>
            </div>
          </div>

          {detail.description && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Deskripsi
              </div>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {detail.description}
              </p>
            </div>
          )}

          {specEntries.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Spesifikasi Tambahan
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {specEntries.map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-500">{k}</span>
                    <span className="font-semibold text-slate-800">
                      {typeof v === 'string' ? v : JSON.stringify(v)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Media Preview */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                <Car className="h-4 w-4 text-brand-accent" />
                Media Kendaraan ({images.length} Foto, {videos.length} Video)
              </div>
            </div>

            {images.length === 0 && videos.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                Belum ada foto atau video yang diunggah untuk unit ini.
              </p>
            ) : (
              <div className="mt-3 space-y-4">
                {images.length > 0 && (
                  <div className="grid grid-cols-4 gap-3">
                    {images.map((img) => (
                      <div
                        key={img.id}
                        className={`relative overflow-hidden rounded-lg border bg-slate-100 ${
                          img.isPrimary
                            ? 'border-amber-500 ring-2 ring-amber-400/40'
                            : 'border-slate-200'
                        }`}
                      >
                        <img
                          src={img.url}
                          alt={detail.name}
                          className="h-28 w-full object-cover"
                        />
                        {img.isPrimary && (
                          <span className="absolute left-2 top-2 rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            PRIMARY
                          </span>
                        )}
                        <span className="absolute bottom-1.5 right-1.5 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          #{img.sortOrder}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {videos.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-600">
                      External Video Links:
                    </div>
                    {videos.map((vid) => (
                      <a
                        key={vid.id}
                        href={vid.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Video className="h-3.5 w-3.5 shrink-0 text-brand-accent" />
                          <span className="truncate">{vid.url}</span>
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
