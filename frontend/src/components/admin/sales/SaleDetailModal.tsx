import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../../../services/api';
import { getAdminSaleById } from '../../../services/sales.service';
import type { SalesRecordItem } from '../../../types/sales';
import { formatDateTimeWib } from '../../../utils/formatDate';
import { formatRupiah } from '../../../utils/formatRupiah';
import { ErrorAlert, LoadingState, Modal, StatusBadge } from '../../ui';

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
      const parsed = extractApiError(err, 'Gagal memuat detail penjualan.');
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
      title={sale ? sale.vehicleNameSnapshot : 'Detail Penjualan'}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-sm bg-[#1E3A8A] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1D4ED8]"
        >
          Tutup
        </button>
      }
    >
      {loading && <LoadingState message="Memuat detail transaksi..." />}

      {!loading && errorMessage && saleId && (
        <ErrorAlert
          message={errorMessage}
          code={errorCode}
          onRetry={() => void loadSaleDetail(saleId)}
        />
      )}

      {!loading && sale && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-4">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Harga Katalog
              </div>
              <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#334155]">
                {formatRupiah(sale.catalogPriceSnapshot)}
              </div>
            </div>

            <div className="p-4">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Harga Terjual
              </div>
              <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#0F172A]">
                {formatRupiah(sale.actualSellingPrice)}
              </div>
            </div>

            <div className="p-4">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Selisih Negosiasi
              </div>
              <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#EA580C]">
                {formatRupiah(sale.negotiationDiff)}
              </div>
            </div>
          </div>

          <dl className="divide-y divide-[#E2E8F0] rounded-sm border border-[#E2E8F0] text-xs">
            <div className="flex flex-col gap-1 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Unit</dt>
              <dd className="font-bold text-[#0F172A]">
                {sale.vehicleNameSnapshot} ({sale.vehicleYearSnapshot})
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Marketing</dt>
              <dd className="font-semibold text-[#0F172A]">
                {sale.marketingNameSnapshot}
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Pembeli</dt>
              <dd className="text-[#334155]">{sale.buyerName || '-'}</dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Metode Pembayaran</dt>
              <dd className="text-[#334155]">{sale.paymentMethod || '-'}</dd>
            </div>
            <div className="flex flex-col gap-1.5 px-4 py-3 odd:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-semibold text-slate-500">Status &amp; Waktu</dt>
              <dd className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[#334155]">
                <StatusBadge status={sale.status} sharp />
                <span>{formatDateTimeWib(sale.createdAt)}</span>
              </dd>
            </div>
          </dl>

          {sale.notes && (
            <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Catatan
              </div>
              <p className="mt-1 whitespace-pre-line text-xs text-[#334155]">
                {sale.notes}
              </p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
