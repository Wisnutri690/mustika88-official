import { useEffect, useState, type FormEvent } from 'react';
import { BadgeCheck, Loader2 } from 'lucide-react';
import { ErrorAlert, LoadingState, Modal, RupiahInput, StatusBadge } from '../../ui';
import { extractApiError } from '../../../services/api';
import {
  listMarketingOptions,
  markVehicleAsSold,
} from '../../../services/vehicle.service';
import type { MarketingItem } from '../../../types/marketing';
import type {
  MarkVehicleSoldResult,
  VehicleItem,
} from '../../../types/vehicle';
import { formatRupiah, subtractRupiahStrings } from '../../../utils/formatRupiah';

export interface MarkAsSoldModalProps {
  vehicle: VehicleItem | null;
  onClose: () => void;
  onSoldSuccess: (result: MarkVehicleSoldResult) => void;
}

export function MarkAsSoldModal({
  vehicle,
  onClose,
  onSoldSuccess,
}: MarkAsSoldModalProps) {
  const [marketings, setMarketings] = useState<MarketingItem[]>([]);
  const [loadingMarketings, setLoadingMarketings] = useState(false);

  const [actualSellingPrice, setActualSellingPrice] = useState('');
  const [marketingId, setMarketingId] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!vehicle) {
      return;
    }

    setActualSellingPrice(vehicle.catalogPrice);
    setMarketingId('');
    setBuyerName('');
    setPaymentMethod('');
    setNotes('');
    setErrorMessage(null);
    setErrorCode(undefined);

    let active = true;
    setLoadingMarketings(true);

    listMarketingOptions()
      .then((items) => {
        if (!active) {
          return;
        }
        const activeOnly = items.filter((m) => m.isActive);
        setMarketings(activeOnly);
        if (activeOnly.length > 0) {
          setMarketingId(activeOnly[0].id);
        }
      })
      .catch((err) => {
        if (!active) {
          return;
        }
        const parsed = extractApiError(
          err,
          'Gagal memuat daftar marketing aktif dari server.'
        );
        setErrorCode(parsed.code);
        setErrorMessage(parsed.message);
      })
      .finally(() => {
        if (active) {
          setLoadingMarketings(false);
        }
      });

    return () => {
      active = false;
    };
  }, [vehicle]);

  const previewDiff =
    vehicle && actualSellingPrice
      ? subtractRupiahStrings(vehicle.catalogPrice, actualSellingPrice)
      : null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!vehicle) {
      return;
    }

    setErrorMessage(null);
    setErrorCode(undefined);

    if (
      !actualSellingPrice ||
      !/^\d+$/.test(actualSellingPrice) ||
      actualSellingPrice === '0'
    ) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage(
        'Actual Selling Price wajib diisi dengan nominal Rupiah positif.'
      );
      return;
    }

    if (!marketingId) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Marketing penutup penjualan (closing) wajib dipilih.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await markVehicleAsSold(vehicle.id, {
        actualSellingPrice,
        marketingId,
        buyerName: buyerName.trim() || null,
        paymentMethod: paymentMethod.trim() || null,
        notes: notes.trim() || null,
      });
      onSoldSuccess(result);
    } catch (err) {
      const parsed = extractApiError(
        err,
        'Gagal memproses closing penjualan kendaraan.'
      );
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={vehicle !== null}
      onClose={submitting ? () => undefined : onClose}
      closeOnBackdrop={!submitting}
      maxWidth="xl"
      title="Mark Vehicle as Sold — Sales Closing"
      subtitle={
        vehicle
          ? `Unit: ${vehicle.name} (${vehicle.brand} ${vehicle.model} ${vehicle.year})`
          : undefined
      }
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="mark-sold-form"
            disabled={submitting || loadingMarketings || marketings.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-accent px-5 py-2 text-sm font-semibold text-white hover:bg-brand-accentHover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <BadgeCheck className="h-4 w-4" />
            )}
            {submitting ? 'Memproses Closing...' : 'Konfirmasi & Tandai SOLD'}
          </button>
        </>
      }
    >
      {vehicle && (
        <form
          id="mark-sold-form"
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-5"
        >
          {errorMessage && (
            <ErrorAlert
              message={errorMessage}
              code={errorCode}
              onDismiss={() => setErrorMessage(null)}
            />
          )}

          {/* Ringkasan Snapshot Katalog */}
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900">
                  {vehicle.name}
                </span>
                <StatusBadge status={vehicle.status} />
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                Snapshot nama, merek, model, tahun, dan Catalog Price akan dikunci
                ke SalesRecord secara atomik.
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Catalog Price (Read-Only)
              </div>
              <div className="text-lg font-bold text-slate-900">
                {formatRupiah(vehicle.catalogPrice)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <RupiahInput
                id="actual-selling-price"
                label="Actual Selling Price (Harga Closing)"
                required
                value={actualSellingPrice}
                onChange={setActualSellingPrice}
                placeholder="145.000.000"
                helperText="Harga negosiasi final saat transaksi closing"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Preview Selisih Negosiasi
              </div>
              <div className="mt-1 text-lg font-bold text-amber-800">
                {previewDiff !== null ? formatRupiah(previewDiff) : '-'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Formula: Catalog Price − Actual Selling Price (BigInt)
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="closing-marketing"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Marketing Penutup Penjualan <span className="text-rose-600">*</span>
            </label>
            {loadingMarketings ? (
              <LoadingState variant="inline" message="Memuat daftar marketing aktif..." />
            ) : marketings.length === 0 ? (
              <ErrorAlert
                title="Tidak Ada Marketing Aktif"
                message="Belum ada data marketing dengan isActive = true. Tambahkan atau aktifkan marketing terlebih dahulu sebelum closing."
              />
            ) : (
              <select
                id="closing-marketing"
                required
                value={marketingId}
                onChange={(e) => setMarketingId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
              >
                {marketings.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.status})
                  </option>
                ))}
              </select>
            )}
            <p className="mt-1 text-[11px] text-slate-500">
              Seluruh marketing dengan status aktif (`isActive = true`) dapat dipilih,
              termasuk yang berstatus kehadiran OFFLINE atau ON_LEAVE.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="buyer-name"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Nama Pembeli (Opsional)
              </label>
              <input
                id="buyer-name"
                type="text"
                maxLength={150}
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Boleh dikosongkan"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <label
                htmlFor="payment-method"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Metode Pembayaran (Opsional)
              </label>
              <input
                id="payment-method"
                type="text"
                maxLength={100}
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                placeholder="Contoh: Transfer / Tunai / Kredit"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="closing-notes"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Catatan Transaksi (Opsional)
            </label>
            <textarea
              id="closing-notes"
              rows={2}
              maxLength={2000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan tambahan closing transaksi..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
            />
          </div>
        </form>
      )}
    </Modal>
  );
}
