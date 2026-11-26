import { useCallback, useEffect, useState } from 'react';
import { ReceiptText } from 'lucide-react';
import { ErrorAlert, LoadingState, Modal, StatusBadge } from '../../ui';
import { extractApiError } from '../../../services/api';
import { getAdminSaleById } from '../../../services/sales.service';
import type { SalesRecordItem } from '../../../types/sales';
import { formatDateTimeWib } from '../../../utils/formatDate';
import { formatRupiah } from '../../../utils/formatRupiah';

export interface SaleDetailModalProps {
  saleId: string | null;
  onClose: () => void;
}

export function SaleDetailModal({ saleId, onClose }: SaleDetailModalProps) {
  const [sale, setSale] = useState<SalesRecordItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  const loadSaleDetail = useCallback(async (id: string) => {
    setLoading(true);
    setErrorMessage(null);
    setErrorCode(undefined);
    try {
      const data = await getAdminSaleById(id);
      setSale(data);
    } catch (err) {
      const parsed = extractApiError(
        err,
        'Gagal memuat detail transaksi penjualan.'
      );
      setErrorMessage(parsed.message);
      setErrorCode(parsed.code);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!saleId) {
      setSale(null);
      return;
    }
    void loadSaleDetail(saleId);
  }, [saleId, loadSaleDetail]);

  return (
    <Modal
      isOpen={saleId !== null}
      onClose={onClose}
      maxWidth="xl"
      title={
        sale
          ? `Detail Penjualan — ${sale.vehicleNameSnapshot}`
          : 'Detail Transaksi Penjualan'
      }
      subtitle={sale ? `Record ID: ${sale.id}` : undefined}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Tutup
        </button>
      }
    >
      {loading && <LoadingState message="Memuat snapshot transaksi penjualan..." />}

      {!loading && errorMessage && saleId && (
        <ErrorAlert
          message={errorMessage}
          code={errorCode}
          onRetry={() => void loadSaleDetail(saleId)}
        />
      )}

      {!loading && sale && (
        <div className="space-y-5">
          {/* Dual Price Tracking Summary Box */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                <ReceiptText className="h-4 w-4 text-brand-accent" />
                <span>Snapshot Dual Price Tracking</span>
              </div>
              <StatusBadge status={sale.status} size="md" />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-4">
              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="text-[11px] font-semibold uppercase text-slate-500">
                  Catalog Price Snapshot
                </div>
                <div className="mt-1 text-lg font-bold text-slate-700">
                  {formatRupiah(sale.catalogPriceSnapshot)}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="text-[11px] font-semibold uppercase text-slate-500">
                  Actual Selling Price
                </div>
                <div className="mt-1 text-lg font-bold text-slate-900">
                  {formatRupiah(sale.actualSellingPrice)}
                </div>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5">
                <div className="text-[11px] font-semibold uppercase text-amber-800">
                  Selisih Negosiasi
                </div>
                <div className="mt-1 text-lg font-bold text-amber-900">
                  {formatRupiah(sale.negotiationDiff)}
                </div>
              </div>
            </div>
          </div>

          {/* Snapshot Data Master */}
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">Unit Kendaraan (Snapshot)</div>
              <div className="mt-0.5 font-semibold text-slate-900">
                {sale.vehicleNameSnapshot}
              </div>
              <div className="text-xs text-slate-500">
                {sale.vehicleBrandSnapshot} {sale.vehicleModelSnapshot} (
                {sale.vehicleYearSnapshot})
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Marketing (Snapshot)</div>
              <div className="mt-0.5 font-semibold text-slate-900">
                {sale.marketingNameSnapshot}
              </div>
              <div className="font-mono text-[11px] text-slate-400">
                ID: {sale.marketingId ?? '-'}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Nama Pembeli (Opsional)</div>
              <div className="mt-0.5 font-medium text-slate-800">
                {sale.buyerName ?? 'Tidak dicatat'}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">
                Metode Pembayaran (Opsional)
              </div>
              <div className="mt-0.5 font-medium text-slate-800">
                {sale.paymentMethod ?? 'Tidak dicatat'}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Waktu Closing (WIB)</div>
              <div className="mt-0.5 font-medium text-slate-800">
                {formatDateTimeWib(sale.createdAt)}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Vehicle ID Referensi</div>
              <div className="mt-0.5 font-mono text-xs text-slate-700">
                {sale.vehicleId ?? '-'}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Catatan Transaksi
            </div>
            <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700">
              {sale.notes || 'Tidak ada catatan tambahan.'}
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
}
