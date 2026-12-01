import { useEffect, useState, type FormEvent } from 'react';
import { BadgeCheck, Loader2 } from 'lucide-react';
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
import { ErrorAlert, LoadingState, Modal, RupiahInput, StatusBadge } from '../../ui';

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
          'Gagal memuat daftar marketing aktif.',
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
      setErrorMessage('Harga jual aktual wajib diisi dengan nominal Rupiah positif.');
      return;
    }

    if (!marketingId) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Marketing penutup penjualan wajib dipilih.');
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
        'Gagal memproses pencatatan unit terjual.',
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
      title="Catat Penjualan Unit"
      subtitle={vehicle ? `${vehicle.name} (${vehicle.year})` : undefined}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-sm border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#334155] hover:bg-slate-100 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="mark-sold-form"
            disabled={submitting || loadingMarketings || marketings.length === 0}
            className="inline-flex items-center gap-2 rounded-sm bg-[#EA580C] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <BadgeCheck className="h-4 w-4" />
            )}
            {submitting ? 'Memproses...' : 'Tandai Terjual'}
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

          <div className="flex flex-col gap-2 rounded-md border border-[#E2E8F0] border-l-4 border-l-[#1E3A8A] bg-[#F8FAFC] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[#0F172A]">
                {vehicle.name}
              </span>
              <StatusBadge status={vehicle.status} sharp />
            </div>
            <div className="sm:text-right">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Harga Katalog
              </div>
              <div className="font-mono text-base font-bold tabular-nums text-[#0F172A]">
                {formatRupiah(vehicle.catalogPrice)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <RupiahInput
              id="actual-selling-price"
              label="Harga Terjual Aktual"
              required
              value={actualSellingPrice}
              onChange={setActualSellingPrice}
              placeholder="145.000.000"
            />

            <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Selisih Negosiasi
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#EA580C]">
                {previewDiff !== null ? formatRupiah(previewDiff) : '-'}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="closing-marketing"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Marketing Penjualan <span className="text-rose-600">*</span>
            </label>
            {loadingMarketings ? (
              <LoadingState variant="inline" message="Memuat daftar marketing..." />
            ) : marketings.length === 0 ? (
              <ErrorAlert
                title="Tidak Ada Marketing Aktif"
                message="Tambahkan atau aktifkan marketing terlebih dahulu."
              />
            ) : (
              <select
                id="closing-marketing"
                required
                value={marketingId}
                onChange={(e) => setMarketingId(e.target.value)}
                className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
              >
                {marketings.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.status})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="buyer-name"
                className="mb-1.5 block text-xs font-semibold text-[#334155]"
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
                className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label
                htmlFor="payment-method"
                className="mb-1.5 block text-xs font-semibold text-[#334155]"
              >
                Metode Pembayaran (Opsional)
              </label>
              <input
                id="payment-method"
                type="text"
                maxLength={100}
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                placeholder="Transfer / Tunai / Kredit"
                className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="closing-notes"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Catatan Transaksi (Opsional)
            </label>
            <textarea
              id="closing-notes"
              rows={2}
              maxLength={2000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan tambahan..."
              className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </form>
      )}
    </Modal>
  );
}
